#!/usr/bin/env node
// Contract test for @duwop/app-shell in a running app (law: ICM app-baseline, "App shell").
//   node shell-check.mjs <url> <adapter.mjs> [--out <dir>]
// Run it from the app's folder: it loads Playwright from there (npm i -D playwright; npx playwright install chromium).
// Checks at 1280 and 390, for each sign-in the adapter names:
//   exactly one page header, and it is the shell's (data-duwop-shell);
//   right end: Anymouse, then Sun / Moon, then the account menu (or the Settings button on an app with no accounts), last;
//   account menu has Settings and ends with Log out; Admin shows only for the roles that may see it;
//   every page the adapter lists is clicked from the shell's own links (top bar, sidebar, tab bar or More) and lands
//   there with the shell still the one header; Log out signs out (when the adapter has signedOut); no uncaught page errors.
// Adapter (an .mjs file, default export):
//   pages:   hrefs as the app renders them, e.g. ["/", "/cards"] or ["#/", "#/items"] (resolved against <url>); required
//   roles:   ["admin", "member"] for an app with accounts; leave out for none. List a role without Admin if the app has one
//   signIn:  async (page, role, url) => {...}  ends signed in as role on the app; default: page.goto(url)
//   admin:   (role) => boolean, who sees Admin; default role === "admin"
//   signedOut: async (page, role) => boolean, true once Log out has signed out (e.g. the login screen shows). The server
//            side (an old session cookie gets 401) belongs in the app's own tests: a screen isn't authorization
//   appDir:  the app's folder; lets a missing shell be named "installed but not rendered"
// Exit 0 = pass. Every failure is printed on its own line, naming the problem.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const [url, adapterPath] = process.argv.slice(2).filter((a, i, all) => !a.startsWith("--") && all[i - 1] !== "--out");
const out = process.argv.includes("--out") ? process.argv[process.argv.indexOf("--out") + 1] : null;
if (!url || !adapterPath || out === undefined || out?.startsWith("--")) {
  console.error("usage: node shell-check.mjs <url> <adapter.mjs> [--out <dir>]");
  process.exit(2);
}
let chromium;
// An app with Playwright tests usually has only @playwright/test (DIBBS Watch, phase 5); it exports chromium too.
const appRequire = createRequire(join(process.cwd(), "x.js"));
for (const name of ["playwright", "@playwright/test"]) {
  try {
    ({ chromium } = appRequire(name));
    break;
  } catch {}
}
if (!chromium) {
  console.error("shell-check: Playwright not found from this folder. Run it from the app (it needs playwright or @playwright/test: npm i -D playwright).");
  process.exit(2);
}
const adapter = (await import(pathToFileURL(resolve(adapterPath)).href)).default;
const roles = adapter.roles?.length ? adapter.roles : [null];
const signIn = adapter.signIn ?? ((page, _role, u) => page.goto(u));
const seesAdmin = adapter.admin ?? ((role) => role === "admin");
// The query stays: a link to ?tab=x must land on ?tab=x. Only a trailing slash is dropped.
const norm = (h) => {
  const u = new URL(h, url);
  return `${u.origin}${u.pathname.replace(/\/$/, "")}${u.search}${u.hash.replace(/\/$/, "")}`;
};
const want = (adapter.pages ?? []).map(norm);
if (!want.length) {
  console.error("shell-check: the adapter lists no pages. List every page the shell should reach (pages: [...]).");
  process.exit(2);
}
if (adapter.roles?.length && adapter.roles.every((r) => seesAdmin(r)))
  console.log("shell-check: note: every role in the adapter sees Admin, so hiding Admin isn't checked. Add a role that may not see it, if the app has one.");
const shellFile = adapter.appDir && ["src/components/app-shell.tsx", "components/app-shell.tsx", "app/src/components/app-shell.tsx"]
  .map((p) => join(adapter.appDir, p)).find(existsSync);

