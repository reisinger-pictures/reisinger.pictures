# Legal documents: HTML as the active DSB, no signed PDF prerequisite

**AGB page removed (owner, 2026-12-15).** `/agb/` is no longer generated:
`[...simple].astro` excludes the `agb` simple id, and nothing in tracked code
links to `/agb/` (no nav/footer/sitemap/breadcrumb entry).

**DSB format decision (owner, 2026-12-24).** The active Datenschutzerklärung is
maintained as public HTML in `apps/reisinger.pictures/src/content/simple/dsb.mdx`
with an explicit `Stand: 24. Dezember 2026`. The signed `dsb-1.pdf`, the `dsb`
content collection (`src/content/dsb.json`), the PDF button and the historical
version list were removed on owner instruction; signing is not a publication
prerequisite for new versions. The `src/content` tree is git-ignored, so the
wording itself lives in the owner's content store — this rule records the
process, not the legal text.

## Where the active document lives

| Artefact | Location | Role |
| --- | --- | --- |
| active DSB | `src/content/simple/dsb.mdx` | canonical readable text, `Stand: 24. Dezember 2026` |
| page shell | `src/pages/[...simple].astro` | `isDsb` caps the H1 width on narrow screens; otherwise standard `content-measure` |

The route `/dsb/` stays in the sitemap, breadcrumbs and footer. `check_links.mjs`
no longer ignores `agb`/`dsb` PDF links.

## Boundaries

- **Legal wording is the owner's/lawyer's job** (see `06-pricing-publication.md`).
  Agents must not rewrite legal bases, rights, retention, recipients, TFP
  withdrawal or contractual terms without an explicit commission.
- Adding a new DSB version means updating `Stand:` in `dsb.mdx`; no PDF
  regeneration, signature or word-equality comparison is required.
- If a signed PDF is published again later, it is a separate decision and must
  not silently become the authoritative text again without owner confirmation.

## Separate legal review items (reported, not changed)

From the 2026-12-24 read-only consistency check (no legal advice given):

- **Infrastructure note added (owner-approved):** DSB §2/§3 now names Cloudflare
  Pages for the website and image CDNs, states that the contact form and photo
  portal are self-operated on the owner's STRATO AG / IONOS SE VPS (Germany),
  and names Zoho Mail (EU). No legal bases or rights were rewritten; Impressum
  unchanged (§ 5 ECG does not require provider names).
- `YouTube.astro` (`youtube-nocookie`, `loading="lazy"`, no consent gate) is not
  imported anywhere, while DSB §8 describes consent via the play button and ends
  with a truncated URL (no link target).
- DSB §3 now states publication rights generally by contract (TFP, discounted
  offers, express release, legitimate interest); the TFP-only withdrawal
  restriction in §5 was removed (owner decision 2026-12-24).
- Remaining substantive review items: DSB §3 legitimate-interest Eigenwerbung
  vs. express-release wording in the Standard tariff; unlimited image archiving
  and no retention period for form enquiries.
