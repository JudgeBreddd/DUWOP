// Every component item installs into a fresh base-nova app and the app still builds (tsc -b, then vite build).
// The install and build run in test/make-scratch.sh (the dev space's online install step); this reads the result.
import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";

test("@duwop/base and the blocks install every component, typeset and block, and the app builds", () => {
  const app = "scratch/app";
  const reg = JSON.parse(fs.readFileSync("registry.json", "utf8"));
  const ui = reg.items.filter((i) => i.files?.some((f) => /^_engine\/registry\/(ui|blocks)\//.test(f.path)));
  const missing = ui.flatMap((i) => i.files).map((f) => f.path.split("/").pop())
    .filter((f) => !["src/components/ui", "src/components", "src/hooks", "src/lib"].some((d) => fs.existsSync(`${app}/${d}/${f}`)));
  console.log(`items: ${ui.length}; files not found in the app: ${missing.length ? missing.join(" ") : "none"}`);
  assert.deepEqual(missing, []);
  const css = fs.readFileSync(`${app}/src/index.css`, "utf8");
  assert.ok(css.includes("[data-md] pre code"), "@duwop/typeset's rules are not in the app's index.css");
  const rc = fs.readFileSync(`${app}/build-app.rc`, "utf8").trim();
  if (rc !== "0") console.log(fs.readFileSync(`${app}/build-app.log`, "utf8").slice(-6000));
  assert.equal(rc, "0", "npm run build failed in the scratch app");
});

test("the pin check fails on an edited component and passes once it is restored", async () => {
  const { execFileSync } = await import("node:child_process");
  const app = "scratch/app";
  const pin = (cmd) => {
    try {
      return { rc: 0, out: execFileSync("node", ["_engine/registry/tools/pin/pin.mjs", cmd, app], { encoding: "utf8", stdio: "pipe" }) };
    } catch (e) {
      return { rc: e.status, out: `${e.stdout}${e.stderr}` };
    }
  };
  console.log(pin("record").out.trim());
  const manifest = JSON.parse(fs.readFileSync(`${app}/duwop-source.json`, "utf8"));
  assert.ok(manifest.files.length > 50, `only ${manifest.files.length} files pinned`);
  assert.equal(pin("check").rc, 0, "fresh install does not match its own pins");
  const file = `${app}/src/components/ui/button.tsx`;
  const original = fs.readFileSync(file);
  fs.appendFileSync(file, "\n// edited\n");
  const edited = pin("check");
  fs.writeFileSync(file, original);
  console.log(`edited: rc ${edited.rc}: ${edited.out.trim()}`);
  assert.equal(edited.rc, 1);
  assert.match(edited.out, /duwop-pin-mismatch: src\/components\/ui\/button\.tsx/);
  const restored = pin("check");
  console.log(`restored: rc ${restored.rc}: ${restored.out.trim()}`);
  assert.equal(restored.rc, 0);
});
