import { createHash } from "node:crypto";
import { existsSync, linkSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";

const PREFIX_RE = /^[0-9a-f]{1,2}$/;
const HASH_DIR_RE = /^[0-9a-f]{2}$/;

/**
 * Load and validate image-hosts.json. `resolve(prefix2)` returns the group for a
 * two-character hash directory. A two-character prefix entry wins over a
 * one-character entry, so a full group can later be split without moving the
 * other prefixes.
 */
export function loadImageHosts(configPath) {
  const config = JSON.parse(readFileSync(configPath, "utf8"));
  if (typeof config.sourceHost !== "string" || config.sourceHost.length === 0) {
    throw new Error(`${configPath}: sourceHost is required`);
  }
  if (!config.groups || typeof config.groups !== "object") {
    throw new Error(`${configPath}: groups is required`);
  }

  const byPrefix = new Map();
  const byName = new Map();
  for (const [name, group] of Object.entries(config.groups)) {
    if (!Array.isArray(group.prefixes) || group.prefixes.length === 0) {
      throw new Error(`${configPath}: group ${name} needs prefixes`);
    }
    if (typeof group.host !== "string" || typeof group.project !== "string") {
      throw new Error(`${configPath}: group ${name} needs host and project`);
    }
    for (const prefix of group.prefixes) {
      if (!PREFIX_RE.test(prefix)) {
        throw new Error(`${configPath}: group ${name} has invalid prefix ${prefix}`);
      }
      const existing = byPrefix.get(prefix);
      if (existing) {
        throw new Error(`${configPath}: prefix ${prefix} is in ${existing.name} and ${name}`);
      }
      byPrefix.set(prefix, { name, ...group });
    }
    byName.set(name, { name, ...group });
  }

  return {
    sourceHost: config.sourceHost,
    groups: byName,
    resolve(prefix2) {
      if (typeof prefix2 !== "string" || prefix2.length < 2) return null;
      return byPrefix.get(prefix2.slice(0, 2)) ?? byPrefix.get(prefix2.slice(0, 1)) ?? null;
    },
  };
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Rewrite absolute image URLs from the single CDN host to the group host:
 * https://images.reisinger.pictures/ab/<hash>_1200.webp
 *   -> https://a.images.reisinger.pictures/ab/<hash>_1200.webp
 * Unknown prefixes are left untouched (the old host keeps serving them).
 */
export function rewriteImageHosts(text, hosts) {
  const re = new RegExp(`https://${escapeRegExp(hosts.sourceHost)}/([0-9a-f]{2})/`, "g");
  return text.replace(re, (match, prefix) => {
    const group = hosts.resolve(prefix);
    return group ? `https://${group.host}/${prefix}/` : match;
  });
}

/** Recursively list files as POSIX-style paths relative to root. */
export function listFiles(root) {
  const out = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile()) out.push(relative(root, full).split(sep).join("/"));
      else throw new Error(`unsupported entry: ${full}`);
    }
  };
  walk(root);
  return out.sort();
}

function groupHash(paths) {
  return createHash("sha256").update(paths.join("\n")).digest("hex");
}

/**
 * Build one hardlinked staging tree per group from .imagedist, write a _headers
 * file into each tree and compare each group's path manifest with the previous
 * state. Returns { manifest, changed } and writes them to outDir.
 */
export function stageImageHosts({ sourceDir, outDir, statePath, hosts, headers }) {
  if (!existsSync(sourceDir)) throw new Error(`missing source directory: ${sourceDir}`);
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });

  const files = listFiles(sourceDir);
  const perGroup = new Map();
  for (const name of hosts.groups.keys()) perGroup.set(name, []);
  for (const file of files) {
    const [prefix] = file.split("/");
    if (!HASH_DIR_RE.test(prefix)) throw new Error(`unexpected image path: ${file}`);
    const group = hosts.resolve(prefix);
    if (!group) throw new Error(`no image host group for prefix ${prefix} (${file})`);
    perGroup.get(group.name).push(file);
  }

  const previous = existsSync(statePath)
    ? JSON.parse(readFileSync(statePath, "utf8"))
    : { groups: {} };
  const manifest = { groups: {} };
  const changed = [];

  for (const [name, group] of hosts.groups) {
    const groupFiles = perGroup.get(name).sort();
    const groupDir = join(outDir, name);
    mkdirSync(groupDir, { recursive: true });
    let bytes = 0;
    for (const file of groupFiles) {
      const target = join(groupDir, ...file.split("/"));
      mkdirSync(dirname(target), { recursive: true });
      linkSync(join(sourceDir, ...file.split("/")), target);
      bytes += statSync(target).size;
    }
    writeFileSync(join(groupDir, "_headers"), headers);

    const hash = groupHash(groupFiles);
    manifest.groups[name] = {
      host: group.host,
      project: group.project,
      files: groupFiles.length,
      bytes,
      hash,
    };
    if (previous.groups?.[name]?.hash !== hash) changed.push(name);
  }

  writeFileSync(join(outDir, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
  writeFileSync(join(outDir, "changed.json"), `${JSON.stringify(changed)}\n`);
  return { manifest, changed };
}
