import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { registerHooks } from "node:module";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { test } from "node:test";

import { checkStandardPrices } from "../scripts/check-standard-prices.mjs";

registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith(".") && !/\.(?:ts|js|mjs|json)$/.test(specifier)) {
      return next(`${specifier}.ts`, context);
    }
    return next(specifier, context);
  }
});
const pricing = await import(
  pathToFileURL(fileURLToPath(new URL("../../shared/utils/pricing.ts", import.meta.url))).href
);
const primary = String(pricing.calculateStandardPrice({ hours: 1, images: 15, location: "outdoor" }).finalPrice);
const branding = String(pricing.calculateStandardPrice({ hours: 2, images: 15, location: "outdoor" }).finalPrice);
const flexBase = String(pricing.calculateFlexPrice({ extraImages: 0, setup: "outdoor", isPrivacyOption: false }));
const basePrice = String(pricing.basePrice);

async function withDist(pages, run) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "check-standard-prices-"));
  try {
    for (const [route, body] of Object.entries(pages)) {
      const file = path.join(
        dir,
        route === "/" ? "index.html" : `${route.replace(/^\/|\/$/g, "")}/index.html`
      );
      await fs.mkdir(path.dirname(file), { recursive: true });
      await fs.writeFile(file, `<!doctype html><html><body>${body}</body></html>`);
    }
    return await run(dir);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}

const PRIMARY_PAGES = [
  "/",
  "/akt/ablauf/",
  "/shootings/akt/",
  "/shootings/beauty/",
  "/shootings/couples/",
  "/shootings/sport/",
];

function validPages() {
  const pages = Object.fromEntries(PRIMARY_PAGES.map((route) => [route, `Standard €&nbsp;${primary}`]));
  pages["/personal-branding/"] = `Rund €&nbsp;${branding} im Standardtarif`;
  pages["/eventfotografie/"] = "Individuelles Angebot nach Absprache";
  pages["/tfp/"] = `Unkostenbeitrag bis zu € ${basePrice}`;
  pages["/preise/"] = `Flex ab ${flexBase} €`;
  pages["/preise/friends/"] = `<meta http-equiv="refresh" content="0;url=/preise/">`;
  return pages;
}

test("derived Standard amounts and the portal base-price expense cap pass", async () => {
  const pages = validPages();

  await withDist(pages, async (dir) => {
    const { issues, pagesScanned } = await checkStandardPrices(dir);
    assert.deepEqual(issues, []);
    assert.equal(pagesScanned, Object.keys(pages).length);
  });
});

test("a stale Flex price or non-Standard amount outside /preise/ fails", async () => {
  const pages = validPages();
  pages["/ueber-mich/"] = `Kreative Privat-Sessions ab ${flexBase} € und 99 €`;

  await withDist(pages, async (dir) => {
    const { issues } = await checkStandardPrices(dir);
    assert.equal(issues.length, 2);
    assert.match(issues.join("\n"), /Flex-Starterpreis/);
    assert.match(issues.join("\n"), /"99 €"/);
  });
});

test("a required page missing its portal-derived Standard example fails", async () => {
  const pages = validPages();
  pages["/"] = "<p>No price shown</p>";
  pages["/personal-branding/"] = `€ ${primary}`;

  await withDist(pages, async (dir) => {
    const { issues } = await checkStandardPrices(dir);
    assert.equal(issues.length, 2);
    assert.match(issues.join("\n"), /^\/: missing portal-derived Standard example amount/m);
    assert.match(issues.join("\n"), /^\/personal-branding\/: missing portal-derived 2 h Standard example amount/m);
  });
});
