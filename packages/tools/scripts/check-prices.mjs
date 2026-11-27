import { realpathSync } from "node:fs";
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Guards the central price display rule (rules/19-price-display.md): euro
 * amounts on the public website are computed from the portal-derived pricing
 * functions, never written as literals in content or components.
 */
const SCAN_AREAS = [
  // Frontmatter, MDX prose and plain Markdown (all content collections load
  // `.{md,mdx}`, so a euro literal in a `.md` file must be caught too).
  { dir: "src/content", extensions: [".md", ".mdx"] },
  { dir: "src/components", extensions: [".astro"] },
  { dir: "src/solid", extensions: [".tsx"] },
  { dir: "src/data", extensions: [".ts"] },
  // Pages and layouts also render public copy and amounts.
  { dir: "src/pages", extensions: [".astro", ".ts"] },
  { dir: "src/layouts", extensions: [".astro"] },
  // Shared components live outside the app package; the path is relative to
  // the app root the guard is run from (apps/reisinger.pictures).
  { dir: "../../packages/shared/components", extensions: [".astro", ".tsx", ".ts"] },
];

const SKIP_DIRS = new Set(["dist", ".astro", "node_modules"]);
const TEST_FILE_PATTERN = /\.test\.[cm]?[jt]sx?$/;

// Tags and whitespace may sit between the digits and the euro sign, including
// newlines, so `156<span class="…"> €</span>` is detected even when the markup
// is wrapped across lines. The gap is bounded to a few tags so an unrelated
// number several elements away is not fused into a bogus amount.
const AMOUNT_GAP = String.raw`(?:\s{0,80}<[^>]+>){0,3}\s{0,80}`;
const EURO_PATTERN = new RegExp(String.raw`\d[\d.,]*${AMOUNT_GAP}€|€${AMOUNT_GAP}\d[\d.,]*`, "gs");
// A price hidden as a numeric literal in a formatter call (`formatExactPrice(50)`).
const FORMATTER_LITERAL_PATTERN = /\b(?:formatExactPrice|formatPsychologicalPrice)\(\s*-?\d+(?:[.,]\d+)?\s*\)/g;
// Any namespaced `{{key:…}}` placeholder, so a typo outside the `price:` prefix
// (`{{preis:flex:ab}}`) is reported as well. Namespaced keys keep JSX object
// literals (`components={{ TableOfContents }}`) and prose examples out.
const TOKEN_PATTERN = /\{\{\s*([A-Za-z0-9_-]+(?::[A-Za-z0-9_-]+)+)\s*\}\}/g;
const PRICE_COMPONENT_PATTERN = /<Price[\s/>]/;
const PRICE_IMPORT_PATTERN = /import\s+Price\s+from\s+["'][^"']*solid\/Price["']/;

const STRICT_AMOUNT_PATTERN = /^\d+(?:[.,]\d{1,2})?$/;

/**
 * Explicit, reviewed exceptions at file level, each restricted to the amounts
 * that legitimately must stay literal. Anything else in these files still
 * fails, so a shooting price cannot hide behind the exception.
 */
const ALLOWLIST = {
  "src/content/simple/share.mdx": {
    reason: "Fixed gift-card denominations and bonus labels (10/25/30/50/100 €).",
    amounts: [10, 25, 30, 50, 100],
  },
  "src/content/simple/agb.mdx": {
    reason: "Contractual backdrop-damage fee of 15 € per linear metre.",
    amounts: [15],
  },
};

