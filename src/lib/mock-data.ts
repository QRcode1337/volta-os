// VOLTA Agentic OS — shared seed data. Owned by Phase 0 (lead). Sub-agents import, never edit.
// Everything here is deterministic (no Math.random) so server and client renders match.

import { OWNER_NAME } from '@/lib/owner';
import type { BrainNode, Department, MicroAppGroup, MicroAppItem } from '@/types/os';

// ───────────────────────── Deterministic PRNG ─────────────────────────

/** mulberry32 — returns a deterministic () => [0,1) generator. Use instead of Math.random in render paths. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ───────────────────────── Identity & constants ─────────────────────────

/** Owner name comes from NEXT_PUBLIC_VOLTA_OWNER_NAME (see lib/owner.ts); change org here. */
export const OS_OWNER = { name: OWNER_NAME, org: 'Epsilon LLC' } as const;
export const OS_PORT = 50000;

/** The user's departments (2026-10-28). Slugs match `workspace/departments/<slug>.md`; labels are what the UI shows. */
export const DEPARTMENT_LABELS: Record<Department, string> = {
  skills: 'Skills',
  business: 'Business · EPSILON',
  content: 'Content · The Strangest Times',
  research: 'Research',
  agents: 'Agent fleet',
  product: 'VOLTA',
  personal: 'Personal',
  routines: 'Routines',
  applications: 'Applications',
  memory: 'Memory',
};

/** Departments that have a router file at `workspace/departments/<slug>.md`. */
export const ROUTER_DEPARTMENTS = ['business', 'content', 'research', 'agents', 'product', 'personal'] as const satisfies readonly Department[];
export type RouterDepartment = (typeof ROUTER_DEPARTMENTS)[number];

export const MODEL_COLORS = {
  HAIKU: '#22C55E',
  SONNET: '#14B8A6',
  OPUS: '#A855F7',
  FABLE: '#F5A623',
} as const;

export const MODEL_TIERS = ['HAIKU', 'SONNET', 'OPUS', 'FABLE'] as const;
export const EFFORT_LEVELS = ['LOW', 'MEDIUM', 'HIGH', 'XHIGH', 'MAX'] as const;

// ───────────────────────── Micro apps ─────────────────────────

/** Launcher and ⌘K sections, in display order (MICRO_APPS_SPEC.md §1). */
export const APP_GROUPS: { id: MicroAppGroup; label: string }[] = [
  { id: 'memory', label: 'Memory' },
  { id: 'agents', label: 'Agents & systems' },
  { id: 'creative', label: 'Creative' },
  { id: 'platform', label: 'Platform' },
];

