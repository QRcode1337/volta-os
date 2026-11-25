import 'server-only';
import { getCaptures, listCaptures } from '../ltm';
import { cached } from '../sources/cache';
import { CLAUDE_MEM_URL } from '../sources/claude-mem';
import { getMcpServers } from '../sources/mcp';
import { getNotionPages } from '../sources/notion';
import { getRoutines } from '../sources/routines';
import { getSkills } from '../sources/skills';
import { searchNotes } from './notes-index';
import { redactSecrets } from '../redact';
import { allTermsIn, makeSnippet, makeTitle, nameScore, type ParsedQuery } from './text';
import type { SearchHit, SearchSourceId, SearchSourceState } from './types';

// One read-only search function per memory source. Each returns hits already masked and highlighted.

export interface SourceOutput {
  hits: SearchHit[];
  total: number | null;
  status?: SearchSourceState; // default 'ok'
  note?: string | null;
}

export interface SourceContext {
  pq: ParsedQuery;
  limit: number;
  signal: AbortSignal;
}

/** claude-mem worker unreachable (connection refused etc.). */
export class SourceOffline extends Error {}

const fmt = (n: number) => n.toLocaleString('en-US');

function hit(source: SearchSourceId, id: string, pq: ParsedQuery, p: Omit<SearchHit, 'source' | 'id' | 'title' | 'titleHighlights' | 'snippet' | 'highlights'> & { title: string; text: string | null | undefined; snippetSize?: number }): SearchHit {
  const { title: rawTitle, text, snippetSize, ...rest } = p;
  const title = makeTitle(rawTitle, pq);
  const snippet = makeSnippet(text, pq, snippetSize);
  return { source, id, title: title.text, titleHighlights: title.highlights, snippet: snippet.text, highlights: snippet.highlights, ...rest };
}

// ───────── unvolta LTM (screen OCR) ─────────

export async function searchLtm({ pq, limit }: SourceContext): Promise<SourceOutput> {
  await Promise.resolve(); // node:sqlite is synchronous: let the network sources start first
  const list = listCaptures({ q: pq.q, limit });
  const full = getCaptures(list.items.map((c) => c.id)); // full OCR text, so the snippet is masked before it is windowed
  const hits = list.items.map((c) => {
    return hit('ltm', String(c.id), pq, {
      title: c.title || c.app,
      text: full.get(c.id)?.content ?? c.snippet,
      when: c.ts,
      // LtmApp deep link: opens the capture's day, selects it, and highlights the query (search scoped to that day).
      href: `/apps/ltm?${new URLSearchParams({ date: c.ts.slice(0, 10), capture: String(c.id), q: pq.q })}`,
      external: false,
      secondary: null,
      meta: [c.app, `#${c.id}`],
    });
  });
  return { hits, total: list.total, note: 'Exact phrase in OCR text or window title, newest first' };
}

// ───────── Obsidian vaults ─────────

export async function searchVaultNotes({ pq, limit }: SourceContext): Promise<SourceOutput> {
  const r = await searchNotes(pq, limit);
  return { hits: r.hits, total: r.total, note: r.note, status: r.status };
}

// ───────── claude-mem worker ─────────

interface MemObservation {
  id: number;
  type?: string;
  title?: string | null;
  subtitle?: string | null;
  narrative?: string | null;
  text?: string | null;
  project?: string | null;
  created_at?: string;
}
interface MemSession {
  id: number | string;
  request?: string | null;
  completed?: string | null;
  learned?: string | null;
  investigated?: string | null;
  project?: string | null;
  created_at?: string;
}

export async function searchClaudeMem({ pq, limit, signal }: SourceContext): Promise<SourceOutput> {
  const url = `${CLAUDE_MEM_URL}/api/search?query=${encodeURIComponent(pq.q)}&limit=${limit}&format=json`;
  let res: Response;
  try {
    res = await fetch(url, { signal: AbortSignal.any([signal, AbortSignal.timeout(4_000)]), cache: 'no-store' });
  } catch (err) {
    if ((err as { name?: string }).name === 'TypeError') throw new SourceOffline(`claude-mem worker not reachable at ${CLAUDE_MEM_URL}`);
    throw err;
  }
  if (!res.ok) throw new Error(`claude-mem returned HTTP ${res.status}`);
  const body = (await res.json()) as { observations?: MemObservation[]; sessions?: MemSession[] };
  const viewer = `${CLAUDE_MEM_URL}/viewer`;
  const obs = (body.observations ?? []).map((o) =>
    hit('claude-mem', `obs:${o.id}`, pq, {
      title: o.title || o.subtitle || `Observation #${o.id}`,
      text: [o.subtitle, o.narrative ?? o.text].filter(Boolean).join(' — '),
      when: o.created_at ?? null,
      href: viewer,
      external: true,
      secondary: null,
      meta: [o.type ?? 'observation', o.project ?? '', `#${o.id}`].filter(Boolean),
    }),
  );
  const sessions = (body.sessions ?? []).map((s) =>
    hit('claude-mem', `session:${s.id}`, pq, {
      title: s.request || `Session summary #${s.id}`,
      text: s.completed || s.learned || s.investigated,
      when: s.created_at ?? null,
      href: viewer,
      external: true,
      secondary: null,
      meta: ['session summary', s.project ?? ''].filter(Boolean),
    }),
  );
  return {
    hits: [...obs, ...sessions].slice(0, limit),
    total: null,
    note: 'Semantic search by the claude-mem worker: hits are related by meaning and may not contain your words (prompts not included)',
  };
}

