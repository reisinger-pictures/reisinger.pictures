#!/usr/bin/env node
// Rewrite absolute image URLs in the built site to the per-group Pages hosts.
// Run after `astro build`, before the Pages deployments. Idempotent.
import { readFileSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";
import { loadImageHosts, listFiles, rewriteImageHosts } from "./image-hosts.mjs";

const TEXT_EXTENSIONS = new Set([
  ".html",
  ".xml",
  ".json",
  ".txt",
  ".css",
  ".js",
  ".mjs",
  ".webmanifest",
  ".svg"
]);

const distDir = process.argv[2] ?? "dist";
const configPath = process.argv[3] ?? "image-hosts.json";
const hosts = loadImageHosts(configPath);

let scanned = 0;
let rewritten = 0;
let replacements = 0;

for (const file of listFiles(distDir)) {
  if (!TEXT_EXTENSIONS.has(extname(file))) continue;
  scanned += 1;
  const path = join(distDir, ...file.split("/"));
  const before = readFileSync(path, "utf8");
  const after = rewriteImageHosts(before, hosts);
  if (after !== before) {
    const count = before.split(`https://${hosts.sourceHost}/`).length - after.split(`https://${hosts.sourceHost}/`).length;
    replacements += count;
    rewritten += 1;
    writeFileSync(path, after);
  }
}

console.log(`rewrite-image-hosts: ${scanned} text files scanned, ${rewritten} rewritten, ${replacements} URLs mapped`);