if (out) mkdirSync(out, { recursive: true });
const shot = (page, role, width) => out && page.screenshot({ path: join(out, `${role ?? "none"}-${width}.png`) });
const results = [];
const fail = (where, problem) => results.push({ where, problem });
const browser = await chromium.launch();
for (const role of roles)
  for (const width of [1280, 390]) {
    const where = `${role ?? "no accounts"} @${width}`;
    const ctx = await browser.newContext({ viewport: { width, height: width > 500 ? 800 : 844 }, reducedMotion: "reduce" });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    try {
      await signIn(page, role, url);
      await page.waitForLoadState("networkidle").catch(() => {});
      // A slow app: wait for some header first (the shell's or the app's own); the short settle covers fonts and layout.
      await page.waitForSelector("header, [role=banner]", { state: "visible", timeout: 15000 }).catch(() => {});
      await page.waitForTimeout(700);
      const headers = await page.evaluate(() =>
        [...document.querySelectorAll("header, [role=banner]")]
          .filter((h) => !h.parentElement?.closest("article, aside, main, nav, section, header, [role=banner]"))
          .filter((h) => h.getBoundingClientRect().height > 0)
          .map((h) => ({ shell: h.dataset.duwopShell ?? null, text: h.textContent.trim().replace(/\s+/g, " ").slice(0, 40) })),
      );
      const shells = headers.filter((h) => h.shell);
      if (!headers.length) fail(where, "no page header");
      else if (headers.length > 1)
        fail(where, `${headers.length} page headers, want 1: ${headers.map((h) => (h.shell ? `the shell (${h.shell})` : `"${h.text}"`)).join(", ")}`);
      if (!shells.length) {
        await shot(page, role, width);
        fail(where, shellFile
          ? `${shellFile.slice(adapter.appDir.length + 1)} is installed but not rendered: no header carries data-duwop-shell (A06)`
          : "no DUWOP shell rendered: no header carries data-duwop-shell");
        continue;
      }
      const header = page.locator("header[data-duwop-shell]").first();
      // Right end, in order. Interactive controls only, left to right; anything unknown counts as "another control",
      // so a stray button after the account menu still breaks the ending.
      const order = await header.evaluate((h) => {
        const kind = (el) =>
          el.matches('[aria-label^="Anymouse"]') ? "Anymouse"
          : el.matches('[role=radiogroup][aria-label="Colour mode"]') ? "Sun / Moon"
          : el.matches('[aria-label="Account menu"]') ? "account menu"
          : el.matches('[aria-label="Settings"]') ? "Settings" : "another control";
        return [...h.querySelectorAll('a, button, input, select, textarea, [role=radiogroup], [role=button], [tabindex]:not([tabindex="-1"])')]
          .filter((el) => !el.closest("[role=radiogroup]") || el.matches("[role=radiogroup]"))
          .filter((el) => el.getBoundingClientRect().width > 0)
          .sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left)
          .map(kind);
      });
      const last = role ? "account menu" : "Settings";
      const end = ["Anymouse", "Sun / Moon", last];
      for (const k of end) {
        const n = order.filter((o) => o === k).length;
        if (!n) fail(where, `header has no ${k}`);
        else if (n > 1) fail(where, `header has ${n} of ${k}, want 1`);
      }
      if (end.every((k) => order.includes(k)) && order.slice(-3).join("|") !== end.join("|")) {
        const known = order.filter((o) => o !== "another control");
        const after = order.length - 1 - order.lastIndexOf(known.at(-1));
        fail(where, `header right end is ${known.join(", ")}${after ? `, then ${after === 1 ? "another control" : `${after} other controls`}` : ""}; want ${end.join(", ")}, ending the header (Sun / Moon just left of the ${last})`);
      }
      // Account menu: Settings, Admin only for the roles that may see it (both widths), Log out last.
      const openMenu = async () => {
        await header.locator('[aria-label="Account menu"]').click();
        await page.waitForTimeout(300);
        return (await page.locator("[role=menuitem]").allTextContents()).map((t) => t.trim());
      };
      if (role && order.includes("account menu")) {
        const items = await openMenu();
        if (!items.includes("Settings")) fail(where, `account menu has no Settings (items: ${items.join(", ") || "none"})`);
        if (!items.includes("Log out")) fail(where, `account menu has no Log out (items: ${items.join(", ") || "none"})`);
        else if (items.at(-1) !== "Log out") fail(where, `Log out is not the last account menu item (items: ${items.join(", ")})`);
        if (items.includes("Admin") !== seesAdmin(role))
          fail(where, seesAdmin(role) ? "account menu has no Admin for a role that may see it" : `account menu shows Admin to ${role}`);
        await page.keyboard.press("Escape");
        await page.waitForTimeout(200);
      }
      // Pages: click each one from the shell's own links (header, sidebar, tab bar, More sheet), then check the address
      // and that the shell is still the page's one header there.
      const SHELL_LINKS = "header[data-duwop-shell] a[href], [data-duwop-shell-nav] a[href]";
      const findLink = async (p) => {
        const hrefs = await page.evaluate((sel) => [...document.querySelectorAll(sel)].map((a) => (a.getBoundingClientRect().width > 0 ? a.href : null)), SHELL_LINKS);
        return hrefs.findIndex((h) => h && norm(h) === p);
      };
      const more = page.getByRole("button", { name: "More", exact: true });
      const missing = [];
      for (const p of want) {
        let i = await findLink(p);
        if (i < 0 && (await more.isVisible().catch(() => false))) {
          await more.click();
          await page.waitForTimeout(300);
          i = await findLink(p);
          if (i < 0) {
            await page.keyboard.press("Escape");
            await page.waitForTimeout(200);
          }
        }
        if (i < 0) {
          missing.push(p);
          continue;
        }
        await page.locator(SHELL_LINKS).nth(i).click();
        await page.waitForLoadState("networkidle").catch(() => {});
        await page.waitForTimeout(400);
        const at = norm(page.url());
        const shown = p.replace(new URL(url).origin, "");
        if (at !== p) fail(where, `the shell's link to ${shown} went to ${at.replace(new URL(url).origin, "")}`);
        const n = await page.locator("header[data-duwop-shell]").count();
        if (n !== 1) fail(where, `on ${shown}: ${n} shell headers, want 1`);
      }
      if (missing.length) fail(where, `pages not reachable from the shell: ${missing.map((m) => m.replace(new URL(url).origin, "")).join(", ")}`);
      await shot(page, role, width);
      // Log out really signs out, when the adapter can tell (signedOut).
      if (role && adapter.signedOut && order.includes("account menu")) {
        const items = await openMenu();
        if (items.includes("Log out")) {
          await page.getByRole("menuitem", { name: "Log out" }).click();
          await page.waitForLoadState("networkidle").catch(() => {});
          await page.waitForTimeout(500);
          if (!(await adapter.signedOut(page, role))) fail(where, "Log out didn't sign out (adapter.signedOut says still signed in)");
        }
      }
    } catch (e) {
      fail(where, `check stopped: ${e.message.split("\n")[0]}`);
    } finally {
      for (const e of errors) fail(where, `page error: ${e}`);
      await ctx.close();
    }
  }
await browser.close();

if (out) writeFileSync(join(out, "shell-check.json"), `${JSON.stringify({ url, results }, null, 2)}\n`);
for (const r of results) console.log(`FAIL ${r.where}: ${r.problem}`);
console.log(results.length ? `shell-check: ${results.length} problem(s) at ${url}` : `shell-check: PASS ${url} (${roles.length * 2} runs)`);
process.exit(results.length ? 1 : 0);
