import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, mkdir, cp, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { dev } from "astro";
import { processImages } from "@all-the.rest/astro-image-cdn";
import sharp from "sharp";

const app = fileURLToPath(new URL("../", import.meta.url));
const original = await sharp({ create: { width: 137, height: 83, channels: 3, background: "red" } }).png().toBuffer();
const cdnOptions = { widths: [32, 64], formats: ["webp"], includeSourceFormat: false, includeNativeWidth: false };
const files = [
  "src/components/ResponsiveImage.astro", "src/components/ResponsiveImageLoading.ts",
  "src/components/ExifInfoOverlay.astro", "src/components/GalleryLayout.ts", "src/components/image.utils.ts",
  "src/images/slug-map.ts", "src/images/image-manifest.ts", "src/images/image-config.ts", "src/types/image-metadata.ts",
  "image-hosts.json", "vite-plugin-image-meta.mjs",
];

async function variantState(root) {
  const dir = join(root, ".imagedist");
  const out = new Map();
  for (const name of await readdir(dir, { recursive: true })) {
    const file = join(dir, name);
    const info = await stat(file);
    if (!info.isFile()) continue;
    const hash = createHash("sha256").update(await readFile(file)).digest("hex");
    out.set(name, `${hash}:${info.mtimeMs}`);
  }
  return out;
}

test("local dev generates cached CDN variants that the image build reuses without reprocessing", async t => {
  const root = await mkdtemp(join(app, ".dev-variants-test-"));
  let server;
  t.after(async () => { if (server) await server.stop(); await rm(root, { recursive: true, force: true }); });
  for (const file of files) {
    await mkdir(dirname(join(root, file)), { recursive: true });
    await cp(join(app, file), join(root, file));
  }
  await mkdir(join(root, "src/pages"), { recursive: true });
  await mkdir(join(root, "src/content/synthetic"), { recursive: true });
  await writeFile(join(root, "src/content/synthetic/unpublished.png"), original);
  await writeFile(join(root, "src/content/synthetic/unpublished.yaml"), "slug: unpublished\ndescription: Synthetic original\n");
  await writeFile(join(root, "src/pages/index.astro"), `---
import ResponsiveImage from "../components/ResponsiveImage.astro";
---
<ResponsiveImage name="unpublished" />
<ResponsiveImage name="unpublished" showInfo={true} fit="cover" />
<ResponsiveImage name="unpublished" showInfo={true} fit="contain" />
`);
  await writeFile(join(root, "tsconfig.json"), JSON.stringify({ extends: "../tsconfig.json" }));
  await writeFile(join(root, "astro.config.mjs"), `import { defineConfig } from "astro/config";
import cdn from "@all-the.rest/astro-image-cdn";
import meta from "./vite-plugin-image-meta.mjs";
export default defineConfig({server:{host:"127.0.0.1",port:0},devToolbar:{enabled:false},vite:{plugins:[meta()]},integrations:[cdn({baseUrl:"https://cdn.invalid",...${JSON.stringify(cdnOptions)}})]});`);

  server = await dev({ root, logLevel: "error", server: { host: "127.0.0.1", port: 0 } });
  const base = `http://127.0.0.1:${server.address.port}`;
  const response = await fetch(base);
  assert.equal(response.status, 200);
  const html = await response.text();
  const pictures = [...html.matchAll(/<picture\b[^>]*>/g)].map(match => match[0]);
  assert.equal(pictures.length, 3, html);
  const variantUrls = [...html.matchAll(/\/_astro-image-cdn\/[^"' )]+/g)].map(match => match[0]);
  assert.ok(variantUrls.length >= 3, html);
  for (const image of [...html.matchAll(/<img\b[^>]*>/g)].map(match => match[0])) {
    assert.match(image, /srcset=/);
    assert.match(image, /data-pswp-width="64"/);
    assert.match(image, /data-pswp-height="[\d.]+"/);
  }
  for (const src of new Set(variantUrls)) {
    const got = await fetch(new URL(src, base));
    assert.equal(got.status, 200, src);
    assert.match(got.headers.get("content-type") ?? "", /^image\/webp$/);
  }
  const devState = await variantState(root);
  assert.ok(devState.size > 0);
  const manifestBefore = await readFile(join(root, ".astro-image-cdn/manifest.json"), "utf8");

  await server.stop();
  server = undefined;
  const processed = await processImages({ rootDir: root, sources: ["src"], ...cdnOptions });
  assert.equal(processed.processed, 0);
  assert.equal(processed.skipped, 1);
  assert.deepEqual(await variantState(root), devState);
  assert.equal(await readFile(join(root, ".astro-image-cdn/manifest.json"), "utf8"), manifestBefore);

  execFileSync(process.execPath, [join(app, "node_modules/astro/bin/astro.mjs"), "build"], {
    cwd: root, env: { ...process.env, ASTRO_TELEMETRY_DISABLED: "1", NODE_ENV: "production" }, encoding: "utf8", timeout: 120000,
  });
  const built = await readFile(join(root, "dist/index.html"), "utf8");
  assert.equal([...built.matchAll(/<picture\b/g)].length, 3);
  assert.match(built, /https:\/\/cdn\.invalid\//);
  assert.match(built, /srcset=/);
  assert.doesNotMatch(built, /unpublished\.png|\/@fs\/|\/_astro-image-cdn\//);
  const distEntries = await readdir(join(root, "dist"), { recursive: true });
  assert.ok(!distEntries.some(entry => /\.(png|webp)$/i.test(entry)), distEntries.join(", "));
  assert.deepEqual(await variantState(root), devState);
});
