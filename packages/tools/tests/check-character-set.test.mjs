import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";

import { checkCharacterSet } from "../scripts/check-character-set.mjs";

async function withDist(pages, run) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "check-character-set-"));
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

test("German punctuation, euro amounts and intentional emojis pass", async () => {
  await withDist(
    { "/": `<p>„Natürlich“ – € 339 … ☺️ 😊📸</p><img alt="Porträt mit Blick zum Licht">` },
    async (dir) => {
      const { issues, warnings } = await checkCharacterSet(dir);
      assert.deepEqual(issues, []);
      assert.deepEqual(warnings, []);
    }
  );
});

test("CJK, fullwidth, mathematical lookalikes, dingbats and zero-width chars fail", async () => {
  await withDist(
    { "/tfp/": `<p>中文 ＡＢＣ 𝐀 ​ ❮</p>` },
    async (dir) => {
      const { issues } = await checkCharacterSet(dir);
      assert.equal(issues.length, 8);
      const report = issues.join("\n");
      assert.match(report, /non-Latin script/);
      assert.match(report, /fullwidth/);
      assert.match(report, /lookalike/);
      assert.match(report, /invisible or bidirectional/);
      assert.match(report, /dingbat/);
    }
  );
});

test("script/style blocks are ignored; English-style quotes and vulgar fractions warn only", async () => {
  await withDist(
    { "/": `<style>.cjk::before{content:"中文"}</style><p>“Beispiel” +⅓</p>` },
    async (dir) => {
      const { issues, warnings } = await checkCharacterSet(dir);
      assert.deepEqual(issues, []);
      assert.equal(warnings.length, 2);
    }
  );
});
