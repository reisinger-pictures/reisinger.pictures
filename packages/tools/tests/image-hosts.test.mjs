import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { loadImageHosts, stageImageHosts } from "../scripts/image-hosts.mjs";

function writeConfig(dir, groups) {
  const path = join(dir, "image-hosts.json");
  writeFileSync(path, JSON.stringify({ groups }));
  return path;
}

test("resolve prefers a two-character prefix over its one-character group", () => {
  const dir = mkdtempSync(join(tmpdir(), "image-hosts-"));
  const hosts = loadImageHosts(
    writeConfig(dir, {
      a: { prefixes: ["a"], host: "a.images.example.com", project: "p-a" },
      a0: { prefixes: ["a0"], host: "a0.images.example.com", project: "p-a0" }
    })
  );

  assert.equal(hosts.resolve("a0")?.name, "a0");
  assert.equal(hosts.resolve("a1")?.name, "a");
  assert.equal(hosts.resolve("b0"), null);
});

test("stageImageHosts hardlinks groups and reports only changed groups", () => {
  const dir = mkdtempSync(join(tmpdir(), "image-stage-"));
  const source = join(dir, ".imagedist");
  for (const [prefix, name] of [
    ["a1", "one.webp"],
    ["af", "two.webp"],
    ["b0", "three.webp"]
  ]) {
    mkdirSync(join(source, prefix), { recursive: true });
    writeFileSync(join(source, prefix, name), `content-${prefix}-${name}`);
  }
  const hosts = loadImageHosts(
    writeConfig(dir, {
      a: { prefixes: ["a"], host: "a.images.example.com", project: "p-a" },
      b: { prefixes: ["b"], host: "b.images.example.com", project: "p-b" }
    })
  );
  const out = join(dir, ".pagesdist");
  const state = join(dir, "state.json");

  const first = stageImageHosts({ sourceDir: source, outDir: out, statePath: state, hosts, headers: "/*\n  X-Test: 1\n" });
  assert.deepEqual(first.changed.sort(), ["a", "b"]);
  assert.equal(first.manifest.groups.a.files, 2);
  assert.equal(first.manifest.groups.b.files, 1);
  assert.equal(statSync(join(out, "a", "a1", "one.webp")).ino, statSync(join(source, "a1", "one.webp")).ino);
  assert.match(readFileSync(join(out, "a", "_headers"), "utf8"), /X-Test: 1/);

  writeFileSync(state, JSON.stringify(first.manifest));
  const second = stageImageHosts({ sourceDir: source, outDir: out, statePath: state, hosts, headers: "/*\n  X-Test: 1\n" });
  assert.deepEqual(second.changed, []);

  const headersChanged = stageImageHosts({ sourceDir: source, outDir: out, statePath: state, hosts, headers: "/*\n  X-Test: 2\n" });
  assert.deepEqual(headersChanged.changed.sort(), ["a", "b"]);
  writeFileSync(state, JSON.stringify(headersChanged.manifest));
  const retargeted = loadImageHosts(writeConfig(dir, {
    a: { prefixes: ["a"], host: "a.images.example.com", project: "p-a2" },
    b: { prefixes: ["b"], host: "b2.images.example.com", project: "p-b" }
  }));
  const targetChanged = stageImageHosts({ sourceDir: source, outDir: out, statePath: state, hosts: retargeted, headers: "/*\n  X-Test: 2\n" });
  assert.deepEqual(targetChanged.changed.sort(), ["a", "b"]);
  writeFileSync(state, JSON.stringify(targetChanged.manifest));

  writeFileSync(join(source, "a1", "four.webp"), "new");
  const third = stageImageHosts({ sourceDir: source, outDir: out, statePath: state, hosts: retargeted, headers: "/*\n  X-Test: 2\n" });
  assert.deepEqual(third.changed, ["a"]);
});

test("stageImageHosts rejects hash prefixes without a group", () => {
  const dir = mkdtempSync(join(tmpdir(), "image-stage-"));
  const source = join(dir, ".imagedist");
  mkdirSync(join(source, "c1"), { recursive: true });
  writeFileSync(join(source, "c1", "one.webp"), "content");
  const hosts = loadImageHosts(
    writeConfig(dir, {
      a: { prefixes: ["a"], host: "a.images.example.com", project: "p-a" }
    })
  );

  assert.throws(
    () => stageImageHosts({ sourceDir: source, outDir: join(dir, ".pagesdist"), statePath: join(dir, "state.json"), hosts, headers: "/*\n" }),
    /no image host group for prefix c1/
  );
});
