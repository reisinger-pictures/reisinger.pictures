# reisinger.pictures

Static photography website of Florian Reisinger, built with Astro, Tailwind CSS v4 and DaisyUI.
The website and the split image CDN are hosted on **Cloudflare Pages (Direct Upload)**.
The VPS keeps `images.reisinger.pictures` as a fallback only.

## Repository layout

| Path | Purpose |
| --- | --- |
| `apps/reisinger.pictures/` | Astro app (pages, content, SolidJS islands, image pipeline) |
| `packages/shared/` | Shared components and utilities |
| `packages/tools/` | Build scripts (metadata, image processing, link/price checks) |
| `rules/`, `docs/` | Project rules and architecture notes |

## Requirements

- Node.js 22+ (developed with Node 26)
- pnpm 11 (`packageManager` in the root `package.json`)
- GNU rsync (`brew install rsync`) and SSH access to `reisinger.pictures` only for
  the optional fallback image-CDN sync (`pnpm run deploy:images`)
- A Cloudflare account with access to the `reisinger.pictures` zone

## Development

```sh
pnpm install
pnpm run dev          # http://127.0.0.1:4321
```

## Build

```sh
pnpm run build        # from the repository root
```

This runs the complete build locally, including image optimisation:

1. `prebuild`: portal license terms, content metadata, Sharp image variants into `.imagedist/`
2. `astro check` + `astro build` → `apps/reisinger.pictures/dist/`
3. `postbuild`: link/price checks and pruning unreferenced image variants

Generated artefacts are never committed: `dist/`, `.imagedist/`, `.pagesdist/`,
`.imagecache/`, `.cache/`, `.astro-image-cdn/` and `.wrangler/` are gitignored.

## Deployment: Cloudflare Pages (Direct Upload)

The website is the Pages project `reisinger-pictures`
(`https://reisinger-pictures.pages.dev`, production branch `main`). Images are
served from 16 hash-prefix Pages projects (`reisinger-images-0` ...
`reisinger-images-f`, custom domains `<x>.images.reisinger.pictures`, mapping in
`apps/reisinger.pictures/image-hosts.json`); each project stays under the Pages
Free limit of 20,000 files per deployment (~2,000 files each). There is no Git
integration and no GitHub Actions deployment: the build runs locally and only
generated output is uploaded by Wrangler.

One-time authentication (stores an OAuth token outside the repository):

```sh
pnpm exec wrangler login
```

Deploy:

```sh
pnpm run deploy          # from the repository root (or: pnpm --filter reisinger.pictures run deploy)
```

`deploy` runs `apps/reisinger.pictures/scripts/deploy-pages.sh`:

1. `pnpm run build` (full local build incl. image optimisation)
2. stage `.imagedist/` into one hardlinked tree per image group and verify that
   every image URL in `dist/` maps to a staged file
3. upload only the image groups whose file manifest changed (creating missing
   Pages projects) and record the manifest in `.imagecache/pages-hosts.json`
4. `wrangler pages deploy dist --project-name reisinger-pictures --branch main`

Further commands:

| Command | Action |
| --- | --- |
| `pnpm run deploy:preview` | Build + sync changed image groups + website preview deployment (`--branch preview`); Wrangler prints its preview URL |
| `pnpm run deploy:split` | Alias for `deploy` (image groups first, then website) |
| `pnpm run deploy:split:dry-run` | Build, stage and verify only; deploy nothing |
| `pnpm run deploy:pages` | Upload the existing `dist/` to the main website without rebuilding or syncing images |
| `pnpm run deploy:images` | Legacy fallback: rsync `.imagedist/` to the VPS copy at `images.reisinger.pictures` |

Preview deployments are served under a per-deployment `*.pages.dev` URL. Image
hashes are content-addressed, so previews reuse the same production image hosts.

## Cloudflare configuration

- Pages projects: `reisinger-pictures` plus 16 image groups `reisinger-images-0`
  ... `reisinger-images-f` (mapping `apps/reisinger.pictures/image-hosts.json`)
- Custom domains: `reisinger.pictures`, `www.reisinger.pictures`, and
  `<x>.images.reisinger.pictures` per image group
- DNS: apex `CNAME` (flattened) to `reisinger-pictures.pages.dev`, `www` `CNAME`
  to the apex; the former apex `A`/`AAAA` records pointed at the VPS
- Redirects: `www` → apex (`301`, zone redirect rule), `/preise/friends` →
  `/preise/?tarif=flex&code=friend&friend=true` (`302`, `public/_redirects`)
- HTTPS: Cloudflare edge certificate, Always Use HTTPS, HSTS
- Headers mirroring the old host: `apps/reisinger.pictures/public/_headers`

`images.reisinger.pictures` still points at the VPS as a fallback and is not
used by current pages. Keep it untouched until the split Pages setup has proven
stable; `sync-images.sh` (`pnpm run deploy:images`) is its legacy fallback sync
path.

## Hosting notes

The former nginx/Portainer website hosting and the rsync-based `dist/` deployment
have been removed from the repository. The VPS keeps only the fallback
`images.reisinger.pictures` copy synced by `sync-images.sh`.
