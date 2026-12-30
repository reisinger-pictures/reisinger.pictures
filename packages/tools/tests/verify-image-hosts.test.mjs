import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const variant = `${"a".repeat(64)}_640.webp`;
const verifier = fileURLToPath(new URL("../scripts/verify-image-hosts.mjs", import.meta.url));

test("verification distinguishes ordinary links from mapped and unknown CDN variants", t => {
  const dir = mkdtempSync(join(tmpdir(), "image-verify-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const dist = join(dir, "dist");
  const stage = join(dir, "stage");
  const config = join(dir, "hosts.json");
  mkdirSync(dist);
  mkdirSync(join(stage, "a", "aa"), { recursive: true });
  mkdirSync(join(stage, "b", "aa"), { recursive: true });
  writeFileSync(join(stage, "a", "aa", variant), "image");
  writeFileSync(join(stage, "b", "aa", variant), "wrong group");
  writeFileSync(config, JSON.stringify({ groups: {
    a: { prefixes: ["a"], host: "a.example.test", project: "p-a" },
    b: { prefixes: ["b"], host: "b.example.test", project: "p-b" }
  } }));
  function verify(html) {
    writeFileSync(join(dist, "index.html"), html);
    return spawnSync(process.execPath, [verifier, dist, stage, config], { encoding: "utf8" });
  }
  assert.equal(verify('<a href="https://example.test/de/kontakt/">Kontakt</a>').status, 0);
  assert.equal(verify(`<img src="https://a.example.test/aa/${variant}">`).status, 0);
  assert.equal(verify(`<img src="https://old.example.test/aa/${variant}">`).status, 1);
  assert.equal(verify('<img src="https://a.example.test/aa/missing.webp">').status, 1);
  assert.equal(verify(`<img src="https://b.example.test/aa/${variant}">`).status, 1);
});
