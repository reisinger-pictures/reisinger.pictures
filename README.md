# reisinger.pictures

Static photography website of Florian Reisinger, built with Astro, Tailwind CSS v4 and DaisyUI.
The website is hosted on **Cloudflare Pages (Direct Upload)**; the image CDN
(`images.reisinger.pictures`) still runs on the existing VPS.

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
  image-CDN uploads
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

Generated artefacts are never committed: `dist/`, `.imagedist/`, `.cache/`,
`.astro-image-cdn/` and `.wrangler/` are gitignored.

## Deployment: Cloudflare Pages (Direct Upload)

The Pages project is `reisinger-pictures`
(`https://reisinger-pictures.pages.dev`, production branch `main`). There is no
Git integration and no GitHub Actions deployment: the build runs locally and
only `dist/` is uploaded by Wrangler.

One-time authentication (stores an OAuth token outside the repository):

```sh
pnpm exec wrangler login
```

Deploy:

```sh
pnpm run deploy          # from the repository root (or: pnpm --filter reisinger.pictures run deploy)
```

`deploy` performs:

1. `pnpm run build` (full local build incl. image optimisation)
2. `./sync-images.sh upload` – upload new image variants to `images.reisinger.pictures`
   while keeping old hashed URLs online
3. `wrangler pages deploy dist --project-name reisinger-pictures --branch main`
4. `./sync-images.sh prune` – remove image variants the new build no longer references

Further commands:

| Command | Action |
| --- | --- |
| `pnpm run deploy:preview` | Build + preview deployment (`--branch preview`); Wrangler prints its preview URL |
| `pnpm run deploy:pages` | Upload the existing `dist/` without rebuilding or syncing images |
| `pnpm run deploy:images` | Only sync the image CDN (upload, then prune) |

Preview deployments are served under a per-deployment `*.pages.dev` URL and never
prune the production image CDN.

## Cloudflare configuration

- Pages project `reisinger-pictures`, Direct Upload, **Free plan**
- Custom domains: `reisinger.pictures` and `www.reisinger.pictures`
- DNS: apex `CNAME` (flattened) to `reisinger-pictures.pages.dev`, `www` `CNAME`
  to the apex; the former apex `A`/`AAAA` records pointed at the VPS
- Redirects: `www` → apex (`301`, zone redirect rule), `/preise/friends` →
  `/preise/?tarif=flex&code=friend&friend=true` (`302`, `public/_redirects`)
- HTTPS: Cloudflare edge certificate, Always Use HTTPS, HSTS
- Headers mirroring the old host: `apps/reisinger.pictures/public/_headers`

The image CDN is intentionally **not** on Pages: `.imagedist/` currently holds
~33,000 files / ~5.9 GB, beyond the Pages Free limits (20,000 files per
deployment, 25 MiB per file). It stays at `images.reisinger.pictures`.

## Hosting notes

The former nginx/Portainer website hosting and the rsync-based `dist/` deployment
have been removed from the repository. The image CDN is the only remaining
workload on the VPS, and `sync-images.sh` is its only sync path.
