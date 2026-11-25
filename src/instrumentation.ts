// Runs once when the server starts. Warms the slow first loads (notes index, skills list, quota bar, LTM status) by
// calling this server's own routes a few seconds after boot, so the first search or page view after a restart is fast.
// It goes through HTTP rather than importing the loaders because those modules are `server-only`.

const WARM_DELAY_MS = 4_000;
const WARM_PATHS = ['/api/search?q=', '/api/quota', '/api/ltm/status'];

export function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs' || process.env.NEXT_PHASE === 'phase-production-build') return;
  const base = `http://127.0.0.1:${Number(process.env.PORT) || 50000}`;
  const timer = setTimeout(() => {
    for (const p of WARM_PATHS) {
      fetch(base + p, { signal: AbortSignal.timeout(120_000) }).catch((err: unknown) => console.warn(`[volta warm] ${p} failed: ${(err as Error).message}`));
    }
  }, WARM_DELAY_MS);
  timer.unref?.();
}
