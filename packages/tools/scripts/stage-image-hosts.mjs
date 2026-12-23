#!/usr/bin/env node
// Stage .imagedist into one hardlinked tree per image host group and compute
// which groups changed since the last successful deployment.
// Usage (from apps/reisinger.pictures): node ../../packages/tools/scripts/stage-image-hosts.mjs
import { loadImageHosts, stageImageHosts } from "./image-hosts.mjs";

const HEADERS = `# Image CDN project: content-hashed files are immutable.
/*
  Cache-Control: public, max-age=31536000, immutable
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
`;

const hosts = loadImageHosts("image-hosts.json");
const { manifest, changed } = stageImageHosts({
  sourceDir: ".imagedist",
  outDir: ".pagesdist",
  statePath: ".imagecache/pages-hosts.json",
  hosts,
  headers: HEADERS
});

const total = Object.values(manifest.groups).reduce((sum, group) => sum + group.files, 0);
for (const [name, group] of Object.entries(manifest.groups)) {
  const state = changed.includes(name) ? "CHANGED" : "unchanged";
  console.log(`${name} ${state} ${group.files} files -> https://${group.host} (${group.project})`);
}
console.log(`${total} files staged in .pagesdist; changed groups: ${changed.join(", ") || "none"}`);
