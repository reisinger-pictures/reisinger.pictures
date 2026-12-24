import { realpathSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Guards the built website's public text against Chinese / other non-Latin
 * characters, fullwidth or mathematical lookalikes ("quasi characters") and
 * invisible control characters that are not usual for Austrian German.
 *
 * Hard failures are limited to genuinely foreign or lookalike characters.
 * Established German punctuation, euro sign and the intentional emojis in real
 * testimonials / UI remain allowed; English-style quotes and vulgar fractions
 * are reported as warnings so their occasional editorial use stays visible.
 */

const DEFAULT_DIST = fileURLToPath(new URL("../../../apps/reisinger.pictures/dist", import.meta.url));

const BLOCKED = [
  {
    re: /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Bopomofo}\p{Script=Cyrillic}\p{Script=Greek}\p{Script=Hebrew}\p{Script=Arabic}\p{Script=Thai}\p{Script=Devanagari}]/gu,
    label: "non-Latin script / CJK character",
  },
  {
    re: /[\u2E80-\u2FFF\u3000-\u303F\uFF00-\uFFEF]/g,
    label: "CJK radical/punctuation or fullwidth/halfwidth form",
  },
  {
    re: /[\u2460-\u24FF\u{1D400}-\u{1D7FF}]/gu,
    label: "enclosed or mathematical alphanumeric lookalike",
  },
  {
    re: /[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g,
    label: "invisible or bidirectional control character",
  },
  { re: /[❮❯]/g, label: "unusual dingbat arrow" },
];

const WARNINGS = [
  {
    re: /(?<=^|[\s([{])“/g,
    label: "English-style opening quote “ (Austrian German uses „…“)",
  },
  {
    re: /[⅓⅔¼½¾]/g,
    label: "vulgar fraction character (prefer plain text or a number)",
  },
];

const ATTRIBUTE_PATTERN = /\b(?:alt|title|aria-label)="([^"]*)"/gi;
const decodeEntities = (text) =>
  text
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));

/** Strip executable styling/script blocks, tags and decode public text. */
function publicText(html) {
  const cleaned = html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ");
  const attributes = [...cleaned.matchAll(ATTRIBUTE_PATTERN)].map((match) => match[1]).join(" ");
  const visible = cleaned.replace(/<[^>]+>/g, " ");
  return decodeEntities(`${visible} ${attributes}`);
}

async function htmlFiles(dir) {
  const files = [];
  const visit = async (current) => {
    for (const entry of await readdir(current, { withFileTypes: true })) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) await visit(full);
      else if (entry.name.endsWith(".html")) files.push(full);
    }
  };
  await visit(dir);
  return files.sort();
}

/**
 * @param {string} distDir built site directory (defaults to apps/reisinger.pictures/dist)
 * @param {{ log?: (msg: string) => void }} options
 */
export async function checkCharacterSet(distDir = DEFAULT_DIST, { log = () => {} } = {}) {
  const files = await htmlFiles(distDir);
  const issues = [];
  const warnings = [];

  for (const file of files) {
    const rel = path.relative(distDir, file).split(path.sep).join("/");
    const route = rel === "index.html" ? "/" : `/${rel.replace(/\/index\.html$/, "")}/`;
    const text = publicText(await readFile(file, "utf8"));

    for (const { re, label } of BLOCKED) {
      re.lastIndex = 0;
      for (const match of text.matchAll(re)) {
        const cp = `U+${match[0].codePointAt(0).toString(16).toUpperCase().padStart(4, "0")}`;
        issues.push(`${route}: ${label} "${match[0]}" (${cp}).`);
      }
    }
    for (const { re, label } of WARNINGS) {
      re.lastIndex = 0;
      const count = [...text.matchAll(re)].length;
      if (count > 0) warnings.push(`${route}: ${count}× ${label}.`);
    }
  }

  if (warnings.length > 0) {
    log(`Character-set warnings (${warnings.length} page(s)):\n${warnings.slice(0, 10).join("\n")}`);
  }
  return { issues, warnings, pagesScanned: files.length };
}

const isMain =
  process.argv[1] &&
  realpathSync(path.resolve(process.argv[1])) === realpathSync(fileURLToPath(import.meta.url));
if (isMain) {
  const distDir = process.argv[2] ? path.resolve(process.argv[2]) : DEFAULT_DIST;
  const { issues, warnings, pagesScanned } = await checkCharacterSet(distDir, { log: console.log });
  if (issues.length > 0) {
    throw new Error(`Found ${issues.length} unexpected character(s) in ${pagesScanned} built page(s):\n${issues.join("\n")}`);
  }
  console.log(`No foreign or quasi-characters in ${pagesScanned} built page(s) (${warnings.length} warning page(s)).`);
}
