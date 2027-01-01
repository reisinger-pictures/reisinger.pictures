#!/usr/bin/env bash
# =============================================================================
# deploy-pages.sh - Cloudflare Pages deploy: image groups first, then the site
# =============================================================================
# Usage (from apps/reisinger.pictures or via pnpm):
#   ./scripts/deploy-pages.sh            build, stage, deploy changed image groups + website (main)
#   ./scripts/deploy-pages.sh --preview  website preview only; changed image groups block deployment
#   ./scripts/deploy-pages.sh --dry-run  build and stage, deploy nothing
#
# Every image group is a separate Cloudflare Pages project with its own
# direct upload. Only groups whose file manifest changed are uploaded.
# Custom domains (one per group) are a one-time dashboard/API setup.
# =============================================================================
set -euo pipefail
cd "$(dirname "$0")/.."

# Known Cloudflare CLI banner (cf migration notice) — silence it in deploy logs.
export WRANGLER_HIDE_BANNER=true

DRY_RUN=0
WEBSITE_BRANCH="main"
for arg in "$@"; do
  case "$arg" in
    --dry-run) DRY_RUN=1 ;;
    --preview) WEBSITE_BRANCH="preview" ;;
    *) echo "unknown argument: $arg" >&2; exit 2 ;;
  esac
done

echo "== Build (local, incl. image optimization) =="
pnpm run build

echo "== Stage image groups =="
node ../../packages/tools/scripts/stage-image-hosts.mjs

echo "== Verify image URL mapping =="
node ../../packages/tools/scripts/verify-image-hosts.mjs

CHANGED="$(node -e 'process.stdout.write(JSON.parse(require("fs").readFileSync(".pagesdist/changed.json","utf8")).join(" "))')"

# A preview shares production image domains. Never replace those snapshots
# while the live website is still using its previous image generation.
if [[ "$WEBSITE_BRANCH" == "preview" ]]; then
  if [[ -n "$CHANGED" ]]; then
    echo "Preview cannot publish changed image groups ($CHANGED) to production domains." >&2
    echo "Use a production deployment only when ready to publish, or configure an isolated preview image CDN." >&2
    exit 1
  fi
  if [[ "$DRY_RUN" == "1" ]]; then
    echo "== Dry run: would deploy website preview only =="
    exit 0
  fi
  pnpm exec wrangler pages deploy dist --project-name reisinger-pictures --branch preview --commit-dirty=true
  exit 0
fi

if [[ "$DRY_RUN" == "1" ]]; then
  echo "== Dry run: would deploy image groups: ${CHANGED:-none} and then the website ($WEBSITE_BRANCH) =="
  exit 0
fi

WRANGLER=(pnpm exec wrangler)
PROJECTS="$("${WRANGLER[@]}" pages project list 2>/dev/null || true)"

deploy_group() {
  local GROUP="$1" PROJECT
  PROJECT="$(node -e "process.stdout.write(JSON.parse(require('fs').readFileSync('.pagesdist/manifest.json','utf8')).groups['$GROUP'].project)")"
  if [[ ! "$PROJECTS" =~ (^|[^a-z0-9-])"$PROJECT"([^a-z0-9-]|$) ]]; then
    echo "== Create Pages project $PROJECT =="
    "${WRANGLER[@]}" pages project create "$PROJECT" --production-branch main
  fi
  echo "== Deploy image group $GROUP -> $PROJECT =="
  "${WRANGLER[@]}" pages deploy ".pagesdist/$GROUP" --project-name "$PROJECT" --branch main --commit-dirty=true
}

# Limit uploads to four independent projects. Drain each batch before failing
# so no failed upload or project creation can advance state or publish the site.
LOG_DIR="$(mktemp -d)"
trap 'rm -rf "$LOG_DIR"' EXIT
read -r -a changed_groups <<< "$CHANGED"
for ((start=0; start<${#changed_groups[@]}; start+=4)); do
  batch=("${changed_groups[@]:start:4}")
  pids=()
  for group in "${batch[@]}"; do
    deploy_group "$group" >"$LOG_DIR/$group.log" 2>&1 &
    pids+=("$!")
  done

  failed=()
  for i in "${!pids[@]}"; do
    group="${batch[i]}"
    wait "${pids[i]}" || failed+=("$group")
    echo "== Image group $group log =="
    cat "$LOG_DIR/$group.log"
  done
  if (( ${#failed[@]} )); then
    echo "Failed image groups: ${failed[*]}" >&2
    exit 1
  fi
done

echo "== Save image group state =="
mkdir -p .imagecache
cp .pagesdist/manifest.json .imagecache/pages-hosts.json

echo "== Deploy website ($WEBSITE_BRANCH) =="
"${WRANGLER[@]}" pages deploy dist --project-name reisinger-pictures --branch "$WEBSITE_BRANCH" --commit-dirty=true
echo "== Done. Group state saved to .imagecache/pages-hosts.json =="
