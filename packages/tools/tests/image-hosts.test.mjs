import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { loadImageHosts, rewriteImageHosts, stageImageHosts } from "../scripts/image-hosts.mjs";

function writeConfig(dir, groups) {
  const path = join(dir, "image-hosts.json");
  writeFileSync(path, JSON.stringify({ sourceHost: "images.example.com", groups }));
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

test("rewriteImageHosts maps known prefixes and leaves everything else alone", () => {
  const dir = mkdtempSync(join(tmpdir(), "image-hosts-"));
  const hosts = loadImageHosts(
    writeConfig(dir, {
      a: { prefixes: ["a"], host: "a.images.example.com", project: "p-a" },
      f: { prefixes: ["f"], host: "f.images.example.com", project: "p-f" }
    })
  );

  const input = [
    'src="https://images.example.com/ab/abcdef_256.webp"',
    'srcset="https://images.example.com/f1/123456_640.avif 640w"',
    'src="https://images.example.com/zz/unknown_256.webp"',
    'src="https://other.example.com/ab/abcdef_256.webp"'
  ].join("\n");
  const output = rewriteImageHosts(input, hosts);

  assert.match(output, /https:\/\/a\.images\.example\.com\/ab\/abcdef_256\.webp/);
  assert.match(output, /https:\/\/f\.images\.example\.com\/f1\/123456_640\.avif/);
  assert.match(output, /https:\/\/images\.example\.com\/zz\/unknown_256\.webp/);
  assert.match(output, /https:\/\/other\.example\.com\/ab\/abcdef_256\.webp/);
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
  const second = stageImageHosts({ sourceDir: source, outDir: out, statePath: state, hosts, headers: "/*\n" });
  assert.deepEqual(second.changed, []);

  writeFileSync(join(source, "a1", "four.webp"), "new");
  const third = stageImageHosts({ sourceDir: source, outDir: out, statePath: state, hosts, headers: "/*\n" });
  assert.deepEqual(third.changed, ["a"]);
});
