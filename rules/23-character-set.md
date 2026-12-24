# Character-set guard for public pages

`postbuild` runs `packages/tools/scripts/check-character-set.mjs` over the built
`dist/**/*.html` (owner decision 2026-12-24). It checks visible text and the
public `alt`, `title` and `aria-label` attributes; `<script>` and `<style>`
blocks are ignored so CSS or JSON never causes false positives.

## Hard failures

The build fails on characters that are not usual for Austrian German:

- Han / Hiragana / Katakana / Hangul / Bopomofo and other non-Latin scripts
  (Cyrillic, Greek, Hebrew, Arabic, Thai, Devanagari);
- CJK radicals/punctuation (`U+2E80–U+2FFF`, `U+3000–U+303F`) and
  fullwidth/halfwidth forms (`U+FF00–U+FFEF`);
- enclosed or mathematical alphanumeric lookalikes (`U+2460–U+24FF`,
  `U+1D400–U+1D7FF`) and the dingbat arrows `❮ ❯`;
- invisible or bidirectional control characters (`U+200B–U+200F`,
  `U+202A–U+202E`, `U+2060–U+206F`, `U+FEFF`).

German punctuation (`„…“`, `–`, `—`, `‘`, `’`, `…`, `•`, `→`), the euro sign and
the established emojis/smileys in real testimonials and UI (`☺️`, `😊`, `👌`,
`📸`, `📍`) are allowed. No per-page allowlist is maintained.

## Warnings (non-blocking)

English-style opening quotes `“` (Austrian German uses `„…“`) and vulgar
fractions (`⅓`, `¼`, `½`, `¾`, `⅔`) are reported per page as warnings so
editorial occurrences remain visible without blocking deployment. The four
`“` occurrences on `/akt/ablauf/` (intro and two of the three confirmed public
passages) are intentional and must stay intact (see `apps/reisinger.pictures/AGENTS.md`).

Run locally from `apps/reisinger.pictures`:

```sh
node ../../packages/tools/scripts/check-character-set.mjs
```

Unit tests: `node --test packages/tools/tests/check-character-set.test.mjs`.
