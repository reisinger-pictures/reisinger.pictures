# Pricing & image-publication rules (Standard, Flex, discounts)

Owner clarification 2026-10-18. The **publication/use** part governs
**marketing/calculator copy only** — no legal document (AGB, DSB, consent
contracts) is changed. The **amount** part aligns the public calculator with the
portal's live settings (see "Source sync"). Legal wording stays the lawyer's job;
a later legal alignment is pending.

**Owner decision 2026-12-24 (supersedes public Flex promotion):** The displayed
price is **always Standard**. Flex is internal gap-filling and appears only as
the secondary tab inside the `/preise/` calculator; no homepage Flex card, no
Flex teaser (`PricingTeaser` prop removed), no Flex amount in genre FAQs or
Sport FAQ. The publication rule below still governs any discounted offer, and
genre/FAQ copy now states the Standard-without-discount context explicitly. See
`apps/reisinger.pictures/AGENTS.md`.

## Standard tariff
- The **Standard tariff serves private and business clients alike** under the
  agreed use. Do not invent a precise commercial-licence scope for Standard.
- **Standard without any discount: publication is not included.** Any use
  (portfolio, social media, …) requires the client's separate, express
  permission. Do not present publication as part of the base price.

## Discounts ⇒ agreed publication
- **Every discount against the Standard price requires agreed image
  publication.** This covers the **student discount (exactly one third off)**, the
  **friend discount (50 %)** and the Flex tariff, which is priced below Standard.
- The publication permission is an **offer condition**: it is communicated
  *before* the inquiry and finally agreed *before* the booking takes effect.
- **A click in the calculator is never consent or a licence grant.** Copy must
  say the condition is agreed together before booking, so no publication opt-in
  is hidden from the user. No new legal checkbox in the global contact form is
  needed for this.

## Flex tariff
- Flex is a **creative entry tariff for private persons only — no commercial
  image use.** It is intended to be *subordinate to Standard in price, not in
  photographic quality*.
- **Retained offer:** 1.5–2 h shooting time and **15 included images**. The
  portal's "extra images" are counted **beyond** those 15 — do not change the
  counts or the duration.
- For Flex, the **agreed publication of selected images is part of the offer**
  (same condition as the other discounts). Do not claim a Flex session is
  "fully private".

## Retained exception: Flex Act & Boudoir online prohibition (+ fee)
- The existing **Act & Boudoir option** in the Flex calculator (a **flat
  surcharge**, `flexPrivacyBase` in `packages/shared/utils/pricing.ts`) means:
  **no online publication** of those images (no Instagram, no website upload).
- It is **not** "fully private / no use / no showing": the photographer may show
  **selected pictures personally, 1:1, on his own devices** as work samples
  (face-to-face, offline). Files never leave his control and are never
  distributed digitally to third parties.
- The option is only offered for `shootingType === "akt"`; do not extend it to
  other shooting types or to Standard. Its URL parameter stays `private`, its
  checkbox and formula stay unchanged.
- The internal Solid signal is still named `isFullyPrivate` (kept to minimise
  behavioural drift). **Its meaning is the exception above** — the on-screen
  label is the clear "Absolutes Online-Verbot" wording, not the variable name.

## Amounts & arithmetic (owner-confirmed, portal-imported)
- **Standard:** base 50 €, hourly 100 €, 6 images/h indoor, 8 images/h outdoor,
  +25 % reportage. Rounding: **psychologically round the package first, apply the
  discount to that rounded package, then psychologically round the final**.
  Examples: 1 h / 15 / outdoor = **339 €**, 1 h / 15 / indoor = **399 €**,
  90 min / 15 / outdoor = **389 €**.
- **Flex:** base 149 €, setup 50 €, +15 € per extra image, privacy option 250 €.
  Intended rule: **round once, on the raw total** (e.g. 164 → 165); setup/extra/
  privacy amounts stay raw. The 149 € base already ends in 9, so the plain setup
  totals are psychologically round as-is (**149 €**, 199 €, 399 €).
