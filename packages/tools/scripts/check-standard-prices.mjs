import { realpathSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

/**
 * Guards the built website after `astro build` (rules/19-price-display.md,
 * apps/reisinger.pictures/AGENTS.md): every public euro amount outside the
 * `/preise/` calculator must be derived from the portal snapshot via the shared
 * Standard pricing logic. If the portal's Standard price changes, the prebuild
 * importer refreshes `portal-license-terms.ts`, Astro recomputes the amounts,
 * and this check fails if any stale literal survived in the output.
 */

// `pricing.ts` imports `../data/portal-license-terms` extensionlessly (bundler
// style). Resolve that to `.ts` so Node loads the one shared implementation
// directly — no arithmetic or portal values are duplicated here.
registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith(".") && !/\.(?:ts|js|mjs|json)$/.test(specifier)) {
      return next(`${specifier}.ts`, context);
    }
    return next(specifier, context);
  }
});

const PRICING_URL = pathToFileURL(fileURLToPath(new URL("../../shared/utils/pricing.ts", import.meta.url))).href;
const PORTAL_SNAPSHOT = fileURLToPath(new URL("../../shared/data/portal-license-terms.ts", import.meta.url));
const DEFAULT_DIST = fileURLToPath(new URL("../../../apps/reisinger.pictures/dist", import.meta.url));

const REQUIRED_PORTAL_FIELDS = [
  "calc_base_price",
  "calc_hourly_rate",
  "calc_images_per_hour",
  "calc_outdoor_images_per_hour",
  "calc_flatrate_multiplier",
  "srp_base_price",
  "srp_setup_fee",
  "srp_extra_image_fee",
  "srp_privacy_fee"
];

/** Public Standard examples rendered on static pages, from `src/data/homepage.ts`. */
const PUBLIC_STANDARD_EXAMPLES = [
  { hours: 1, images: 15, location: "outdoor" },
  { hours: 2, images: 15, location: "outdoor" }
];

/** Pages that must show the primary Standard example (1 h / 15 images / outdoor). */
const PRIMARY_STANDARD_PAGES = [
  "/",
  "/akt/ablauf/",
  "/shootings/akt/",
  "/shootings/beauty/",
  "/shootings/couples/",
  "/shootings/sport/"
];

/** Personal Branding uses the 2 h / 15 images / outdoor Standard example. */
const PERSONAL_BRANDING_STANDARD_PAGES = ["/personal-branding/"];

/** Pages where the calculator may display Flex and arbitrary computed amounts. */
const CALCULATOR_ROUTES = new Set(["/preise", "/preise/", "/preise/friends", "/preise/friends/"]);

const AMOUNT_PATTERN = /(\d[\d.,]*)\s*€|€\s*(\d[\d.,]*)/g;
const stripTags = (html) =>
  html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ");
const decodeEntities = (text) =>
  text.replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));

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
export async function checkStandardPrices(distDir = DEFAULT_DIST, { log = () => {} } = {}) {
  const pricing = await import(PRICING_URL);
  const snapshot = await readFile(PORTAL_SNAPSHOT, "utf8");
  const issues = [];

  for (const field of REQUIRED_PORTAL_FIELDS) {
    if (!snapshot.includes(`${field}:`)) {
      issues.push(`Portal snapshot is missing "${field}" — run pnpm run import:portal-terms.`);
    }
  }

  const standardAmounts = PUBLIC_STANDARD_EXAMPLES.map(
    (input) => String(pricing.calculateStandardPrice(input).finalPrice),
  );
  const flexBase = String(pricing.calculateFlexPrice({ extraImages: 0, setup: "outdoor", isPrivacyOption: false }));
  // `/tfp/` caps its material/studio expense contribution at `formatExactPrice(basePrice)`.
  const allowedAmounts = new Set([...standardAmounts, String(pricing.basePrice)]);

  const files = await htmlFiles(distDir);
  const amountsByRoute = new Map();
  for (const file of files) {
    const rel = path.relative(distDir, file).split(path.sep).join("/");
    const route = rel === "index.html" ? "/" : `/${rel.replace(/\/index\.html$/, "")}/`;
    const text = decodeEntities(stripTags(await readFile(file, "utf8")));
    const amounts = [...text.matchAll(AMOUNT_PATTERN)]
      .map((match) => (match[1] ?? match[2]).replace(",", "."))
      .filter((raw) => /^\d+(?:\.\d{1,2})?$/.test(raw))
      .map((raw) => String(Number(raw)));
    amountsByRoute.set(route, amounts);

    if (CALCULATOR_ROUTES.has(route)) continue;
    for (const amount of amounts) {
      if (allowedAmounts.has(amount)) continue;
      const hint = amount === flexBase ? " (Flex-Starterpreis darf öffentlich nicht erscheinen)" : "";
      issues.push(`${route}: euros "${amount} €" is not derived from the portal Standard price${hint}.`);
    }
  }

  const primary = standardAmounts[0];
  for (const route of PRIMARY_STANDARD_PAGES) {
    if (!(amountsByRoute.get(route) ?? []).includes(primary)) {
      issues.push(`${route}: missing portal-derived Standard example amount "${primary} €".`);
    }
  }
  const branding = standardAmounts[1];
  for (const route of PERSONAL_BRANDING_STANDARD_PAGES) {
    if (!(amountsByRoute.get(route) ?? []).includes(branding)) {
      issues.push(`${route}: missing portal-derived 2 h Standard example amount "${branding} €".`);
    }
  }

  log(`Portal-derived Standard amounts: ${[...new Set(standardAmounts)].join(" €, ")} € (Flex: ${flexBase} €)`);
  return { issues, pagesScanned: files.length, standardAmounts, flexBase };
}

const isMain =
  process.argv[1] &&
  realpathSync(path.resolve(process.argv[1])) === realpathSync(fileURLToPath(import.meta.url));
if (isMain) {
  const distDir = process.argv[2] ? path.resolve(process.argv[2]) : DEFAULT_DIST;
  const { issues, pagesScanned } = await checkStandardPrices(distDir, { log: console.log });
  if (issues.length > 0) {
    throw new Error(`Found ${issues.length} Standard-pricing issue(s) in ${pagesScanned} built page(s):\n${issues.join("\n")}`);
  }
  console.log(`No stale or non-Standard prices in ${pagesScanned} built page(s)!`);
}