export const MICRO_APPS: MicroAppItem[] = [
  { id: 'ltm', name: 'VOLTA LTM', subtitle: 'Screen memory: timeline, search, screenshots', route: '/apps/ltm', port: OS_PORT, iconType: 'ltm', accentColor: '#FF5500', group: 'memory' },
  { id: 'research', name: 'VOLTA Research', subtitle: 'Find any file; see what connects your folders', route: '/apps/research', port: OS_PORT, iconType: 'research', accentColor: '#FF5500', group: 'memory' },
  { id: 'tasks', name: 'VOLTA Tasks', subtitle: 'Agent action pipeline · what awaits you', route: '/apps/tasks', port: OS_PORT, iconType: 'tasks', accentColor: '#FF5500', group: 'agents' },
  { id: 'feeds', name: 'VOLTA Feeds', subtitle: 'Sentinel, Scout, Curator & cron outputs', route: '/apps/feeds', port: OS_PORT, iconType: 'feeds', accentColor: '#FF5500', group: 'agents' },
  { id: 'launchpad', name: 'VOLTA Launchpad', subtitle: 'OmniRoute, OpenClaw, Netlify, repos, Notion pins', route: '/apps/launchpad', port: OS_PORT, iconType: 'launchpad', accentColor: '#FF5500', group: 'agents' },
  { id: 'music', name: 'VANTA VECTOR', subtitle: 'Your music: library, player, lyrics & credits', route: '/apps/music', port: OS_PORT, iconType: 'music', accentColor: '#FF5500', group: 'creative' },
  { id: 'podcast', name: 'VOLTA Briefing', subtitle: 'Daily AI, UAP & quantum deep-research podcast', route: '/apps/podcast', port: OS_PORT, iconType: 'podcast', accentColor: '#FF5500', group: 'creative' },
  { id: 'search', name: 'VOLTA Search', subtitle: 'One search across every memory source', route: '/apps/search', port: OS_PORT, iconType: 'search', accentColor: '#FF5500', group: 'memory' },
  { id: 'sessions', name: 'VOLTA Sessions', subtitle: 'Claude Code projects, sessions & tokens', route: '/apps/sessions', port: OS_PORT, iconType: 'sessions', accentColor: '#FF5500', group: 'memory' },
  { id: 'systems', name: 'VOLTA Systems', subtitle: 'Agents, services, models & storage health', route: '/apps/systems', port: OS_PORT, iconType: 'systems', accentColor: '#FF5500', group: 'agents' },
  { id: 'editor', name: 'VOLTA Editor', subtitle: 'Review Studio renders & Generations; pin notes per file', route: '/apps/editor', port: OS_PORT, iconType: 'editor', accentColor: '#FF5500', group: 'creative' },
  { id: 'scripts', name: 'VOLTA Scripts', subtitle: 'Notion outlines, source ledgers & teleprompter', route: '/apps/scripts', port: OS_PORT, iconType: 'scripts', accentColor: '#FF5500', group: 'creative' },
  { id: 'generations', name: 'Generations', subtitle: 'Image, video & voice generation (xAI, ElevenLabs)', route: '/apps/generations', port: OS_PORT, iconType: 'generations', accentColor: '#FF5500', group: 'creative' },
  { id: 'studio', name: 'VOLTA Studio', subtitle: 'Render queue: HyperFrames · Remotion · ffmpeg', route: '/apps/studio', port: OS_PORT, iconType: 'studio', accentColor: '#FF5500', group: 'creative' },
  { id: 'recos', name: 'VOLTA Recos', subtitle: 'Weekly fixes from real signals', route: '/apps/recos', port: OS_PORT, iconType: 'recos', accentColor: '#FF5500', group: 'agents' },
  { id: 'brain', name: 'Second Brain', subtitle: 'Vault graph, LTM timeline, routines, skills & MCP', route: '/second-brain', port: OS_PORT, iconType: 'brain', accentColor: '#FF5500', group: 'memory' },
  { id: 'carousels', name: 'VOLTA Carousels', subtitle: 'Shorts decks from Notion, review & approve', route: '/apps/carousels', port: OS_PORT, iconType: 'carousels', accentColor: '#FF5500', group: 'creative' },
  { id: 'elements', name: 'Elements', subtitle: 'Reusable /robo UI component library', route: '/apps/elements', port: OS_PORT, iconType: 'elements', accentColor: '#FF5500', group: 'platform' },
];

// ───────────────────────── Clocks ─────────────────────────

export const WORLD_CLOCKS = [
  { label: 'USA PT', timeZone: 'America/Los_Angeles' },
  { label: 'USA ET', timeZone: 'America/New_York' },
  { label: 'LONDON', timeZone: 'Europe/London' },
] as const;

// ───────────────────────── Second Brain graph (structure only) ─────────────────────────
// Template seeds (fake skills, routines, connectors, client files, artifacts) were removed 2026-10-28.
// Real skills/routines/MCP come from /api/skills-real, /api/routines and /api/mcp.

const SEED_DATE = '2026-10-28';

export const BRAIN_NODES: BrainNode[] = [
  { id: 'claude-md', label: 'CLAUDE.md', department: 'memory', filePath: 'workspace/CLAUDE.md', tokens: 0, lastEdited: SEED_DATE, connections: ['memory-md', 'agents-md', ...ROUTER_DEPARTMENTS.map((d) => `dept-${d}`)], summary: 'Root router: points to department files and compaction rules.' },
  { id: 'agents-md', label: 'AGENTS.md', department: 'memory', filePath: 'workspace/AGENTS.md', tokens: 0, lastEdited: SEED_DATE, connections: ['claude-md'], summary: 'Mirror of CLAUDE.md for non-Claude agents.' },
  { id: 'memory-md', label: 'MEMORY.md', department: 'memory', filePath: 'workspace/MEMORY.md', tokens: 0, lastEdited: SEED_DATE, connections: ROUTER_DEPARTMENTS.map((d) => `dept-${d}`), summary: 'Session index card catalog with 1-line pointers.' },
  ...ROUTER_DEPARTMENTS.map((d): BrainNode => ({
    id: `dept-${d}`,
    label: `${d}.md`,
    department: d,
    filePath: `workspace/departments/${d}.md`,
    tokens: 0,
    lastEdited: SEED_DATE,
    connections: [],
    summary: `${DEPARTMENT_LABELS[d]} department router.`,
  })),
];

// ───────────────────────── Elements showcase sample ─────────────────────────

export const EMAIL_MIX = [
  { label: 'PARTNERS', count: 9, color: '#FF5500' },
  { label: 'LEADS', count: 14, color: '#F5A623' },
  { label: 'PERSONAL', count: 6, color: '#22C55E' },
  { label: 'OTHER', count: 18, color: '#3A3834' },
] as const;
