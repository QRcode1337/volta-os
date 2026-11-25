#!/bin/bash
# Safe deploy for the VOLTA OS LaunchAgent (com.epsilon.volta-os runs `next start` from .next).
#   1. Builds into .next-staging while the live server keeps running from .next (a failed build changes nothing).
#   2. Swaps: .next → .next-prev, .next-staging → .next, restarts the agent.
#   3. Pings /api/systems/ping; if the app doesn't answer, puts .next-prev back and restarts again.
# Usage: npm run deploy   (or scripts/deploy.sh). Keeps one previous build in .next-prev (~150 MB).
set -euo pipefail

cd "$(dirname "$0")/.."
LABEL="gui/$(id -u)/com.epsilon.volta-os"
PING="http://127.0.0.1:${PORT:-50000}/api/systems/ping"
STAGE=.next-staging

ping_ok() {
  for _ in $(seq 1 30); do
    curl -fsS -m 3 "$PING" >/dev/null 2>&1 && return 0
    sleep 2
  done
  return 1
}

free_mb=$(df -m . | awk 'NR==2 {print $4}')
if [ "$free_mb" -lt 1024 ]; then
  echo "deploy: only ${free_mb} MB free on this disk; need 1 GB for the staging build" >&2
  exit 1
fi

rm -rf "$STAGE"
# Reuse the live build cache (moved, not copied, to save disk); it goes back if the build fails.
[ -d .next/cache ] && mkdir -p "$STAGE" && mv .next/cache "$STAGE/cache"

# tsconfig also type-checks .next/types; the live build's route types break the staging build whenever a route
# was removed since. Park them outside the include glob for the build (runtime doesn't read them).
[ -d .next/types ] && mv .next/types .next/types.live

echo "deploy: building into ${STAGE}…"
if ! NEXT_DIST_DIR="$STAGE" npx next build; then
  echo "deploy: build failed; the live server was not touched" >&2
  [ -d .next/types.live ] && mv .next/types.live .next/types
  [ -f next-env.d.ts ] && sed -i '' "s#\./$STAGE/#./.next/#g" next-env.d.ts
  [ -d "$STAGE/cache" ] && [ -d .next ] && mv "$STAGE/cache" .next/cache
  rm -rf "$STAGE"
  exit 1
fi

echo "deploy: swapping builds and restarting…"
rm -rf .next-prev
[ -d .next ] && mv .next .next-prev
mv "$STAGE" .next
# The build pointed next-env.d.ts at the staging folder; point it back at .next for tsc and editors.
[ -f next-env.d.ts ] && sed -i '' "s#\./$STAGE/#./.next/#g" next-env.d.ts
launchctl kickstart -k "$LABEL"

if ping_ok; then
  echo "deploy: live on the new build ($PING answered)"
  exit 0
fi

echo "deploy: the new build didn't answer; rolling back to .next-prev" >&2
if [ -d .next-prev ]; then
  rm -rf .next-failed
  mv .next .next-failed
  mv .next-prev .next
  launchctl kickstart -k "$LABEL"
  ping_ok && echo "deploy: rolled back; the failed build is in .next-failed" >&2 || echo "deploy: rollback did not answer either; check ~/Library/Logs/volta-os.log" >&2
fi
exit 1
