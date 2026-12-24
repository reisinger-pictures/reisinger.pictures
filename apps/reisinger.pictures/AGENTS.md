# reisinger.pictures – App Rules

Directory-level rules for the Astro app. Cross-cutting repo rules live in the root `AGENTS.md` and `rules/`.

## Pricing display: Standard only (owner decision 2026-12-24)

- **The displayed price is always the Standard tariff.** Never show an advertised or example Flex price on the homepage, genre/offer pages, teasers, FAQs, meta descriptions or structured data.
- **Flex is internal gap-filling**, not a public sales argument. The Flex calculation stays in `packages/shared/utils/pricing.ts` and remains available only as the secondary tab inside the `/preise/` calculator. Do not introduce new public links, cards, teaser props or FAQ lines that promote Flex.
- All public example amounts must come from `calculateStandardPrice` via the shared helpers (`src/data/homepage.ts`, `src/data/price-display.ts`, `<Price>`), never from a euro literal.
- **Publication/privacy wording must be tariff-aware:** Standard without discount → no publication without express permission, so "auf Wunsch bleibt alles privat" is valid there. Whenever a discounted offer is in scope, state that agreed publication of selected images is part of the offer and link `/preise/` for the conditions and the Act/Boudoir online-prohibition option. Never make an unconditional privacy promise across tariff contexts.

## TFP copy

- TFP ideas are **not bookable offers**: anyone may apply at any time; the owner decides which idea is realised, when, and with whom.
- Keep seasonal ideas seasonal (e.g. Grusel around Halloween / the cooler season), avoid casting-pressure language, internal equipment briefings and third-party brand comparisons.
- The three confirmed public passages on `/akt/ablauf/` (Umgang mit Unsicherheit, Absolute Ehrlichkeit, Hyperfokus) are intentional and stay intact; refinements must preserve their substance and the separation of what the photographer may see, what the camera may record, and what may be published.
