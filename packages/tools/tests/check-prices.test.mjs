import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";

import { checkPrices } from "../scripts/check-prices.mjs";

const RESOLVERS = `export const priceTokenResolvers: Record<string, () => string> = {
  "price:standard:richtwert": standardExamplePrice,
  "price:flex:ab": flexEntryPrice
};
`;

async function makeFixture(files) {
  const rootDir = await fs.mkdtemp(path.join(os.tmpdir(), "check-prices-test-"));
  const entries = { "src/data/price-display.ts": RESOLVERS, ...files };
  for (const [relativePath, content] of Object.entries(entries)) {
    const filePath = path.join(rootDir, relativePath);
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, content);
  }
  return rootDir;
}

async function withFixture(files, run) {
  const rootDir = await makeFixture(files);
  try {
    return await run(rootDir);
  } finally {
    await fs.rm(rootDir, { recursive: true, force: true });
  }
}

/** Write absolute-path fixtures (needed for areas outside the app root). */
async function writeFiles(entries) {
  for (const [filePath, content] of Object.entries(entries)) {
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, content);
  }
}

const silent = { log: () => {} };

test("a clean fixture passes", async () => {
  await withFixture(
    {
      "src/content/privateAreas/akt.mdx": `import Price from "../../solid/Price";

Richtwert: <Price hours={1} images={15} location="outdoor" />, Flex ab {{price:flex:ab}}.
`,
      "src/solid/Calculator.tsx": `const total = () => \`\${price().finalPrice} €\`;`,
      "src/components/FaqSection.astro": `<p>{amount} €</p>`,
    },
    async (rootDir) => {
      const { issues, filesScanned } = await checkPrices(rootDir, silent);
      assert.deepEqual(issues, []);
      assert.equal(filesScanned, 4);
    },
  );
});

test("hardcoded euro amounts are reported with file and line", async () => {
  await withFixture(
    {
      "src/content/privateAreas/article.mdx": `import Price from "../../solid/Price";

Richtwert: <Price hours={1} images={15} location="outdoor" />

Indoor: ab 149 € pro Stunde.
Outdoor: 399 € pro Stunde.
Flex: € 339 zum Einstieg.
`,
    },
    async (rootDir) => {
      const { issues } = await checkPrices(rootDir, silent);
      const report = issues.join("\n");
      assert.equal(issues.length, 3);
      assert.match(report, /src\/content\/privateAreas\/article\.mdx:5:.*"149 €"/);
      assert.match(report, /src\/content\/privateAreas\/article\.mdx:6:.*"399 €"/);
      assert.match(report, /src\/content\/privateAreas\/article\.mdx:7:.*"€ 339"/);
    },
  );
});

test("an amount split by markup is still detected", async () => {
  await withFixture(
    {
      "src/content/simple/eventfotografie.mdx": `<p>ab 156<span class="text-xl text-base-content/50"> €</span></p>`,
    },
    async (rootDir) => {
      const { issues } = await checkPrices(rootDir, silent);
      assert.equal(issues.length, 1);
      assert.match(issues[0], /eventfotografie\.mdx:1:.*"156 €"/);
    },
  );
});

test("allowlisted amounts pass in share.mdx and agb.mdx but not elsewhere", async () => {
  await withFixture(
    {
      "src/content/simple/share.mdx": "10 €\n25 €\n30 € Guthaben\n50 €\n100 €\nGuthaben (Max. 100 €)",
      "src/content/simple/agb.mdx": "mindestens aber 15€ / lm",
      "src/content/simple/preise.mdx": "Indoor: 100 € pro Stunde.",
    },
    async (rootDir) => {
      const { issues } = await checkPrices(rootDir, silent);
      assert.equal(issues.length, 1);
      assert.match(issues[0], /src\/content\/simple\/preise\.mdx:1:.*"100 €"/);
    },
  );
});

test("an amount outside a file's allowlist still fails", async () => {
  await withFixture(
    { "src/content/simple/agb.mdx": "Pauschale 15€ / lm, Shooting 399 €." },
    async (rootDir) => {
      const { issues } = await checkPrices(rootDir, silent);
      assert.equal(issues.length, 1);
      assert.match(issues[0], /agb\.mdx:1:.*"399 €".*covers 15 € only/);
    },
  );
});

test("an unknown price token fails with file and line", async () => {
  await withFixture(
    { "src/content/simple/preise.mdx": "Richtwert: {{price:standard:richtwert}}\nFlex ab {{price:typo}}." },
    async (rootDir) => {
      const { issues } = await checkPrices(rootDir, silent);
      assert.equal(issues.length, 1);
      assert.match(issues[0], /preise\.mdx:2:.*unknown price token "\{\{price:typo\}\}"/);
    },
  );
});

