// CONTRIBUTING rule 6: button text at least 4.5:1. The default button, and the default badge as a link, at rest and
// under the mouse, in every theme and mode the registry ships, on the page and on a card. Run in the dev space after
// test/make-scratch.sh, on the built preview gallery; the theme files are added to it as they are.
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { test } from "node:test";

const types = { ".js": "text/javascript", ".css": "text/css", ".html": "text/html", ".woff2": "font/woff2", ".svg": "image/svg+xml" };
const reg = "_engine/registry";
const themeCss = ["themes", "packs"].flatMap((d) => fs.readdirSync(`${reg}/${d}`).map((n) => `${reg}/${d}/${n}/${n}.css`));
const css = themeCss.map((f) => fs.readFileSync(f, "utf8")).join("\n");
const core = fs.readFileSync(`${reg}/core/duwop.css`, "utf8");
const ids = (s, re) => [...s.matchAll(re)].map((m) => m[1]);
const modes = [...new Set([
  ...ids(core + css, /^\.dark\[data-theme="([\w-]+)"\]/gm).map((id) => `${id} dark`),
  ...ids(css, /^\[data-theme="([\w-]+)"\]:not\(\.dark\)/gm).map((id) => `${id} light`),
  "duskwood light",
])].sort();

// Under 4.5 because of the theme's own colours, not the components (measured 2026-12-26): three Gods gilt gradients at
// their worst stop, and Redline and Hades, whose dark red is too close to their dark text once dimmed. A fix takes its line out.
const known = [
  "apollo light: button rest", "apollo light: button hover",
  "hades dark: button rest", "hades dark: button hover", "hades dark: badge hover",
  "olympus light: button rest", "olympus light: button hover",
  "redline dark: button hover", "redline dark: badge hover",
];

test("the default button and a badge link keep 4.5:1 text, at rest and under the mouse, in every theme but the known ones", async () => {
  const dist = path.resolve("scratch/app/dist-preview");
  const server = http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, "http://x").pathname).replace(/^\/DUWOP/, "");
    const file = path.join(dist, p.endsWith("/") ? `${p}index.html` : p);
    fs.readFile(file, (err, body) => (err ? res.writeHead(404).end() : res.writeHead(200, { "content-type": types[path.extname(file)] ?? "application/octet-stream" }).end(body)));
  });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  const { chromium } = await import("playwright");
  const browser = await chromium.launch();
  const bad = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto(`http://127.0.0.1:${server.address().port}/DUWOP/?fx=`);
    await page.waitForSelector('[data-gallery="badge"] [data-slot="badge"]');
    await page.addStyleTag({ content: `${css}\n*, *::before, *::after { transition: none !important; animation: none !important; }` });
    await page.evaluate(() => {
      const button = document.querySelector('[data-gallery="button"] [data-slot="button"][data-variant="default"]');
      const badge = document.querySelector('[data-gallery="badge"] [data-slot="badge"]');
      const host = document.createElement("div");
      host.style.cssText = "position:fixed;top:0;left:0;z-index:99999;padding:20px;display:flex;gap:20px;background:var(--background)";
      const b = button.cloneNode(false);
      const a = document.createElement("a");
      for (const at of badge.attributes) a.setAttribute(at.name, at.value);
      a.dataset.variant = "default"; // useRender sets it in the app
      a.href = "#";
      for (const [el, id] of [[b, "button"], [a, "badge"]]) {
        el.id = `probe-${id}`;
        el.textContent = "Save changes";
        host.append(el);
      }
      document.body.append(host);
    });
    for (const mode of modes) {
      const [theme, shade] = mode.split(" ");
      await page.evaluate(([t, d]) => {
        document.documentElement.dataset.theme = t;
        document.documentElement.classList.toggle("dark", d);
      }, [theme, shade === "dark"]);
      const line = [];
      for (const part of ["button", "badge"]) {
        for (const state of ["rest", "hover"]) {
          if (state === "hover") await page.hover(`#probe-${part}`);
          else await page.mouse.move(700, 700);
          const r = await page.$eval(`#probe-${part}`, (el) => {
            const cs = getComputedStyle(el);
            const ctx = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
            const lum = (...layers) => {
              for (const c of layers) { ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1); }
              const [r, g, b] = [...ctx.getImageData(0, 0, 1, 1).data].map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
              return 0.2126 * r + 0.7152 * g + 0.0722 * b;
            };
            const probe = el.parentElement.appendChild(document.createElement("i"));
            // A gradient button (Gods, Event Horizon Prime) counts by its worst colour stop.
            const stops = cs.backgroundImage.match(/(?:rgba?|oklch|oklab|color)\([^()]*\)/g) ?? [];
            const ratios = ["--background", "--card"].flatMap((v) => {
              probe.style.color = `var(${v})`;
              const page = ["white", getComputedStyle(probe).color, cs.backgroundColor];
              return (stops.length ? stops : ["transparent"]).map((stop) => {
                const [hi, lo] = [lum(...page, stop), lum(...page, stop, cs.color)].sort((x, y) => y - x);
                return (hi + 0.05) / (lo + 0.05);
              });
            });
            probe.remove();
            return { hovered: el.matches(":hover"), ratio: Math.min(...ratios), image: cs.backgroundImage !== "none" };
          });
          assert.equal(r.hovered, state === "hover", `${mode} ${part}: the mouse is not where the test put it`);
          line.push(`${part} ${state} ${r.ratio.toFixed(2)}${r.image ? " (gradient)" : ""}`);
          if (r.ratio < 4.5) bad.push(`${mode}: ${part} ${state}`);
        }
      }
      console.log(`${mode}: ${line.join(", ")}`);
      if (mode === "duskwood light") {
        for (const part of ["button", "badge"]) {
          await page.hover(`#probe-${part}`);
          console.log(`DUWOP_SHOT contrast-${part}-hover ` + (await page.screenshot({ clip: { x: 0, y: 0, width: 320, height: 80 } })).toString("base64"));
        }
      }
    }
  } finally {
    await browser.close();
    server.close();
  }
  assert.deepEqual(bad, known);
});
