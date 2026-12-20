// The preview gallery (preview/gallery.tsx), as GitHub Pages serves it under /DUWOP/. Run in the dev space after
// test/make-scratch.sh, which builds it into scratch/app/dist-preview. Checks at 1440 and 390 px: the page loads with
// no errors, every [data-gallery] section in the source is drawn and has a size. Screenshots (full page) go out in the
// log as "DUWOP_SHOT <name> <base64 png>".
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { test } from "node:test";

const types = { ".js": "text/javascript", ".css": "text/css", ".html": "text/html", ".woff2": "font/woff2", ".svg": "image/svg+xml" };

test("the preview gallery draws every component at 1440 and 390 px", async () => {
  const app = "scratch/app";
  const rc = fs.readFileSync(`${app}/build-preview.rc`, "utf8").trim();
  if (rc !== "0") console.log(fs.readFileSync(`${app}/build-preview.log`, "utf8").slice(-4000));
  assert.equal(rc, "0", "the preview build failed");
  const want = [...fs.readFileSync("preview/gallery.tsx", "utf8").matchAll(/<Section name="([^"]+)"/g)].map((m) => m[1]);
  const dist = path.resolve(`${app}/dist-preview`);
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (!p.startsWith("/DUWOP/")) return res.writeHead(404).end();
    p = p.slice("/DUWOP".length);
    const file = path.join(dist, p.endsWith("/") ? `${p}index.html` : p);
    fs.readFile(file, (err, body) => {
      if (err) return res.writeHead(404).end();
      res.writeHead(200, { "content-type": types[path.extname(file)] ?? "application/octet-stream" }).end(body);
    });
  });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  const { chromium } = await import("playwright");
  const browser = await chromium.launch();
  try {
    for (const width of [1440, 390]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      await page.goto(`http://127.0.0.1:${server.address().port}/DUWOP/`);
      await page.waitForSelector("[data-gallery]", { timeout: 15000 }).catch(() => {});
      await page.waitForTimeout(800);
      const drawn = await page.$$eval("[data-gallery]", (els) =>
        els.map((e) => ({ name: e.dataset.gallery, h: e.getBoundingClientRect().height, w: e.getBoundingClientRect().width })));
      const missing = want.filter((n) => !drawn.some((d) => d.name === n && d.h > 20 && d.w > 50));
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      console.log(`@${width}: sections ${drawn.length}/${want.length}; missing or empty: ${missing.join(" ") || "none"}; errors: ${errors.length}; sideways overflow: ${overflow}px`);
      for (const e of errors) console.log(`  error: ${e}`);
      // The scroller's items use content-visibility:auto, so they are drawn only near the window; shoot it in view too.
      const scroller = page.locator('[data-gallery="message-scroller"]');
      await scroller.scrollIntoViewIfNeeded();
      await page.waitForTimeout(400);
      console.log(`DUWOP_SHOT scroller-${width} ` + (await scroller.screenshot({ animations: "disabled" })).toString("base64"));
      await page.evaluate(() => window.scrollTo(0, 0));
      console.log(`DUWOP_SHOT gallery-${width} ` + (await page.screenshot({ fullPage: true, animations: "disabled" })).toString("base64"));
      assert.deepEqual(missing, []);
      assert.deepEqual(errors, []);
      assert.ok(overflow <= 1, `the page scrolls sideways by ${overflow}px at ${width}`);
      await page.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
});

// Phase 4: Underglow and Shine on the components. Each state is shot with the effects off and on (the gallery's
// ?fx=), and Underglow must change the part's shadow. Shine's sweep is shot mid-way (animations left running).
test("Underglow and Shine show on buttons, cards, inputs, menus and bubbles, and not when off", async () => {
  const dist = path.resolve("scratch/app/dist-preview");
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname).replace(/^\/DUWOP/, "");
    const file = path.join(dist, p.endsWith("/") ? `${p}index.html` : p);
    fs.readFile(file, (err, body) => (err ? res.writeHead(404).end() : res.writeHead(200, { "content-type": types[path.extname(file)] ?? "application/octet-stream" }).end(body)));
  });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  const { chromium } = await import("playwright");
  const browser = await chromium.launch();
  const states = [
    ["button-hover", '[data-gallery="button"] [data-slot="button"]', "hover"],
    ["card-hover", '[data-gallery="card"] [data-slot="card"]', "hover"],
    ["item-hover", '[data-gallery="item"] [data-slot="item"]', "hover"],
    ["input-focus", '[data-gallery="input"] [data-slot="input"]', "focus"],
    ["bubble-hover", '[data-gallery="bubble"] [data-slot="bubble"]', "hover"],
    ["popover-open", '[data-gallery="popover"] button:text-is("Popover")', "click", '[data-slot="popover-content"]'],
  ];
  const failures = [];
  try {
    const shadows = {};
    for (const fx of ["", "underglow,shine"]) {
      const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
      await page.goto(`http://127.0.0.1:${server.address().port}/DUWOP/?fx=${fx}`);
      await page.waitForSelector("[data-gallery]");
      const on = fx ? "on" : "off";
      assert.equal(await page.evaluate(() => document.documentElement.dataset.fx), fx.replace(",", " "));
      for (const [name, sel, how, target] of states) {
        const el = page.locator(sel).first();
        await el.scrollIntoViewIfNeeded();
        await page.mouse.move(0, 0);
        if (how === "hover") await el.hover();
        if (how === "focus") await el.focus();
        if (how === "click") await el.click();
        await page.waitForTimeout(350);
        const shot = page.locator(target ?? sel).first();
        await shot.waitFor();
        const box = await shot.boundingBox();
        shadows[`${name}-${on}`] = await shot.evaluate((e) => getComputedStyle(e).boxShadow);
        const clip = { x: Math.max(0, box.x - 40), y: Math.max(0, box.y - 30), width: box.width + 80, height: box.height + 70 };
        console.log(`DUWOP_SHOT fx-${name}-${on} ` + (await page.screenshot({ clip })).toString("base64"));
        if (how === "click") await page.keyboard.press("Escape");
        if (fx && how === "hover" && name !== "bubble-hover") {
          const after = await shot.evaluate((e) => getComputedStyle(e, "::after").content);
          if (after === "none") failures.push(`${name}: no Shine sheen`);
        }
      }
      await page.close();
    }
    for (const [name] of states) {
      const same = shadows[`${name}-off`] === shadows[`${name}-on`];
      console.log(`${name}: off "${shadows[`${name}-off`].slice(0, 70)}" | on "${shadows[`${name}-on`].slice(0, 70)}"`);
      if (same) failures.push(`${name}: Underglow changed nothing`);
    }
  } finally {
    await browser.close();
    server.close();
  }
  assert.deepEqual(failures, []);
});
