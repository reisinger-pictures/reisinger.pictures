# Image hosting split across Cloudflare Pages projects

**Status:** Empfehlung, nicht implementiert

Goal: move `images.reisinger.pictures` off the VPS onto Cloudflare Pages without
exceeding the Pages Free limits, while keeping the number of deployments per
publish low. The website (`reisinger.pictures`) already runs on Pages.

## Current numbers (2026-12-23)

- `.imagedist/`: **32,888 files, 5.9 GB**
- exactly **16,444 AVIF + 16,444 WebP** (every variant exists in both formats)
- 256 two-character hash directories, 1,764-2,350 files per first hex nibble
- largest file: 2.9 MB

## Hard limits (Pages Free)

- **20,000 files per deployment** - the binding limit; we are 12,888 files over
- 25 MiB per file - not an issue (max 2.9 MB)
- 500 deployments per month - matters for the split design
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

- The 500/month limit is comfortable if unchanged groups are skipped. A new
  image touches exactly one group per format, so a normal publish is 2 image
  deployments + 1 website deployment (with a format split), not 16.
- Change detection is cheap: paths are content-hashed, so a hash of the sorted
  path list per group is a reliable "did this group change?" signal. State lives
  in a gitignored file (`.imagecache/pages-hosts.json`).

## Recommendation

Start with a **format split into two groups**, but implement it behind a
**stable mapping table** (`image-hosts.json`) from day one:

```json
{
  "avif": "avif.images.reisinger.pictures",
  "webp": "webp.images.reisinger.pictures"
}
```

The URL rewrite is a deterministic post-build step over text output
(`https://images.reisinger.pictures/<2hex>/<hash>_<w>.avif` ->
`https://avif.images.reisinger.pictures/<2hex>/<hash>_<w>.avif`, same for WebP),
so the Astro components and the image CDN library stay unchanged.

When a group approaches ~16,000 files, add a second key for that format
(`avif-a`, `avif-b`, ...) and split by first hex nibble. The mapping table makes
that an append-only, two-phase change: deploy the new group first, then the new
HTML, then remove old files. Format split first is cheaper to operate than 16
prefix subdomains, and it scales into the same table.

## Implementation sketch

1. `apps/reisinger.pictures/image-hosts.json` - format/prefix -> host mapping.
2. `packages/tools/scripts/rewrite-image-hosts.mjs` - rewrite absolute image
   URLs in `dist/**/*.{html,xml,json,txt,css,js}` after the build.
3. `packages/tools/scripts/split-image-hosts.mjs` - create hardlinked staging
   trees (`.pagesdist/<group>/`, one `_headers` with `immutable` caching), and
   write/compare the per-group manifest state.
4. `scripts/deploy-pages.sh` - build -> rewrite -> stage -> deploy changed image
   groups -> deploy `dist` -> update state.
5. Two Pages projects (`reisinger-images-avif`, `reisinger-images-webp`) with
   custom domains `avif.images.reisinger.pictures` / `webp.images...`, each a
   proxied CNAME to its `*.pages.dev` host. `images.reisinger.pictures` keeps
   pointing at the VPS until the cutover is verified, so old HTML keeps working.
6. Verification: extract every image URL from `dist`, map it back to a file in
   the matching staging tree, and sample-request one URL per host over HTTPS.

## Cutover and rollback

- Deploy all image groups, verify their `*.pages.dev` hosts, add the custom
  domains, verify HTTPS on the subdomains.
- Then deploy the rewritten website HTML (the `deploy` command does this in
  order). `images.reisinger.pictures` still resolves to the VPS meanwhile.
- Rollback: redeploy the previous `dist` (old absolute URLs), keep the VPS as is.
- Only after a stable period remove the VPS image CDN and the wildcard fallback.

## Open decisions

- Format split (2 groups) vs. 4 hash-range groups from the start.
- Whether the AVIF/WebP hostnames should be `avif.`/`webp.` or neutral
  (`img1.`/`img2.`).
- Whether Pages image projects should be production-only (no previews) to save
  deployments.