- The single source of truth is `packages/shared/utils/pricing.ts`
  (`calculateStandardPrice`, `calculateFlexPrice`); the Solid islands delegate to
  it. `apps/reisinger.pictures/src/pricing-parity.test.ts` pins the public result
  against a cents-based reproduction of the portal cases (incl. rounding
  boundaries and the `'33'`/`'50'` discounts).
- The portal's 90-min default and the public 60-min default are **input
  selections, not a formula** — the public page keeps its 60-min example. The
  reportage multiplier (1.25) is stored in the snapshot but is **not used by the
  public UI yet** (out of scope).

## Source sync: live import in `prebuild`
- The portal is the **single source of truth** for the amounts. The importer
  (`packages/tools/scripts/import-portal-license-terms.ts`) reads
  `https://portal.reisinger.pictures/api/settings/calculator-terms` on **every
  build** and writes the checked-in snapshot
  `packages/shared/data/portal-license-terms.ts`. It is the first step of
  `prebuild` (`import-portal-license-terms.ts` → `add-metadata.mjs` →
  `process-images.mjs`), so `pnpm run build` always loads
  the live prices. `pnpm run import:portal-terms` still exists for a manual run
  (same code, same result).
- The endpoint is **public — no auth, no credentials, no cookies**. There is
  nothing to configure and no credential to store: neither in the repo nor in
  the environment.
- **Fail loud:** an HTTP, parse or validation failure aborts the importer with a
  non-zero exit code and therefore aborts `prebuild` and the whole build. Errors
  are never caught or downgraded, and there is no silent fallback to the
  committed values.
- **The snapshot stays committed (generated, but versioned):** it is the
  reviewable diff of a price change and the **last known good state** — what a
  failed build still shows, and what a deployed build was built from. It is never
  edited by hand; the AUTO-GENERATED header names the source endpoint.
- **Only these nine fields** are ever persisted: `calc_base_price`,
  `calc_hourly_rate`, `calc_images_per_hour`, `calc_outdoor_images_per_hour`,
  `calc_flatrate_multiplier`, `srp_base_price`, `srp_setup_fee`,
  `srp_extra_image_fee`, `srp_privacy_fee`. The endpoint currently serves exactly
  these; any additional endpoint field is ignored by the validator and **must
  never be stored**.
- **Validation before write:** money must be positive integer **cents**, counts
  positive integers, the multiplier a positive finite number. The write is
  **atomic** (temp file + rename), so a reader never sees a half file and a
  failure leaves the existing snapshot untouched.
- **Idempotent:** if the normalised terms are unchanged, the snapshot (and its
  timestamp) is not rewritten — a build without a price change produces no diff.
- **Provenance:** the values committed on 2026-11-01 were transferred **manually
  from the portal UI** (owner screenshot) because the former, protected
  `/api/settings/license-terms` endpoint answered `{"message":"Unauthenticated."}`.
  That interim state is **superseded**: since the switch to the public
  `calculator-terms` endpoint, values are imported automatically on every build
  and the manual route is gone.
- **Builds need the endpoint:** because `prebuild` fetches it, `pnpm run build`
  (and every workflow that runs `prebuild`, e.g. the blog/testimonial
  regeneration steps) requires the portal endpoint to be reachable. An offline or
  erroring build fails by design instead of shipping stale or guessed prices.
- `packages/shared/utils/pricing.ts` **consumes the snapshot** and derives every
  constant from it — the numbers are never duplicated by hand. Raw values are
  stored unchanged (e.g. Flex base 149 € = `"14900"` cents); the display rounds.
- The pure boundary logic lives in `packages/shared/utils/portal-license-terms.ts`
  and is unit-tested in `apps/reisinger.pictures/src/portal-terms-import.test.ts`
  (units, missing/malformed fields, HTTP failure, no-overwrite).
- **Freshness is a build-time property:** every build re-fetches, so a deployed
  build reflects the portal state at its build time. There is no runtime live
  comparison (the site is static); `pricing-parity.test.ts` links the derived
  constants to the snapshot.

## Display decisions (owner, 2026-10-19)
- **The discount rate is not shown as text.** The student option reads
  “Studenten-Rabatt”, the friend option reads “Freunde-Rabatt”; the rates
  (“ein Drittel”, “50 %”) are no longer spelled out in the calculator labels or in
  the contact-request message. The **rates themselves stay unchanged** — they are
  the pricing rule in `packages/shared/utils/pricing.ts` and are not a copy
  detail. The publication condition next to the selected discount stays visible.
