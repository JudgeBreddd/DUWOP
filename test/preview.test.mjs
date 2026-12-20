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
