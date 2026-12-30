import assert from "node:assert/strict";
import { copyFileSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const script = fileURLToPath(new URL("../../../apps/reisinger.pictures/scripts/deploy-pages.sh", import.meta.url));

test("preview never uploads shared image groups or updates their state", t => {
  const dir = mkdtempSync(join(tmpdir(), "preview-deploy-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const bin = join(dir, "bin");
  const scripts = join(dir, "scripts");
  const log = join(dir, "uploads");
  mkdirSync(bin);
  mkdirSync(scripts);
  mkdirSync(join(dir, ".pagesdist"));
  mkdirSync(join(dir, ".imagecache"));
  copyFileSync(script, join(scripts, "deploy.sh"));
  writeFileSync(join(dir, ".imagecache", "pages-hosts.json"), "previous-state");
  writeFileSync(join(dir, ".pagesdist", "manifest.json"), "must-not-be-saved");
  writeFileSync(join(bin, "pnpm"), '#!/usr/bin/env bash\nif [[ "$1" == "exec" ]]; then echo "$*" >> "$UPLOAD_LOG"; fi\n', { mode: 0o755 });
  writeFileSync(join(bin, "node"), '#!/usr/bin/env bash\nif [[ "$1" == "-e" ]]; then cat "$CHANGED_FIXTURE"; fi\n', { mode: 0o755 });
  const changed = join(dir, "changed");
  const env = { ...process.env, PATH: `${bin}:${process.env.PATH}`, UPLOAD_LOG: log, CHANGED_FIXTURE: changed };
  const run = groups => {
    writeFileSync(changed, groups);
    writeFileSync(log, "");
    return spawnSync("bash", [join(scripts, "deploy.sh"), "--preview"], { cwd: dir, env, encoding: "utf8" });
  };
  const blocked = run("a");
  assert.equal(blocked.status, 1);
  assert.match(blocked.stderr, /Preview cannot publish changed image groups/);
  assert.equal(readFileSync(log, "utf8"), "");
  assert.equal(readFileSync(join(dir, ".imagecache", "pages-hosts.json"), "utf8"), "previous-state");

  const allowed = run("");
  assert.equal(allowed.status, 0, allowed.stderr);
  assert.equal(readFileSync(log, "utf8"), "exec wrangler pages deploy dist --project-name reisinger-pictures --branch preview --commit-dirty=true\n");
  assert.equal(readFileSync(join(dir, ".imagecache", "pages-hosts.json"), "utf8"), "previous-state");
});
