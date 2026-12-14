# Frontend and image pipeline — detail

Read this **when touching components, hydration, styling or any image code**.
The invariants stay in `AGENTS.md` (§2–§3); this file holds the mechanics.
App-relative paths below are relative to `apps/reisinger.pictures/`.

## Image pipeline mechanics

- Never use a plain `<img>`; always use `ResponsiveImage.astro`
  (`src/components/ResponsiveImage.astro`: EXIF, responsive sizes, overlay).
  It delegates the `<picture>`/srcset pipeline to `CdnImage` from
  `@all-the.rest/astro-image-cdn` — no own srcset pipeline in the project.
  Widths, formats, quality and efforts come exclusively from
  `image-cdn-options.json` (see `../../rules/03-image-cdn-caddy.md`).
- `resolveCdnImage()` remains the single-URL WebP path for consumers without
  `<picture>`.
- `getImage` in `src/images/slug-map.ts` is the dev-only import loader.
- Published images go through `ResponsiveImage.astro` / the Gallery component;
  the standalone `review.html` (repository root) is the only `<img>` exception,
  because it loads local review images directly.

## Component and hydration mechanics

- App-local `.astro` components live in `src/components/`; shared components live in `packages/shared/components/` from the repo root;
  reactive islands are SolidJS `.tsx` components in `src/solid/`. Do not use
  React.
- Hydration: `client:visible` for all SolidJS components below the fold;
  `client:load` only for critical interactive elements at the top.
- UI/UX: give clear feedback (toasts); card CTA buttons sit at the bottom via
  `mt-auto`; no loading skeletons for SSR components.
- Styling: Tailwind CSS (v4) and DaisyUI only; no custom CSS in `<style>`
  blocks.
