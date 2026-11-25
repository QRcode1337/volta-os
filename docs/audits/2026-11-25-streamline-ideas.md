# VOLTA OS — streamline ideas (2026-11-25)

Brainstorm for review. **Update (same day):** Tier 1 items 1–9 are coded (see the commit "Tier 1 quick wins"); not yet deployed. Skipped from item 7: the simulated skill-report runner (the Skills deck still uses it) and the per-route boilerplate (removing `dynamic` risks build-time prerendering). Three read-only reviews (apps & UX, server code, speed & reliability) ran against the live install on Next 16.4.5; the key claims below were re-checked in the code before writing this up. Items marked *(guess)* weren't verified.

**Short version:** the code has already been cleaned up a lot since the Oct 28 audit (9 of its 12 unification steps landed). What's left falls into three groups:
1. **Speed:** the app is slow right after a restart and after it sits idle. These are cheap, safe fixes.
2. **The app surface:** 17 apps plus 10 home panels, with several apps doing the same job.
3. **A few code foundations:** they make every later change cheaper, but they're invisible to you.

---

## Tier 1 — Quick wins (small, safe, noticeable)

| # | Idea | Why (evidence) | Effort |
|---|---|---|---|
| 1 | **Search is instant after a restart or an idle spell.** Warm search at server start (`src/instrumentation.ts`). Keep the notes index for ~6 h instead of 20 min. While it rebuilds, return title/path matches. | Nothing warms search at boot. The notes index is dropped after 20 idle minutes (`notes-index.ts:23`), and a rebuild takes 60–70 s against a 2.5 s search timeout (`search/index.ts:23`). Reproduced live: notes returned *"Building the notes index (13,603 / 27,852)"*. Cost: keeps ~148 MB in memory. | S |
| 2 | **Stop LTM status freezing the server.** Cache it for 15 s and use a cheaper query. | `getStatus()` (`ltm.ts:110`) does a synchronous full scan of the 77 MB LTM DB on Windsor on every call. First hit: **5.8 s**, and it blocks every other request meanwhile. The log has 4× `disk I/O error`. | S |
| 3 | **The Systems page stops re-probing on every refresh.** Make its cache window longer than its poll. | The page polls every 30 s (`SystemsApp.tsx:21`), but the cache only serves for 25 s (`systems/index.ts:19`). So every poll waits ~3 s for ~9 processes plus 13 HTTP probes. | S |
| 4 | **Safe deploy script:** build to a side folder, swap, restart, and roll back automatically if the app doesn't come up. | Today a rebuild overwrites `.next` under the running server: you get missing-chunk errors mid-build, and a failed build leaves it broken. A script is drafted in the ops review. | S |
| 5 | **Open any app from ⌘K, and group the launcher** into the spec's 5 groups (Memory, Make, Run, …). | The palette has no app entries (`SearchPalette.tsx`). App pages only offer "Back to VOLTA OS", so switching apps means back → scroll 17 tiles → click. | S |
| 6 | **Needs-you rows open the exact filtered view** (e.g. Tasks → awaiting), not the app's front page. | `needs-you.ts:68,89,111` link to bare `/apps/tasks`, `/apps/feeds` and `/apps/systems`, and those apps don't read URL filters yet. | S |
| 7 | **Delete dead code.** | 8 API routes have no caller in the repo: `/api/workspace`, `/api/media/promote`, `/api/cache-status`, `/api/llm/routes`, `/api/ltm/apps`, `/api/research/stats`, `/api/calendar`, `/api/notion`. Also unused: the simulated skill-report runner (`skills/run/reports.ts`, 248 lines), `EmailWidget.tsx`, ~14 unused mock exports in `mock-data.ts`, and the same 2 boilerplate lines in all 110 routes. | S |
| 8 | **Fix the stream crash in the log.** | 124× `Controller is already closed` in `volta-os.log`. `api/llm/complete/route.ts:36-50` closes the stream after the client has gone. A guarded version already exists in `studio/jobs/[id]/log`. *(Tying the crash to this route is a guess.)* | S |
| 9 | **Gzip API responses; warm the quota bar at boot.** | `/api/skills-real` sends 246 KB uncompressed. The quota bar takes 7.8 s on its first call. | S |

Tier 1 is about a day's work, mostly independent, with low risk. It needs nothing from you except item 7: check whether anything outside the repo calls `/api/workspace` or `/api/llm/complete`. The latter is named as a health check in `config/llm-routes.json`.

