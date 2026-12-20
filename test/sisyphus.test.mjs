// Sisyphus checks. Run in the dev space after test/make-scratch.sh:
//   1. every CSS variable P9 /next resolves on <html> resolves the same in a fresh base-nova app on Sisyphus
//   2. the theme list in the built registry is Tyler's keep list
// Screenshots go out in the log as "DUWOP_SHOT <name> <base64 png>" (the dev space keeps no files).
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { test } from "node:test";

const json = (name) => JSON.parse(fs.readFileSync(`public/r/${name}.json`, "utf8"));
const content = (name, file) => json(name).files.find((f) => f.path.endsWith(file)).content;

test("Sisyphus resolves every variable P9 /next does", async () => {
  const { chromium } = await import("playwright");
  const dist = path.resolve("scratch/app/dist-test");
  const server = http.createServer((req, res) => {
    const file = path.join(dist, decodeURIComponent(new URL(req.url, "http://x").pathname));
    fs.readFile(file, (err, body) => {
      if (err) return res.writeHead(404).end();
      res.writeHead(200, { "content-type": file.endsWith(".css") ? "text/css" : "text/html" }).end(body);
    });
  });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1100, height: 480 } });
    const read = async (name) => {
      await page.goto(`http://127.0.0.1:${server.address().port}/${name}.html`);
      const vars = await page.evaluate(() => {
        const names = new Set();
        const walk = (rules) => {
          for (const r of rules) {
            if (r.style) for (const p of r.style) if (p.startsWith("--") && !p.startsWith("--tw-")) names.add(p);
            if (r.cssRules) walk(r.cssRules);
          }
        };
        for (const s of document.styleSheets) walk(s.cssRules);
        const cs = getComputedStyle(document.documentElement);
        return Object.fromEntries([...names].sort().map((n) => [n, cs.getPropertyValue(n).trim()]));
      });
      console.log(`DUWOP_SHOT ${name} ` + (await page.screenshot({ animations: "disabled" })).toString("base64"));
      return vars;
    };
    const p9 = await read("p9");
    const sis = await read("sisyphus");
    const differ = Object.keys(p9).filter((k) => p9[k] !== (sis[k] ?? "")).map((k) => `${k}\n    P9 /next: ${p9[k] || "(unset)"}\n    Sisyphus: ${sis[k] || "(unset)"}`);
    const extra = Object.keys(sis).filter((k) => !(k in p9) && sis[k]);
    console.log(`P9 /next variables: ${Object.keys(p9).length}; differ on Sisyphus: ${differ.length}`);
    assert.ok(Object.keys(p9).length > 100, "too few variables read from P9 /next: the test page did not load");
    for (const d of differ) console.log("  " + d);
    console.log(`Set on Sisyphus only (DUWOP's own, not compared): ${extra.join(" ")}`);
    assert.equal(differ.length, 0, `${differ.length} variables differ`);
  } finally {
    await browser.close();
    server.close();
  }
});

test("the built registry's themes are Tyler's keep list", () => {
  const core = content("theme", "theme.ts");
  const list = core.slice(core.indexOf("export const themes"), core.indexOf("export const effects"));
  const ids = [...list.matchAll(/id: "([^"]+)"/g)].map((m) => m[1]);
  // add-on themes (theme-<id> items) and the packs
  const items = json("registry").items.filter((i) => i.name.startsWith("theme-")).map((i) => [i.name, `${i.name.slice(6)}.ts`]);
  for (const [item, file] of [...items, ["command-center", "command-center.ts"], ["aphrodite", "aphrodite.ts"], ["gods", "gods.ts"]])
    ids.push(...[...content(item, file).matchAll(/(?:id: |god\()"([^"]+)"/g)].map((m) => m[1]));
  const keep = ["duskwood", "midnight", "synthwave", "linen", "sisyphus", "p9-event-horizon-azure",
    "event-horizon-prime", "redline", "night-drive", "event-horizon", "aphrodite-blue", "aphrodite-charcoal",
    "olympus", "apollo", "athena", "poseidon", "hades", "ra",
    "liquid"]; // liquid: new upstream (2026-12-20 sync), kept until Tyler decides
  console.log("themes:", ids.join(" "));
  assert.deepEqual([...ids].sort(), [...keep].sort());
  assert.match(core, /data-amoled/, "the AMOLED switch is gone");
});
