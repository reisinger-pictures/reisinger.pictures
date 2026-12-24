# FAQ content collection

Every question exists exactly once. All FAQs live in the `faqs` collection
(`apps/reisinger.pictures/src/content/faqs/`), never again in MDX bodies or
frontmatter. Each offer page renders only its own category via `FaqSection`.
There is deliberately **no central `/faq/` page**: it would duplicate the same
visible answers, and FAQ rich results are no longer shown for most sites. The
collection is the single authoring source; the offer pages are the only output.

## Entry format

One flat `.md` file per question:

```md
---
question: "Was kostet ein Beauty-Shooting?"
category: beauty
order: 1
---

The answer is a Markdown paragraph.
```

- `category` is one of `beauty`, `couples`, `akt`, `tfp`, `personal-branding`,
  `sport` (`FAQ_CATEGORY_IDS` in `src/data/faq.ts`). It matches the slug of the
  page that renders it. `tfp` is rendered on the TFP overview `/tfp/`
  (`src/content/simple/tfp.mdx`) via `<FaqSection category="tfp" />`.
- `order` is the display position inside its category (1..n); an entry without
  an order sorts last (`9999`).
- The filename is the entry id (e.g. `beauty-was-kostet`) and therefore part of
  the deep link. Renaming it changes the permalink.

## Answer subset

Answers are content and are rendered through `renderFaqAnswer`
(`src/data/faq.ts`). Exactly three constructs are allowed:

- price tokens `{{price:standard:richtwert}}` / `{{price:standard:personal-branding}}` / `{{price:flex:ab}}`
  (`rules/19-price-display.md`) — unknown tokens fail the build;
- Markdown links `[label](/path/)` or `[label](https://…)`; relative targets
  are internal, other schemes stay text;
- `**bold**`.

Everything else is HTML-escaped: **no raw HTML in answers**. Blank lines
separate paragraphs. `faqAnswerText` produces the matching plain text for
JSON-LD.

## Rendering

- `FaqSection category="…"` queries the category, sorts by `order`, and renders
  the list, `FAQPage` JSON-LD and the deep-link script. A category without
  questions renders nothing.
- `FaqList` renders the accordion including the `Direktlink` permalink.
- No inline FAQ arrays and no `faq:` frontmatter in `privateAreas`,
  `sportAreas` or `simple` — extend the collection instead.

## Deep links

Canonical form: `/<offer-page>/#faq-<entry-id>`, i.e. the permalink always stays
on the page that actually shows the answer — for example
`/shootings/beauty/#faq-beauty-was-kostet` or
`/personal-branding/#faq-personal-branding-was-kostet`. The `<details>` element
carries `id="faq-<entry-id>"` plus `scroll-mt-24` for the sticky header;
`FaqDeepLink` opens the target on load and on `hashchange`.

## Storage

`src/content` is git-ignored (`apps/reisinger.pictures/src/.gitignore`), so the
FAQ entries are local content like every other collection. Code, schema and
this rule are versioned; the answers are not.
