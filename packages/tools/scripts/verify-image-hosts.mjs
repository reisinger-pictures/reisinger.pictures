#!/usr/bin/env node
// Verify that every image URL in the built site maps to a staged group file.
// Usage (from apps/reisinger.pictures):
//   node ../../packages/tools/scripts/verify-image-hosts.mjs [dist] [staging] [config]
import { existsSync, readFileSync } from "node:fs";
import { extname, join } from "node:path";
import { loadImageHosts, listFiles } from "./image-hosts.mjs";

const TEXT_EXTENSIONS = new Set([".html", ".xml", ".json", ".txt", ".css", ".js", ".mjs", ".webmanifest"]);
const distDir = process.argv[2] ?? "dist";
const stagingDir = process.argv[3] ?? ".pagesdist";
const configPath = process.argv[4] ?? "image-hosts.json";
const hosts = loadImageHosts(configPath);

const groupByHost = new Map([...hosts.groups.values()].map((group) => [group.host, group.name]));
const urlRe = /https:\/\/([a-z0-9.-]+)\/([0-9a-f]{2})\/([A-Za-z0-9._-]+)/g;

let checked = 0;
let sourceUrls = 0;
const unknownHosts = new Set();
const missing = new Map();

for (const file of listFiles(distDir)) {
  if (!TEXT_EXTENSIONS.has(extname(file))) continue;
  const text = readFileSync(join(distDir, ...file.split("/")), "utf8");
  for (const match of text.matchAll(urlRe)) {
    const [, host, prefix, name] = match;
    if (host === hosts.sourceHost) {
      sourceUrls += 1;
      continue;
    }
    const group = groupByHost.get(host);
    if (!group) {
      if (/images\.reisinger\.pictures$/.test(host)) unknownHosts.add(host);
      continue;
    }
    checked += 1;
    const target = join(stagingDir, group, prefix, name);
    if (!existsSync(target)) missing.set(`${host}/${prefix}/${name}`, file);
  }
}

console.log(`verify-image-hosts: ${checked} mapped URLs checked, ${missing.size} missing, ${sourceUrls} still on ${hosts.sourceHost}`);
if (unknownHosts.size > 0) console.log(`unknown image hosts: ${[...unknownHosts].join(", ")}`);
for (const [url, file] of [...missing].slice(0, 20)) console.log(`MISSING ${url} (referenced by ${file})`);

if (missing.size > 0 || sourceUrls > 0) process.exit(1);
