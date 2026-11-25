import 'server-only';
import { HttpError } from '../http-error';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { WINDSOR_VOLTA, writeAtomicSync } from '../storage';
import { memoByFiles } from '../sources/cache';
import type { PodcastConfig, TopicConfig } from './types';

// config/podcast.json is the single source of truth (topic weights are edited from the app and written back).
// Everything bulky lives on the Windsor drive: nothing is ever written to the boot disk except the small config.

export const CONFIG_PATH = path.join(process.cwd(), 'config', 'podcast.json');
export const PODCAST_ROOT = path.join(WINDSOR_VOLTA, 'podcast');
export const LLM_CWD = path.join(os.tmpdir(), 'volta-podcast-llm');

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);

function normalize(raw: PodcastConfig): PodcastConfig {
  const cfg = { ...raw };
  cfg.topics = raw.topics.map((t) => ({ ...t, weight: clamp(Math.round(num(t.weight, 3)), 0, 5) }));
  cfg.storyCount = clamp(Math.round(num(raw.storyCount, 8)), 6, 10);
  cfg.windowHours = clamp(num(raw.windowHours, 48), 12, 96);
  // The tailnet URL names the Mac, so it lives in the environment, not in the repo: VOLTA_PODCAST_PUBLIC_BASE_URL wins,
  // else https://$VOLTA_TAILNET_HOST:8447 (the `tailscale serve` port), else whatever the file says.
  const host = process.env.VOLTA_TAILNET_HOST?.trim();
  cfg.publicBaseUrl = process.env.VOLTA_PODCAST_PUBLIC_BASE_URL?.trim() || (host ? `https://${host}:8447` : raw.publicBaseUrl ?? '');
  if (!cfg.hosts || cfg.hosts.length !== 2) throw new Error('config/podcast.json: exactly two hosts are required');
  return cfg;
}

/** Parsed + normalised config (re-read when the file changes). Throws a clear error when missing or malformed. */
export function loadConfig(): PodcastConfig {
  return memoByFiles('podcast-config', [CONFIG_PATH], () => {
    if (!fs.existsSync(CONFIG_PATH)) throw new Error(`config/podcast.json is missing (${CONFIG_PATH}).`);
    return normalize(JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8')) as PodcastConfig);
  });
}

export interface ConfigPatch {
  weights?: Record<string, number>;
  storyCount?: number;
}

/** Only topic weights and the story count are editable from the app; everything else is changed in the file. */
export function patchConfig(patch: ConfigPatch): PodcastConfig {
  const raw = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8')) as PodcastConfig;
  if (patch.weights) {
    const ids = new Set(raw.topics.map((t: TopicConfig) => t.id));
    for (const [id, w] of Object.entries(patch.weights)) {
      if (!ids.has(id)) throw new HttpError(`Unknown topic "${id}".`, 400);
      if (typeof w !== 'number' || !Number.isFinite(w) || w < 0 || w > 5) throw new HttpError(`Weight for "${id}" must be 0-5.`, 400);
    }
    raw.topics = raw.topics.map((t) => (t.id in patch.weights! ? { ...t, weight: Math.round(patch.weights![t.id]) } : t));
  }
  if (patch.storyCount !== undefined) {
    if (!Number.isInteger(patch.storyCount) || patch.storyCount < 6 || patch.storyCount > 10) throw new HttpError('storyCount must be an integer 6-10.', 400);
    raw.storyCount = patch.storyCount;
  }
  writeAtomicSync(CONFIG_PATH, `${JSON.stringify(raw, null, 2)}\n`);
  return loadConfig();
}

export const geminiKey = () => (process.env.GEMINI_API_KEY ?? '').trim();
export const feedToken = () => (process.env.PODCAST_FEED_TOKEN ?? '').trim();
