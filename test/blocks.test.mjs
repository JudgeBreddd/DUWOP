// The blocks preview (preview/blocks.tsx, built by test/make-scratch.sh into scratch/app/dist-preview/blocks.html), as
// GitHub Pages serves it. Each block at 1440 and 390 px: drawn, no page errors, no sideways overflow, and the parts that
// make it a block work (sign-in error, settings chips, sidebar fold and phone sheet, chat Markdown, code colours, slash
// list, send and stop). Screenshots go out in the log as "DUWOP_SHOT block-<name>-<width> <base64 png>".
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { test } from "node:test";

const types = { ".js": "text/javascript", ".css": "text/css", ".html": "text/html", ".woff2": "font/woff2", ".svg": "image/svg+xml" };
const dist = path.resolve("scratch/app/dist-preview");
const shot = async (page, name) => console.log(`DUWOP_SHOT ${name} ` + (await page.screenshot({ animations: "disabled" })).toString("base64"));

test("each block draws at 1440 and 390 px and its parts work", async () => {
  assert.ok(fs.existsSync(`${dist}/blocks.html`), "blocks.html was not built");
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (!p.startsWith("/DUWOP/")) return res.writeHead(404).end();
    const file = path.join(dist, p.slice("/DUWOP".length));
    fs.readFile(file, (err, body) => (err ? res.writeHead(404).end() : res.writeHead(200, { "content-type": types[path.extname(file)] ?? "application/octet-stream" }).end(body)));
  });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  const base = `http://127.0.0.1:${server.address().port}/DUWOP/blocks.html`;
  const { chromium } = await import("playwright");
  const browser = await chromium.launch();
  const bad = [];
  try {
    for (const width of [1440, 390]) {
      for (const block of ["login", "settings", "app-sidebar", "chat", "sidebar-nav"]) {
        const page = await browser.newPage({ viewport: { width, height: 900 } });
        const errors = [];
        page.on("pageerror", (e) => errors.push(e.message));
        page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
        await page.goto(`${base}?block=${block}`);
        const sel = block === "sidebar-nav" ? "aside" : `[data-duwop-block="${block}"]`;
        const box = await page.locator(sel).first().boundingBox({ timeout: 15000 }).catch(() => null);
        await page.waitForTimeout(900); // Shiki and fonts
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        const checks = {};
        if (block === "login") {
          await page.fill("#login-email", "someone@example.com");
          await page.fill("#login-password", "not-a-real-password");
          await page.click('button[type="submit"]');
          checks.error = (await page.locator('[role="alert"]').textContent({ timeout: 3000 }).catch(() => "")).includes("refused");
        }
        if (block === "settings") {
          checks.sections = await page.locator('[data-duwop-block="settings"] [data-slot="card"]').count();
          checks.navShown = await page.locator('nav[aria-label="Settings sections"]:visible a').count();
        }
        if (block === "app-sidebar") {
          if (width === 1440) {
            checks.open = await page.locator('[data-slot="sidebar"][data-state="expanded"]').count();
            checks.activeSub = await page.locator('[data-slot="sidebar-menu-sub-button"][data-active]').textContent().catch(() => "");
          } else {
            await page.click('[data-slot="sidebar-trigger"]');
            await page.waitForTimeout(500);
            checks.sheet = await page.locator('[data-mobile="true"] a:has-text("North bed")').count();
            await shot(page, `block-app-sidebar-sheet-${width}`);
            await page.keyboard.press("Escape");
            await page.waitForTimeout(400);
          }
        }
        if (block === "chat") {
          checks.table = await page.locator('[data-md] table').count();
          checks.codeColoured = await page.locator('[data-slot="code-block-content"] span[style*="--shiki"]').count();
          checks.steps = await page.locator('[data-duwop-block="chat"]').getByText("Read 1 file, ran 1 command").count();
          checks.files = await page.locator('[data-duwop-block="chat"] [data-slot="attachment"]').count();
          checks.ask = await page.locator('[data-slot="ask-card"]').count();
          await shot(page, `block-chat-thread-${width}`);
          const box2 = page.locator('[data-duwop-block="chat"] textarea');
          await box2.fill("/");
          checks.slash = await page.locator('[cmdk-item], [data-slot="command-item"]').count();
          await shot(page, `block-chat-slash-${width}`);
          await box2.fill("Thanks, add kale too");
          await box2.press("Enter");
          await page.waitForTimeout(400);
          checks.sent = await page.locator('[data-slot="bubble"]').getByText("Thanks, add kale too").count();
          checks.working = await page.locator('[data-duwop-block="chat"]').getByText("Writing").count();
        }
        if (block !== "chat") await shot(page, `block-${block}-${width}`);
        else await shot(page, `block-chat-${width}`);
        const line = `${block}@${width}: box ${box ? `${Math.round(box.width)}x${Math.round(box.height)}` : "none"}; overflow ${overflow}px; errors ${errors.length}; ${JSON.stringify(checks)}`;
        console.log(line);
        for (const e of errors) console.log(`  error: ${e}`);
        const ok = box && box.width > 200 && box.height > 200 && overflow <= 0 && errors.length === 0 &&
          (block !== "login" || checks.error) &&
          (block !== "settings" || (checks.sections === 4 && checks.navShown === 4)) &&
          (block !== "app-sidebar" || (width === 1440 ? checks.open === 1 && checks.activeSub === "North bed" : checks.sheet === 1)) &&
          (block !== "chat" || (checks.table === 1 && checks.codeColoured > 0 && checks.steps === 1 && checks.files === 1 && checks.ask === 1 && checks.slash === 2 && checks.sent === 1 && checks.working > 0));
        if (!ok) bad.push(line);
        await page.close();
      }
    }
  } finally {
    await browser.close();
    server.close();
  }
  assert.deepEqual(bad, []);
});

// ICM design-suite/duwop/chat-parts-map.md lists P9's hand-rolled chat parts and what replaces each. These are the rows
// it marks "In @duwop/chat": the block must really render with each one.
test("the chat block is built on every part the P9 chat map says it uses", () => {
  const src = fs.readFileSync("_engine/registry/blocks/chat/chat.tsx", "utf8");
  const parts = ["MessageScroller", "MessageScrollerViewport", "MessageScrollerContent", "MessageScrollerItem", "MessageScrollerButton",
    "MessageGroup", "Message", "MessageContent", "MessageHeader", "Bubble", "BubbleContent", "CodeBlock", "CodeBlockHeader",
    "CodeBlockTitle", "CodeBlockContent", "CodeBlockCopyButton", "useHighlightedCode", "AttachmentGroup", "Attachment",
    "AttachmentMedia", "Marker", "AskCard", "TurnStatus", "Command", "CommandList", "CommandItem", "StepGroup", "Composer",
    "ReactMarkdown", "remarkGfm"];
  const imports = src.split("\n").filter((l) => /^import|^\s+\w+,?$|^}/.test(l)).join("\n");
  const missing = parts.filter((p) => !new RegExp(`\\b${p}\\b`).test(imports));
  const unused = parts.filter((p) => !new RegExp(`<${p}[\\s>/]|\\b${p}\\(|\\[${p}\\]`).test(src));
  console.log(`map parts: ${parts.length}; not imported: ${missing.join(" ") || "none"}; imported but never used: ${unused.join(" ") || "none"}`);
  assert.deepEqual(missing, []);
  assert.deepEqual(unused, []);
});
