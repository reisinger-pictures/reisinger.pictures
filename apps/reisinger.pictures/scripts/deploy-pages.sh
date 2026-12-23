#!/usr/bin/env bash
# =============================================================================
# deploy-pages.sh - split deploy: image groups first, then the website
# =============================================================================
# Usage (from apps/reisinger.pictures or via pnpm):
#   ./scripts/deploy-pages.sh            build, stage and deploy
#   ./scripts/deploy-pages.sh --dry-run  build and stage, deploy nothing
#
# Every image group is a separate Cloudflare Pages project with its own
# direct upload. Only groups whose file manifest changed are uploaded.
# Custom domains (one per group) are a one-time dashboard/API setup.
# =============================================================================
set -euo pipefail
cd "$(dirname "$0")/.."

DRY_RUN=0
[[ "${1:-}" == "--dry-run" ]] && DRY_RUN=1

echo "== Build (local, incl. image optimization) =="
pnpm run build

echo "== Rewrite image URLs to group hosts =="
node ../../packages/tools/scripts/rewrite-image-hosts.mjs

echo "== Stage image groups =="
node ../../packages/tools/scripts/stage-image-hosts.mjs

echo "== Verify image URL mapping =="
node ../../packages/tools/scripts/verify-image-hosts.mjs

CHANGED="$(node -e 'process.stdout.write(JSON.parse(require("fs").readFileSync(".pagesdist/changed.json","utf8")).join(" "))')"

if [[ "$DRY_RUN" == "1" ]]; then
  echo "== Dry run: would deploy image groups: ${CHANGED:-none} and then the website =="
  exit 0
fi

WRANGLER=(pnpm exec wrangler)
PROJECTS="$("${WRANGLER[@]}" pages project list 2>/dev/null || true)"

for GROUP in $CHANGED; do
  PROJECT="$(node -e "process.stdout.write(JSON.parse(require('fs').readFileSync('.pagesdist/manifest.json','utf8')).groups['$GROUP'].project)")"
  if [[ ! "$PROJECTS" =~ (^|[^a-z0-9-])"$PROJECT"([^a-z0-9-]|$) ]]; then
    echo "== Create Pages project $PROJECT =="
    "${WRANGLER[@]}" pages project create "$PROJECT" --production-branch main
  fi
  echo "== Deploy image group $GROUP -> $PROJECT =="
  "${WRANGLER[@]}" pages deploy ".pagesdist/$GROUP" --project-name "$PROJECT" --branch main --commit-dirty=true
done

echo "== Deploy website =="
"${WRANGLER[@]}" pages deploy dist --project-name reisinger-pictures --branch main --commit-dirty=true

mkdir -p .imagecache
cp .pagesdist/manifest.json .imagecache/pages-hosts.json
echo "== Done. Group state saved to .imagecache/pages-hosts.json =="