/** Extract the registered token keys from `priceTokenResolvers` source text. */
export function parsePriceTokenResolvers(source) {
  const block = source.match(/priceTokenResolvers[^{]*\{([\s\S]*?)\n\}/);
  if (!block) {
    throw new Error("Could not find `priceTokenResolvers` in src/data/price-display.ts.");
  }
  return new Set([...block[1].matchAll(/"([^"]+)"\s*:/g)].map((match) => match[1]));
}

async function listFiles(root, { dir, extensions, exclude }) {
  const base = path.join(root, dir);
  const baseStat = await stat(base).catch(() => null);
  if (!baseStat?.isDirectory()) return null;

  const files = [];
  const visit = async (current) => {
    for (const entry of await readdir(current, { withFileTypes: true })) {
      const fullPath = path.join(current, entry.name);
      if (entry.isDirectory()) {
        if (!SKIP_DIRS.has(entry.name)) await visit(fullPath);
      } else if (
        extensions.some((extension) => entry.name.endsWith(extension)) &&
        !TEST_FILE_PATTERN.test(entry.name) &&
        !exclude?.(entry.name)
      ) {
        files.push(fullPath);
      }
    }
  };
  await visit(base);
  return files.sort();
}

const toPosix = (filePath) => filePath.split(path.sep).join("/");

/**
 * Report paths relative to the app root. Files outside it (shared components)
 * are reported relative to the repository root instead of `../../…`.
 */
function reportPath(root, file) {
  const relative = path.relative(root, file);
  if (!relative.startsWith("..")) return toPosix(relative);
  return toPosix(path.relative(path.resolve(root, "../.."), file));
}

/** 1-based line number of a match index in the whole file. */
function lineNumberAt(source, index) {
  let line = 1;
  for (let i = 0; i < index; i++) {
    if (source.charCodeAt(i) === 10) line++;
  }
  return line;
}

/** Remove JSX/HTML tags so amounts split by markup (`156<span> €`) stay detectable. */
const stripTags = (text) => text.replace(/<[^>]*>/g, "");

/**
 * Parse an amount only in the strict forms the website uses (`149`, `149,00`,
 * `149.00`). Anything else (`100.000`) returns NaN so the amount is reported
 * instead of being rounded into an allowlisted value.
 */
function parseAmount(raw) {
  const cleaned = raw.replace(/€/g, "").trim();
  if (!STRICT_AMOUNT_PATTERN.test(cleaned)) return Number.NaN;
  return Number(cleaned.replace(",", "."));
}

/**
 * Scan the public source for hardcoded prices, unknown price tokens and
 * `<Price>` usages without an import. Returns all findings instead of
 * throwing so the unit test can inspect them.
 */
export async function checkPrices(root = process.cwd(), { log = console.log } = {}) {
  root = path.resolve(root);
  const resolverPath = path.join(root, "src/data/price-display.ts");
  const resolverSource = await readFile(resolverPath, "utf8").catch(() => {
    throw new Error("Cannot read src/data/price-display.ts; price tokens cannot be validated.");
  });
  const knownTokens = parsePriceTokenResolvers(resolverSource);
  const issues = [];
  let filesScanned = 0;

  for (const area of SCAN_AREAS) {
    const files = await listFiles(root, area);
    if (files === null) {
      if (area.dir === "src/content") {
        log("src/content not found (gitignored in a fresh clone) — skipping MDX content scan.");
      }
      continue;
    }

    for (const file of files) {
      filesScanned++;
      const relativePath = reportPath(root, file);
      const source = await readFile(file, "utf8");
      const allowlist = ALLOWLIST[relativePath];

      for (const match of source.matchAll(EURO_PATTERN)) {
        // Work on the tag-stripped text; class attributes contain digits, so
        // parsing the raw markup would produce bogus amounts.
        const snippet = stripTags(match[0]).replace(/\s+/g, " ").trim();
        const amount = parseAmount(snippet);
        if (allowlist?.amounts.includes(amount)) continue;
        const hint = allowlist
          ? ` The allowlist for this file covers ${allowlist.amounts.join("/")} € only.`
          : "";
        issues.push(
          `${relativePath}:${lineNumberAt(source, match.index)}: hardcoded euro amount "${snippet}" — compute it from the pricing functions instead.${hint}`,
        );
      }

      for (const match of source.matchAll(FORMATTER_LITERAL_PATTERN)) {
        const snippet = match[0].replace(/\s+/g, " ").trim();
        issues.push(
          `${relativePath}:${lineNumberAt(source, match.index)}: hardcoded euro amount passed to a formatter ("${snippet}") — pass a value computed by the pricing functions instead.`,
        );
      }

      for (const match of source.matchAll(TOKEN_PATTERN)) {
        if (!knownTokens.has(match[1])) {
          issues.push(
            `${relativePath}:${lineNumberAt(source, match.index)}: unknown price token "{{${match[1]}}}" — register it in priceTokenResolvers in src/data/price-display.ts.`,
          );
        }
      }

      if (relativePath.endsWith(".mdx") && !PRICE_IMPORT_PATTERN.test(source)) {
        const lines = source.split(/\r?\n/);
        const usageIndex = lines.findIndex((line) => PRICE_COMPONENT_PATTERN.test(line));
        if (usageIndex !== -1) {
          issues.push(
            `${relativePath}:${usageIndex + 1}: uses <Price> but does not import Price from a .../solid/Price path.`,
          );
        }
      }
    }
  }

  return { issues, filesScanned };
}

const isMain =
  process.argv[1] &&
  realpathSync(path.resolve(process.argv[1])) === realpathSync(fileURLToPath(import.meta.url));
if (isMain) {
  const root = process.argv[2] ? path.resolve(process.argv[2]) : process.cwd();
  const { issues, filesScanned } = await checkPrices(root);
  if (issues.length > 0) {
    throw new Error(`Found ${issues.length} hardcoded price issue(s) in ${filesScanned} scanned file(s):\n${issues.join("\n")}`);
  }
  console.log("No hardcoded prices found!");
}
