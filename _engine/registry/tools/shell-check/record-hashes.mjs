#!/usr/bin/env node
// Records the hash of @duwop/app-shell as shadcn installs it, per SHELL_VERSION, in
// parts/app-shell/installed-hashes.json. Runs after `shadcn build` (npm run build). baseline-check.py reads the file to
// tell an app's copy apart: ok (current version), outdated (an older version) or modified (no version at all).
// shadcn drops the file's leading comment and rewrites import paths to each app's aliases, so neither counts.
// Keep installedHash() in step with norm_hash() in ICM's baseline-check.py.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export function installedHash(text) {
  const lines = text.replace(/\r\n/g, "\n").split("\n").map((l) => l.trimEnd());
  let i = 0;
  while (i < lines.length && (!lines[i].trim() || lines[i].trimStart().startsWith("//") || /^["']use client["'];?$/.test(lines[i].trim()))) i++;
  const body = `${lines.slice(i).join("\n").trim()}\n`.replace(/(\bfrom\s*|^import\s*)(["'])[^"'\n]*\2/gm, '$1""');
  return createHash("sha256").update(body).digest("hex");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = join(dirname(fileURLToPath(import.meta.url)), "../../parts/app-shell");
  const src = readFileSync(join(dir, "app-shell.tsx"), "utf8");
  const version = src.match(/SHELL_VERSION\s*=\s*["']([^"']+)/)?.[1];
  if (!version) {
    console.error("record-hashes: app-shell.tsx has no SHELL_VERSION");
    process.exit(1);
  }
  const out = join(dir, "installed-hashes.json");
  const known = existsSync(out) ? JSON.parse(readFileSync(out, "utf8")) : { current: version, versions: {} };
  const hash = installedHash(src);
  const was = known.versions[version];
  // released: versions already published. Their hashes are history (installed copies are matched against them), so a
  // changed file under one stops the build. Add a version to released when it is published (CONTRIBUTING).
  known.released ??= [];
  if (was && was !== hash && known.released.includes(version)) {
    console.error(`record-hashes: app-shell.tsx changed but SHELL_VERSION is still ${version}, which is released. Bump SHELL_VERSION; its old hash stays.`);
    process.exit(1);
  }
  if (was && was !== hash)
    console.warn(`record-hashes: app-shell.tsx changed under unreleased ${version}; its hash is replaced.`);
  known.versions[version] = hash;
  known.current = version;
  writeFileSync(out, `${JSON.stringify(known, null, 2)}\n`);
  console.log(`record-hashes: app-shell ${version} ${hash.slice(0, 12)}`);
}
