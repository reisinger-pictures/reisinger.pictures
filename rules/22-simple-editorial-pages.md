# Simple Collection as editorial page basis

**Status:** implemented and approved for production (2026-12-24); production deploy uses
`pnpm run deploy` (split Pages pipeline). The former `privateAreas`/`sportAreas` templates were
replaced by individually composed MDX pages in
`simple`; all 18 `/shootings/**` URLs, titles, canonicals, breadcrumbs and structured data are
unchanged. See `UMBAU-TODO.local.md` (git-ignored) for the working checklist.

## Responsibilities

- **`simple`** (`src/content/simple/**`) — one entry per public page: URL, `<title>`/`seoTitle`, SEO
  description, component sequence, curated image selection, optional `area` reference and
  `editorial: true`. `src/pages/[...simple].astro` is the single route for all of them.
- **`privateAreas` / `sportAreas`** — slim fachliche Daten only: stable id, `name`, `seoTitle`,
  `description`, `priority`, `heroImage`, `images` pool, featured `testimonials` references and the
  sport hierarchy in `src/data/sport-areas.ts`. An Area never forces a template.
- **`portfolio`** — projects and photographs; relation to Areas derived from `src/data/shooting-areas.ts`
  (`getPortfolioPrefix`, `getRelatedPostsConfig`, `selectRelatedPosts`). No double maintenance.
- **`src/data/areas.ts`** — `getArea(id)`, `getAllAreas()`, `isSportArea()`, `getChildAreas()`,
  `getAreaRelatedPostsConfig()` resolve both Area collections by stable id.

## Rendering and SEO

`[...simple].astro` derives SEO title/description/OG image from the Simple entry with fallback to
the referenced Area (`seoTitle ?? area.data.seoTitle ?? title`, `description ?? area.data.description`,
`heroImage ?? area.data.heroImage`). WebPage `name` stays `area.data.name` where an Area is
referenced. For `sport` and the five art hubs it also emits the `CollectionPage` JSON-LD that the
former `SportAreaPage.astro` produced. `Breadcrumbs.astro` deduplicates ancestors by path so a
Simple entry and its Area reference never produce duplicate breadcrumbs. `<Photoswipe />` is
mounted once per simple page; `Photoswipe.astro` destroys a previous instance before re-init.

## Editorial components (`src/components/editorial/`)

All use `ResponsiveImage.astro`, `data-gallery` (PhotoSwipe + EXIF on demand) and no custom CSS:

| Component | Purpose |
| --- | --- |
| `HeroImage` | LCP hero (`eager`, no `loading="lazy"`); `fit="contain"` by default to preserve approved crops, `fit="cover"` + `frameClass` only where intentional |
| `FeaturedImage`, `ImagePair`, `ImageGrid` | single photograph, 2-image composition, curated grid; rows stretch to one common height, images centred (`contain`, no crop) |
| `ImageSlideshow`, `ImageText` | the one slider for every scrollable image row (counter, dots/progress, arrows, keyboard, touch swipe, wheel + mouse drag, ~92% slides with neighbour peek, common painted height per deck, start/end indicator cards, optional opt-in autoplay); image or slideshow beside text. The former `ImageStrip` was removed entirely — use `ImageSlideshow` for any row of photographs |
| `AreaReviews`, `ReviewQuote`, `LatestPortfolio` | Area testimonials, single quote, related portfolio posts |
| `SportsDeliveryInfo`, `RelatedAreas`, `ClubPortfolio`, `ShootingBoundaries`, `FaqBlock`, `PricingTeaser` | shared blocks; `ClubPortfolio` is the minimal club composition |

**Equal-size standard (owner decision 2026-12-24):** by default every row shows
photographs at the same size — `ImagePair`/`ImageGrid` use equal-width columns
(balanced) stretched to one common height, `ImageSlideshow` gives every slide
the same painted height per deck. Always `contain`, never crop
(`fit="cover"` only as an explicit, visually checked exception — never for
Akt/Boudoir faces). Asymmetric pair layouts and `leadFull` grids are explicit
exceptions, not the default.

`src/scripts/snap-carousel.ts` is the single scroll-snap controller. `SnapCarouselScript.astro` is
the script-only loader (same pattern as `Photoswipe.astro`): mount it once per page and every
`[data-snap-carousel]` block — `ImageSlideshow`, `PortfolioCarousel`, future image tiles — is
initialized by that one controller. It manages multiple independent instances, batch/template
loading, keyboard, wheel/drag options, IntersectionObserver + `visibilitychange` pause for opt-in
autoplay, `prefers-reduced-motion` and clean listeners/observers. Slideshow images stay
`loading="lazy"` except an explicit `eager` hero slideshow; first visible image loads, others
load on approach.

## Vertical rhythm

MDX markdown headings are **siblings** of `<HeroImage>`'s `<header>`, so the hero adds
`mb-10 md:mb-14` when it has no internal title/lead; otherwise the heading sits flush against the
photograph (measured `IMG→H1: 0px`). The `editorial` wrapper in `[...simple].astro` sets direct-child
rhythm (`[&>h1]:mt-8 md:[&>h1]:mt-12`, `[&>h2]:mt-16 md:[&>h2]:mt-20`, `[&>h2]:mb-8`,
`[&>h3]:mt-12`) without touching headings inside components. Image blocks use
`my-12 md:my-16` (`ImageText`: `my-14 md:my-20`), yielding ~56 px after the hero and 64–80 px
between large photographs and headings.

## Creating pages

- **New editorial page:** add `src/content/simple/<id>.mdx` with `title`, `description`, optional
  `area`, `editorial: true`. Start with `<HeroImage image="..." />` and exactly one `# H1`, then
  compose components in MDX. Import from `../../components/editorial/` (one `../` per directory).
- **New sport art / team:** add the Area entry in `src/content/sportAreas/sport/<id>.md` (name,
  description, heroImage, images) plus `src/content/simple/shootings/sport/<id>/index.mdx` with
  `area: "sport/<id>"`, `editorial: true` and `<ClubPortfolio area="sport/<id>" />` (or a fully
  individual composition). Add the id to `SPORT_CHILDREN` in `src/data/sport-areas.ts` if it is a
  child team. No new route file is needed.
- **Reviews:** `<AreaReviews area="..." />` reads `testimonials` from the Area; `<ReviewQuote slug="..." />`
  places one review between image groups. No duplicate review data in Simple.
- **Curated images:** pass explicit slug arrays to `images={[...]}` on `ImageGrid`/`ImageSlideshow`/`ImagePair`.
  Never invent slugs or duplicating files.
