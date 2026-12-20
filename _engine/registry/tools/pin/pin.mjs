#!/usr/bin/env node
// Pins an app's @duwop components the way P9's duwop-source.json does (P9 scripts/gate.mjs duwopPins):
// each file's sha256 as installed in that app, after shadcn rewrote its import paths.
//   node pin.mjs record <appDir>   writes <appDir>/duwop-source.json for every @duwop component file the app has
//   node pin.mjs check <appDir>    exit 1 and "duwop-pin-mismatch: <target>" for each file that no longer matches
// An app that changes a pinned file on purpose re-runs record and says why in its commit.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");
const [cmd, appArg] = process.argv.slice(2);
if (!["record", "check"].includes(cmd) || !appArg) {
  console.error("usage: node pin.mjs record|check <appDir>");
  process.exit(2);
}
const app = resolve(appArg);
const manifestPath = join(app, "duwop-source.json");
const sha = (p) => createHash("sha256").update(readFileSync(p)).digest("hex");
// where shadcn puts each file type in an app (components.json aliases of a default Vite app)
const dirs = { "registry:ui": "src/components/ui", "registry:hook": "src/hooks", "registry:lib": "src/lib" };

if (cmd === "record") {
  const registry = JSON.parse(readFileSync(join(root, "registry.json"), "utf8"));
  const files = [];
  for (const item of registry.items)
    for (const f of item.files ?? []) {
      if (!f.path.startsWith("_engine/registry/ui/")) continue;
      const target = join(dirs[f.type] ?? dirs["registry:ui"], f.path.split("/").pop());
      if (existsSync(join(app, target))) files.push({ registry: `@duwop/${item.name}`, source: f.path, target, sha256: sha(join(app, target)) });
    }
  let commit = "unknown";
  try { commit = execFileSync("git", ["-C", root, "rev-parse", "HEAD"], { encoding: "utf8" }).trim(); } catch {}
  writeFileSync(manifestPath, `${JSON.stringify({ repository: "https://github.com/JudgeBreddd/DUWOP", commit, files }, null, 2)}\n`);
  console.log(`pin: recorded ${files.length} files in ${relative(process.cwd(), manifestPath) || manifestPath}`);
} else {
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  const bad = manifest.files.filter((f) => !existsSync(join(app, f.target)) || sha(join(app, f.target)) !== f.sha256);
  for (const f of bad) console.error(`duwop-pin-mismatch: ${f.target}`);
  if (bad.length) process.exit(1);
  console.log(`pin: all ${manifest.files.length} pinned files match`);
}