---

## Tier 2 — Simplify the app (changes how you use it; needs your call)

**A. Home: 10 panels → about 5.**
- **Keep:** one status strip (Needs-you + usage), Today (with the clocks and next event folded in), Launcher, Orbital.
- **Move into their apps or a menu:** Skills deck, YouTube, Memory sources.
- **Why:**
  - Tasks and Systems counts appear twice (Needs-you plus `AwaitingBadge`/`SystemsBadge`), and the Awaiting badge runs its own polling loop.
  - LTM status shows in 4 places.
  - Home calls ~16 APIs on load.
  - Phone home repeats the pattern with 8 cards.
- **Effort:** M.

**B. One "Memory" app** = Search (front door, with the Ask box) + tabs for Graph, Timeline (LTM) and Corpus (Research).
- **Why:**
  - Second Brain is 5,700 lines across 6 views. Its Timeline repeats the LTM app.
  - Its Routines, Skills and Applications views repeat home widgets and Systems.
  - There are two separate 3D orbs (884 + 595 lines).
  - Sessions and Research would also become Search sources (still open from the Oct audit).
- **Effort:** L. **Risk:** Med (deep links).

**C. One "Studio"** = Generate · Render · Edit, merging Generations + Studio + Editor.
- **Why:**
  - The Editor's own subtitle is "Review Studio renders & Generations".
  - Five apps hand work to the Editor through a per-browser localStorage inbox, which a merge (or a server inbox) replaces.
- **Effort:** L. **Risk:** Med.

**D. Smaller folds:**
- **Launchpad → a tab in Systems.** They already share the same service checks; Launchpad has no inbound links.
- **Scripts + Carousels → one "Content desk".** Both read Notion Video Production and both push to the Editor.
- **Recos → a "Weekly" lane in Tasks,** with server-side state instead of localStorage.

**E. Prune.**
- Podcast and Studio have had no commits since Oct 29. *(Dormant? Only you know.)*
- Elements is a dev showcase and shouldn't be in the launcher.

**F. Real phone layouts for the apps you use on the phone.** The Oct work only stacks panes:
- The Editor stacks 70 + 60 + 70 vh.
- Feeds, Podcast, Studio and Search have no phone rules at all.

---

## Tier 3 — Code foundations (invisible; make later work cheaper)

| Idea | Evidence | Effort |
|---|---|---|
| One client data hook, toast, dialog and header | 6 fetch/poll hooks; 7 copies of an `api<T>()` helper; 6 raw `setInterval` polls; 4 toast systems; 17 hand-rolled dialogs; 4 apps skip `AppTopBar` | M |
| One job queue for long work | 5 separate job registries (studio, editor export, media, podcast, research) | L |
| One Claude-transcript scanner; split `sessions.ts` | `transcripts.ts` and `sessions.ts` both parse the same 2.6 GB of transcripts. `sessions.ts` is 1,469 lines. Save the scan to disk so a restart doesn't re-read everything. | M |
| Shared formatters | `fmtBytes` ×7, `relTime` ×4, `ago` ×5, `copyText` ×5 | S |
| `env.ts` + README table | 49 env vars across 35 files; 15 undocumented | S |
| Tests for the risky paths | Only `redact.test.mjs` exists. Untested: the tailnet access gate (`local-only.ts`), the tasks-file writer (`actions-write.ts`), the cache, search ranking | M |
| Log rotation; README says `next dev` but the agent runs `next start` | `volta-os.log` is 2.2 MB going back to Next 15 | S |

**Disk note:** VOLTA's own footprint on the boot disk is small (~630 MB, mostly `node_modules`). The real pressure is on Windsor: 15.5 GiB free, with `VOLTA/` at 24 GB (models 11 G, suno-api 5.8 G, research iCloud copies 6.2 G).

---

## Recommendation

1. **Do Tier 1 now as one batch.** It's low risk, makes the app feel faster, and needs no product decisions.
2. **Then decide Tier 2 A (Home) and B (Memory).** These are the biggest "simpler" wins, and they depend on how you actually use VOLTA.
3. **Fold Tier 3 in as each area is touched;** it isn't a project of its own.

## Open questions for you
- Which apps do you open daily, and which on the phone?
- Are Podcast and Studio still in use?
- Does anything outside the repo (agents, scripts, shortcuts) call `/api/workspace` or `/api/llm/complete`?