- **The struck-through base price stays** as the price affordance above the final
  price; only the *rate as text* is removed. If the base price should disappear
  as well, that is a separate owner decision.
- **Deep link `/preise/friends`:** the route did not exist (404). It now redirects to
  `/preise/?tarif=flex&code=friend&friend=true` — the Flex tab opens, the friend code is
  unlocked and the friend discount is pre-armed in the Standard tab. The friend option itself
  lives **only in the Standard tariff** (the Flex configuration has no discount); the redirect
  therefore does not add a friend discount to Flex. **The redirect is a server-side rule in
  Caddy** (`Caddyfile`, repo `caddyfile`, block `reisinger.pictures`: 302 on `/preise/friends`
  and `/preise/friends/`), *not* an Astro redirect. Reason: the Astro variant is a generated
  meta-refresh page — a white interstitial ("flicker") plus a second page load. The Astro entry
  was removed on 2026-10-19; the site has **no page** for `/preise/friends`, so it is not in the
  sitemap and the app route does not exist (the E2E suite asserts both).

## Where the rule is visible
- `src/content/simple/preise.mdx` (local, git-ignored): page-level summary of the
  rule for Standard vs. Flex and the discount condition.
- `src/solid/PricingTabs.tsx`: Standard copy distinguishes no-discount
  (separate express permission) from discount (agreed publication); Flex intro
  states private / no commercial use plus the agreed-publication condition and
  points to the Act exception; the Act privacy block no longer promises full
  anonymity (hiding the face cannot *guarantee* unidentifiability) and states the
  flat surcharge via `formatExactPrice(flexPrivacyBase)` — no per-image claim.
- `src/solid/PricingCalculatorProfi.tsx`: the publication condition is shown
  next to the selected discount and added to the contact request **only when a
  discount actually applies**. Without a discount the request claims no
  publication grant. **Owner decision 2026-10-19 (implemented):** the student
  option reads “Studenten-Rabatt”, the friend option “Freunde-Rabatt”; the
  rates are no longer spelled out — neither in the labels nor in the request
  message (see "Display decisions").
- `src/solid/PricingCalculator.tsx`: configuration-aware rights summary and
  request message (private / no commercial use + agreed publication, or the
  1:1 on-device exception when Act + the option is flagged).

## Deliberately unchanged (inspected, reported)
- `src/content/simple/share.mdx` was deleted on 2026-12-24 at the owner's
  request; the legacy referral/bonus programme will be solved separately. Its
  dead helpers (`nextSpecialMaxStudentSaving`, `fiveExtraImagesTicketValue`) and
  `packages/shared/components/Ticket.astro` were removed with it.
- `src/content/simple/akt/ablauf/index.mdx` ("Veröffentlichung? Nur mit deinem
  Ja!") now names the Standard-without-discount context and links `/preise/`.

## Pending / open points
- **Portal Flex rounding defect:** the portal's `calculateB2CFlexPrice` returns
  the raw sum without psychological rounding. That is a **known portal defect**,
  not the reference; the public Flex keeps the intended final-total rounding. The
  portal fix is pending separate owner permission and is not mirrored here.
- **Blast radius of the shared amounts:** the legacy derived exports
  (`pricingNext*`, `image1/5/10*`, `express`, `all`, `socialMediaSpecial`,
  `maxReductionNext`, `maxPriceImage5`, `standardImagePrice*`,
  `flexBasePrice`, `flexPrivacyPerImage`, `reportageMultiplier`, and
  `calculatePackagePrice`) were removed 2026-12-15; every amount goes through
  `calculateStandardPrice` / `calculateFlexPrice`. The former `/share/` ticket
  helpers were removed with that page on 2026-12-24.
- **Student eligibility** is preserved from the source (scholars/students); only
  the rate (exact one third) and label changed.
- **Legal alignment:** the wording here is owner-clarified marketing copy and is
  pending review against AGB/DSB. No legal document is edited from this rule.
