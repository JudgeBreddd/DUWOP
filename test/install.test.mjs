// Every component item installs into a fresh base-nova app and the app still builds (tsc -b, then vite build).
// The install and build run in test/make-scratch.sh (the dev space's online install step); this reads the result.
import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";

test("every @duwop component installs and the app builds", () => {
  const app = "scratch/app";
  const reg = JSON.parse(fs.readFileSync("registry.json", "utf8"));
  const ui = reg.items.filter((i) => i.files?.some((f) => f.path.startsWith("_engine/registry/ui/")));
  const missing = ui.flatMap((i) => i.files).map((f) => f.path.split("/").pop())
    .filter((f) => !["src/components/ui", "src/hooks", "src/lib"].some((d) => fs.existsSync(`${app}/${d}/${f}`)));
  console.log(`items: ${ui.length}; files not found in the app: ${missing.length ? missing.join(" ") : "none"}`);
  assert.deepEqual(missing, []);
  const rc = fs.readFileSync(`${app}/build-app.rc`, "utf8").trim();
  if (rc !== "0") console.log(fs.readFileSync(`${app}/build-app.log`, "utf8").slice(-6000));
  assert.equal(rc, "0", "npm run build failed in the scratch app");
});
