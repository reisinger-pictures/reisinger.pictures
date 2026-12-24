# Image hosting split across Cloudflare Pages projects

**Status:** Done (2026-12-23 deployed; default `pnpm run deploy` switched 2026-12-24)

Goal: move `images.reisinger.pictures` off the VPS onto Cloudflare Pages without
exceeding the Pages Free limits. The website (`reisinger.pictures`) already runs
on Pages.

Implementation: `image-hosts.json`, `packages/tools/scripts/image-hosts.mjs`,
`rewrite-image-hosts.mjs`, `stage-image-hosts.mjs`, `verify-image-hosts.mjs` and
`apps/reisinger.pictures/scripts/deploy-pages.sh` (`pnpm run deploy`,
`pnpm run deploy:preview`, `pnpm run deploy:split:dry-run`). Custom domains per group are a one-time setup
at cutover.

## Current numbers (2026-12-23)

- `.imagedist/`: **32,888 files, 5.9 GB**
- exactly **16,444 AVIF + 16,444 WebP** (every variant exists in both formats)
- 256 two-character hash directories, 1,764-2,350 files per first hex nibble
- largest file: 2.9 MB

## Hard limits (Pages Free)

- **20,000 files per deployment** - the binding limit; we are 12,888 files over
- 25 MiB per file - not an issue (max 2.9 MB)
- **500 builds per month** - applies to Git-integration builds only. We use
  Direct Upload, whose deployments are not builds and do not count against it.
- deployment retention: 30 days, plus the 100 most recent and the current
  production deployment
- 100 Pages projects per account
- unlimited requests and bandwidth
- There is **no 10 GB limit on Pages**; the 10 GB free allowance belongs to R2.
  R2 has no file-count limit but also no hard spend cap.

## Evaluation of the ideas

### 1. One subdomain per hash prefix (`a.images...`, `b.images...`)

- URLs already contain the two-character prefix, so the mapping is natural.
- 16 first-nibble groups: ~2,000 files each, ~10x headroom.
- Downside: 16 Pages projects and 16 custom domains, and every project must be
  deployed as a complete snapshot when it changes. With change detection a
  publish touches only the one group that received the new hash, so the deploy
  limit is not the problem - the operational overhead is.
- Growing later means moving prefixes between groups. Old HTML still points to
  the old host, so the old files must stay until the new HTML is live (two-phase
  deploy), otherwise old URLs break.

### 2. Split by file type (AVIF vs WebP)

- Exactly two groups of 16,444 files: both fit, with ~3,500 files (~18%) headroom.
- Nice side effect: the `<picture>` fallback genuinely crosses hosts - if the
  AVIF host fails, the browser falls back to WebP on the other host.
- Simple: two projects, two domains (`avif.images...`, `webp.images...`).
- Headroom is the smallest of all options; a third group becomes necessary as
  soon as the image set grows by ~18%.

### 3. Fewer deployments

- Deployments via Direct Upload are **not** subject to the 500/month build
  limit; that limit only applies to Git-integration builds. Many Pages projects
  are therefore not a quota problem (the project limit is 100 per account).
- Change detection is still worthwhile for speed, not for quota: paths are
  content-hashed, so a hash of the sorted path list per group is a reliable
  "did this group change?" signal. State lives in a gitignored file
  (`.imagecache/pages-hosts.json`).
- What does cost effort is doing 16 uploads for a one-image publish. Deploy
  only the groups that changed.

## Recommendation

Split by **hash prefix**. The Pages project count is not a practical constraint
(100 projects per account) and Direct Upload deployments do not consume the
500/month build quota, so there is no reason to optimise for the smallest
number of projects. Start with **16 groups keyed by the first hex nibble**
(`0`-`f`): ~2,000 files each, ~10x headroom. The mapping table
(`image-hosts.json`) maps each two-character prefix to a host, so a prefix can
later move to a new group when a project approaches 16,000 files - a two-phase
change (deploy the new group, deploy the new HTML, then prune the old files).

The URL resolution is at the source: `@all-the.rest/astro-image-cdn` 0.6.0
receives the group map as `baseUrlGroups` from `astro.config.mjs`, and
`src/images/image-config.ts` resolves the same map for single-URL consumers
(`https://<x>.images.reisinger.pictures/<2hex>/<file>`). `rewrite-image-hosts.mjs`
remains as an idempotent fallback over built output.

When a group approaches ~16,000 files, split it by a second hex nibble: add
two-character prefix entries (for example `a0`, `a1`, ...) for that group in
the mapping table. That is an append-only, two-phase change: deploy the new
group first, then the new HTML, then remove old files.

## Implementation

1. `apps/reisinger.pictures/image-hosts.json` - group -> { prefixes, host, Pages project }.
2. `packages/tools/scripts/image-hosts.mjs` - shared loader/validator, URL
   rewrite (`rewriteImageHosts`) and staging into hardlinked trees.
3. `rewrite-image-hosts.mjs` - rewrite absolute image URLs in the built site
   (idempotent fallback; a no-op once the library emits group hosts).
4. `stage-image-hosts.mjs` - hardlinked `.pagesdist/<group>/` trees with a
   per-group `_headers` (immutable caching) and a change manifest.
5. `verify-image-hosts.mjs` - every mapped URL in `dist` must exist in its group
   tree; fails if any URL still points at the old host.
6. `apps/reisinger.pictures/scripts/deploy-pages.sh` (`pnpm run deploy`;
   `--preview` for website preview, `--dry-run` for the prepared path) - build ->
   rewrite -> stage -> verify -> deploy changed groups (creating missing Pages
   projects) -> save `.imagecache/pages-hosts.json` -> deploy the website.
7. The library `@all-the.rest/astro-image-cdn` (0.6.0) resolves `baseUrlGroups`
   itself, so `astro.config.mjs` can emit group hosts directly.

Verified dry run (2026-12-23): 302 pages built, 95,332 image URLs mapped to the
16 groups, 0 missing, 0 left on the old host, ~2,000 files per group.

## Cutover (done, 2026-12-23)

1. On 2026-12-23 the split script created `reisinger-images-0` ... `reisinger-images-f`,
   deployed all 16 groups, then the website. On 2026-12-24 `pnpm run deploy` (and
   `deploy:preview`) was pointed at `apps/reisinger.pictures/scripts/deploy-pages.sh`;
   `.imagecache/pages-hosts.json` holds the local group state (if lost, the next deploy
   re-uploads all groups).
2. Custom domains `0.images.reisinger.pictures` ... `f.images.reisinger.pictures` are
   attached to the 16 projects (one-time dashboard/API setup).
3. HTTPS and one image per host verified (200, `image/avif` or `image/webp`,
   `public, max-age=31536000, immutable`); built pages reference the group hosts.
4. `images.reisinger.pictures` stays on the VPS untouched as fallback and is still
   reachable via the legacy `sync-images.sh` (`pnpm run deploy:images`).

Rollback: redeploy the previous `dist`. `images.reisinger.pictures` remains on the VPS
unchanged; old content-hashed image URLs remain valid as long as they are part of the
deployed group snapshot.

## Settled decisions

- 16 hash-prefix groups (`0`-`f`), not format split; ~2,000 files per project.
- Image group projects are production-only; website preview deploys reuse the same
  content-addressed hosts.
- Deploy only changed groups using git-ignored `.imagecache/pages-hosts.json`.