// ───────── Notion (titles ranked from LTM) ─────────

export async function searchNotion({ pq, limit }: SourceContext): Promise<SourceOutput> {
  const pages = await cached('search:notion', 5 * 60_000, () => getNotionPages(300));
  const matches = pages
    .filter((p) => allTermsIn(pq.terms, p.title.toLowerCase()))
    .map((p) => ({ p, score: nameScore(pq, p.title) + Math.min(p.visits, 50) / 10 }))
    .sort((a, b) => b.score - a.score);
  const mapped = pages.filter((p) => p.url).length;
  return {
    hits: matches.slice(0, limit).map(({ p }) =>
      hit('notion', redactSecrets(p.title), pq, {
        title: p.title,
        text: `${fmt(p.visits)} LTM capture${p.visits === 1 ? '' : 's'} with this window title${p.url ? '' : ' · no URL mapped yet (config/notion-pages.json)'}`,
        when: null,
        href: p.url,
        external: true,
        secondary: null,
        meta: ['Notion', `${fmt(p.visits)} visits`],
      }),
    ),
    total: matches.length,
    note: `Titles of Notion pages seen in LTM window titles (${fmt(pages.length)} known, ${fmt(mapped)} with a URL)`,
  };
}

// ───────── Skills, routines, MCP servers ─────────

export async function searchSkills({ pq, limit }: SourceContext): Promise<SourceOutput> {
  const skills = await cached('search:skills', 10 * 60_000, getSkills);
  const matches = skills
    .filter((s) => allTermsIn(pq.terms, s.name.toLowerCase(), s.id.toLowerCase(), s.description.toLowerCase(), s.plugin?.toLowerCase()))
    .map((s) => ({ s, score: Math.max(nameScore(pq, s.name, s.description), nameScore(pq, s.id, s.description)) + Math.min(s.uses30d, 20) / 4 }))
    .sort((a, b) => b.score - a.score);
  return {
    hits: matches.slice(0, limit).map(({ s }) =>
      hit('skills', s.id, pq, {
        title: s.id === s.name ? s.name : `${s.name} (${s.id})`,
        text: s.description || 'No description',
        when: s.lastUsedAt,
        href: '/second-brain?view=skills',
        external: false,
        secondary: null,
        meta: [s.plugin ? `plugin · ${s.plugin}` : s.source, `${fmt(s.uses30d)} uses · 30d`, ...(s.installed ? [] : ['not installed'])],
      }),
    ),
    total: matches.length,
    note: `Name, id and description across ${fmt(skills.length)} skills`,
  };
}

export async function searchRoutines({ pq, limit }: SourceContext): Promise<SourceOutput> {
  const routines = await cached('search:routines', 10 * 60_000, getRoutines);
  const matches = routines
    .filter((r) => allTermsIn(pq.terms, r.name.toLowerCase(), r.schedule.toLowerCase(), r.agent?.toLowerCase(), r.source, r.health))
    .map((r) => ({ r, score: nameScore(pq, r.name, r.schedule, r.agent) }))
    .sort((a, b) => b.score - a.score);
  return {
    hits: matches.slice(0, limit).map(({ r }) =>
      hit('routines', r.id, pq, {
        title: r.name,
        text: [r.schedule, r.health, r.lastError].filter(Boolean).join(' · '),
        when: r.lastRunAt,
        href: '/second-brain?view=routines',
        external: false,
        secondary: null,
        meta: [r.source === 'openclaw' ? 'OpenClaw cron' : 'LaunchAgent', r.health, ...(r.agent ? [r.agent] : [])],
      }),
    ),
    total: matches.length,
    note: `Name, schedule and agent across ${fmt(routines.length)} OpenClaw jobs + LaunchAgents (list cached up to 10 min)`,
  };
}

export async function searchMcp({ pq, limit }: SourceContext): Promise<SourceOutput> {
  const servers = await cached('search:mcp', 10 * 60_000, getMcpServers);
  const matches = servers
    .filter((s) => allTermsIn(pq.terms, s.name.toLowerCase(), s.command?.toLowerCase(), s.host?.toLowerCase(), s.transport))
    .map((s) => ({ s, score: nameScore(pq, s.name, s.command, s.host) }))
    .sort((a, b) => b.score - a.score);
  return {
    hits: matches.slice(0, limit).map(({ s }) =>
      hit('mcp', s.name, pq, {
        title: s.name,
        text: [s.transport, s.command, s.host].filter(Boolean).join(' · '),
        when: null,
        href: '/second-brain?view=apps',
        external: false,
        secondary: null,
        meta: [s.scope, s.transport],
      }),
    ),
    total: matches.length,
    note: `Names of ${fmt(servers.length)} MCP servers in ~/.claude.json (no args, env or headers are read)`,
  };
}
