# Price display in editorial copy and FAQs

Every euro amount shown on the public website is derived at render time from
`packages/shared/utils/pricing.ts`, which consumes the portal terms snapshot
imported live by `prebuild` (see `06-pricing-publication.md`). **No euro literal
is allowed in body copy, FAQ answers or structured data.**

## MDX prose

Use the Solid component `apps/reisinger.pictures/src/solid/Price.tsx`:

```mdx
import Price from "../../solid/Price";

Richtwert: <Price hours={1} images={15} location="outdoor" /> für 1 Stunde ...
```

Props default to the published example (`standardExample` in `src/data/homepage.ts`):
1 h, 15 images, outdoor. `tariff="flex"` renders the website-only Flex entry
price. The component is rendered into static HTML **without** a `client:*`
directive — it ships no JavaScript; only the interactive `/preise/` calculators
are hydrated islands.

## FAQ answers

FAQ answers are plain Markdown strings in the `faqs` content collection
(`rules/20-faq-collection.md`), so components cannot be embedded. Use tokens instead:

| Token | Amount |
| --- | --- |
| `{{price:standard:richtwert}}` | Standard example (1 h / 15 images / outdoor) |
| `{{price:flex:ab}}` | Flex entry price (website only) |

`renderFaqAnswer` / `faqAnswerText` in `src/data/faq.ts` resolve them through
`src/data/price-display.ts` before rendering **and** before writing the
`FAQPage` JSON-LD, so visible text and structured data always carry the same
current amount. Unknown tokens throw — no `{{...}}` may ever ship.

## Consequences

- The published example is **outdoor**: 1 h / 15 images = **339 €**. Indoor is
  399 € (6 instead of 8 images per hour). Copy that previously said "399 € …
  (Outdoor)" was wrong and is corrected by deriving the number.
- Flex stays website-exclusive. External offers (Booking.com, Musement, WKO,
  allefotografen.at, see `18-geo-fokus.md`) use the **Standard tariff only**.
- Regression guard: `src/data/price-display.test.ts` pins token resolution to
  the shared calculator; `homepage.test.ts` and `pricing-parity.test.ts` pin the
  amounts themselves.

## Build gate

`postbuild` runs `packages/tools/scripts/check-prices.mjs` after the link check.
It scans:

| Area (relative to `apps/reisinger.pictures`) | Extensions |
| --- | --- |
| `src/content` (all collections load `.{md,mdx}`) | `.md`, `.mdx` |
| `src/components` | `.astro` |
| `src/solid` | `.tsx` |
| `src/data` | `.ts` |
| `src/pages` | `.astro`, `.ts` |
| `src/layouts` | `.astro` |
| `../../packages/shared/components` | `.astro`, `.tsx`, `.ts` |

`*.test.*`, `dist`, `.astro` and `node_modules` are never scanned. Files outside
the app root (shared components) are reported relative to the repository root.

It flags:

- euro literals in prose (`149 €`, `€ 149`, `ab 149 €`, `149,00 €`, with NBSP or
  normal whitespace) — every amount must come from the pricing functions. A
  euro amount may be split by markup across lines (`156<span>\n €</span>`);
  only tags/whitespace may sit between the digits and the sign, so unrelated
  numbers in neighbouring blocks are not fused into an amount;
- numeric literals passed straight to `formatExactPrice(...)` or
  `formatPsychologicalPrice(...)`, which would bypass the prose check;
- namespaced `{{…}}` tokens that are not registered in `priceTokenResolvers`
  (not just `{{price:…}}` ones, so a typo like `{{preis:flex:ab}}` fails);
- `<Price>` used in MDX without importing it from a `.../solid/Price` path.

Amounts are parsed only in the strict forms used on the site
(`149`, `149,00`, `149.00`). Non-strict spellings such as `100.000 €` do not
match the allowlist and are reported instead of being rounded into it.

Failures name the file, line number and offending snippet.

### Allowlist

Only two reviewed, per-file exceptions exist, each limited to explicit amounts:

| File | Reason | Amounts |
| --- | --- | --- |
| `src/content/simple/share.mdx` | Fixed gift-card denominations and bonus labels | 10/25/30/50/100 € |
| `src/content/simple/agb.mdx` | Contractual backdrop-damage fee | 15 €/lm |

Do not add directory globs or unrestricted files. A new exception needs a
reason and must list the amounts it covers; anything else in these files still
fails.

Run locally from `apps/reisinger.pictures`:

```sh
node ../../packages/tools/scripts/check-prices.mjs
```

Unit tests: `node --test packages/tools/tests/check-prices.test.mjs` from the
repository root.