test("<Price> without an import fails with file and line", async () => {
  await withFixture(
    { "src/content/privateAreas/akt.mdx": "Richtwert: <Price hours={1} />.\n" },
    async (rootDir) => {
      const { issues } = await checkPrices(rootDir, silent);
      assert.equal(issues.length, 1);
      assert.match(issues[0], /akt\.mdx:1:.*does not import Price/);
    },
  );
});

test("a euro amount in a .md content file is detected", async () => {
  await withFixture(
    { "src/content/simple/preise.md": "Indoor: 399 € pro Stunde.\n" },
    async (rootDir) => {
      const { issues } = await checkPrices(rootDir, silent);
      assert.equal(issues.length, 1);
      assert.match(issues[0], /src\/content\/simple\/preise\.md:1:.*"399 €"/);
    },
  );
});

test("public copy in pages, layouts and shared components is detected", async () => {
  const workspace = await fs.mkdtemp(path.join(os.tmpdir(), "check-prices-workspace-"));
  const appRoot = path.join(workspace, "apps/reisinger.pictures");
  try {
    await writeFiles({
      [path.join(appRoot, "src/data/price-display.ts")]: RESOLVERS,
      [path.join(appRoot, "src/pages/index.astro")]: "<p>ab 149 € pro Stunde.</p>",
      [path.join(appRoot, "src/layouts/Base.astro")]: "<p>ab 150 € pro Stunde.</p>",
      [path.join(workspace, "packages/shared/components/PricingCard.astro")]: "<p>ab 151 € pro Stunde.</p>",
      [path.join(appRoot, "src/pages/index.test.ts")]: "const copy = '152 €';",
    });

    const { issues, filesScanned } = await checkPrices(appRoot, silent);
    const report = issues.join("\n");
    assert.equal(issues.length, 3);
    assert.match(report, /src\/pages\/index\.astro:1:.*"149 €"/);
    assert.match(report, /src\/layouts\/Base\.astro:1:.*"150 €"/);
    assert.match(report, /packages\/shared\/components\/PricingCard\.astro:1:.*"151 €"/);
    assert.doesNotMatch(report, /\.test\./);
    assert.equal(filesScanned, 4);
  } finally {
    await fs.rm(workspace, { recursive: true, force: true });
  }
});

test("an amount split across lines by markup is detected", async () => {
  await withFixture(
    {
      "src/content/simple/eventfotografie.mdx": `<p>ab 156
<span class="text-xl text-base-content/50">
  €
</span></p>`,
    },
    async (rootDir) => {
      const { issues } = await checkPrices(rootDir, silent);
      assert.equal(issues.length, 1);
      assert.match(issues[0], /eventfotografie\.mdx:1:.*"156 €"/);
    },
  );
});

test("a non-strict amount like 100.000 € is not matched by the allowlist", async () => {
  await withFixture(
    { "src/content/simple/share.mdx": "Guthaben: 100.000 €" },
    async (rootDir) => {
      const { issues } = await checkPrices(rootDir, silent);
      assert.equal(issues.length, 1);
      assert.match(issues[0], /share\.mdx:1:.*"100\.000 €".*covers 10\/25\/30\/50\/100 € only/);
    },
  );
});

test("a numeric literal passed to a price formatter is reported", async () => {
  await withFixture(
    {
      "src/solid/Unkosten.tsx": `const label = "bis zu " + formatExactPrice(50);\n`,
    },
    async (rootDir) => {
      const { issues } = await checkPrices(rootDir, silent);
      assert.equal(issues.length, 1);
      assert.match(issues[0], /src\/solid\/Unkosten\.tsx:1:.*hardcoded euro amount.*formatExactPrice\(50\)/);
    },
  );
});

test("an unknown namespaced token outside the price: prefix is reported", async () => {
  await withFixture(
    { "src/content/simple/preise.mdx": "Flex ab {{preis:flex:ab}}." },
    async (rootDir) => {
      const { issues } = await checkPrices(rootDir, silent);
      assert.equal(issues.length, 1);
      assert.match(issues[0], /preise\.mdx:1:.*unknown price token "\{\{preis:flex:ab\}\}"/);
    },
  );
});

test("a missing src/content directory is a notice, not a crash", async () => {
  const messages = [];
  await withFixture({}, async (rootDir) => {
    const { issues, filesScanned } = await checkPrices(rootDir, { log: (message) => messages.push(message) });
    assert.deepEqual(issues, []);
    assert.equal(filesScanned, 1);
    assert.match(messages.join("\n"), /src\/content not found/);
  });
});
