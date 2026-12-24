#!/usr/bin/env bash
# =============================================================================
# sync-images.sh — legacy fallback sync for images.reisinger.pictures on the VPS
# =============================================================================
# Normal deploys use scripts/deploy-pages.sh (`pnpm run deploy`), which serves
# images from the split Cloudflare Pages hosts. This script only keeps the VPS
# copy of images.reisinger.pictures in sync as a fallback.
#
# Usage:
#   ./sync-images.sh               upload new variants, then prune
#   ./sync-images.sh upload        upload new variants, keep old hashes
#   ./sync-images.sh prune         mirror .imagedist (delete unreferenced variants)
#   ./sync-images.sh --dry-run     upload and prune, dry run
#   ./sync-images.sh upload --dry-run
#
# Why rsync and not scp: the prune step is a MIRROR (with --delete). The build
# creates content-hashed assets, so old hashes must be removed eventually.
# scp -r has no --delete and would leave them behind.
# =============================================================================
set -euo pipefail
cd "$(dirname "$0")"

# First positional argument (unless it is a flag) selects the phase.
COMMAND="all"
if [[ $# -gt 0 && "$1" != -* ]]; then
  COMMAND="$1"
  shift
fi

usage() {
  sed -n '10,16p' "$0" | sed 's/^# \{0,1\}//' >&2
  exit 2
}

case "$COMMAND" in
  all|upload|prune) ;;
  *) usage ;;
esac

# --- GNU-rsync requirement --------------------------------------------------
# macOS ships /usr/bin/rsync = openrsync (protocol 29), which does not support
# --chown/--chmod to the required extent.
# IMPORTANT: do not check with `rsync --version | grep -q ...`. Under
# `set -o pipefail`, `grep -q` terminates the upstream early via SIGPIPE, the
# pipeline is considered failed and the guard would ALWAYS trigger. That is why
# the output is read into a variable first.
RSYNC_BIN="${RSYNC_BIN:-$(command -v rsync || true)}"
_rsync_version="$("$RSYNC_BIN" --version 2>/dev/null | head -1 || true)"
if [[ "$_rsync_version" != "rsync  version"* ]]; then
  echo "FEHLER: GNU-rsync benoetigt (macOS-Default ist openrsync)." >&2
  echo "       Install:  brew install rsync" >&2
  echo "       Oder:     RSYNC_BIN=/opt/homebrew/bin/rsync ./sync-images.sh" >&2
  exit 1
fi
unset _rsync_version

# --- Configuration ----------------------------------------------------------
# Note: the SFTP chroot is gone, hence the full path. The apex domain now points
# at Cloudflare Pages, so server access goes through the dedicated VPS alias.
IMAGES_HOST="${IMAGES_HOST:-vps.reisinger.pictures}"
SITES="/home/webadmin/websites"
IMAGES_DEST="root@${IMAGES_HOST}:${SITES}/images.reisinger.pictures/"

# Connection reuse: with tens of thousands of image files this avoids one SSH
# handshake per file.
SSH_OPTS="-o ControlMaster=auto -o ControlPath=/tmp/ssh-sync-%r@%h:%p -o ControlPersist=60"

# --chown/--chmod: the sites' permission model is 1002:webgroup, files 666,
# directories 2777 (setgid). A plain -a would push the LOCAL permissions of the
# build output (644/755) through and break that model.
# D2777 = directories rwxrwsrwx, F666 = files rw-rw-rw-.

# Forward remaining arguments so `./sync-images.sh --dry-run` keeps working.
# Note: macOS ships bash 3.2, where "${arr[@]}" on an empty array aborts under
# `set -u` with "unbound variable". The expansion below is therefore guarded
# with ${arr[@]+...}; otherwise the normal run without arguments would fail.
RSYNC_EXTRA=("$@")

run_upload() {
  # Keep old content-hashed URLs online until the new site HTML is published.
  echo "Lade .imagedist (Bild-CDN) hoch, alte Hashes bleiben erhalten..."
  "$RSYNC_BIN" .imagedist/ "$IMAGES_DEST" \
    --archive \
    --chown=1002:webgroup \
    --chmod=D2777,F666 \
    --info=progress2 \
    --rsh="ssh $SSH_OPTS" \
    ${RSYNC_EXTRA[@]+"${RSYNC_EXTRA[@]}"}
}

run_prune() {
  echo "Entferne nicht mehr referenzierte Bild-CDN-Dateien..."
  "$RSYNC_BIN" .imagedist/ "$IMAGES_DEST" \
    --archive \
    --delete \
    --chown=1002:webgroup \
    --chmod=D2777,F666 \
    --info=progress2 \
    --rsh="ssh $SSH_OPTS" \
    ${RSYNC_EXTRA[@]+"${RSYNC_EXTRA[@]}"}
}

case "$COMMAND" in
  all)
    run_upload
    run_prune
    ;;
  upload)
    run_upload
    ;;
  prune)
    run_prune
    ;;
esac
