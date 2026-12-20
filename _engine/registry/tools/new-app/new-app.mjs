#!/usr/bin/env node
// DUWOP new-app picker: `npx github:JudgeBreddd/DUWOP` inside an app that already has shadcn set up.
// Asks which add-on themes and effects to start with, then runs one `shadcn add` with core plus those.
// Core = theme (Duskwood, the Sun / Moon (light / dark) switch), appearance (the picker), boot (no-flash script),
// and on Vite apps the app shell (app-shell: the one header every DUWOP app runs) with Anymouse (anymouse) and,
// if the app has none yet, shadcn's dropdown-menu (the shell's account menu). The last step prints the shell to fill in.
// Skip the questions:  --themes outrun,linen --effects neon   (or "none" / "all")
// Other flags:         --registry <url with {name}>   --dry-run (print the command, change nothing)
//                      --skip-install (every step but the shadcn add; for tests)
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs"
import { createInterface } from "node:readline"
import { spawnSync } from "node:child_process"

const DEFAULT_REGISTRY = "https://raw.githubusercontent.com/JudgeBreddd/DUWOP/main/public/r/{name}.json"
const args = process.argv.slice(2)
const fail = (msg) => {
  console.error(msg)
  process.exit(1)
}
const flag = (name) => {
  const i = args.indexOf(`--${name}`)
  if (i === -1) return undefined
  const value = args[i + 1]
  if (value === undefined || value.startsWith("--")) fail(`--${name} needs a value, e.g. --${name} ${name === "registry" ? "<url with {name}>" : "outrun,linen (or none, or all)"}`)
  return value
}
const dryRun = args.includes("--dry-run")
const skipInstall = args.includes("--skip-install")

if (!existsSync("components.json")) fail("No components.json here. Run this in your app's folder, after `npx shadcn@latest init`.")

// The list comes from this repo's own registry.json, so a new theme or effect shows up here with no edit.
const registry = JSON.parse(readFileSync(new URL("../../../../registry.json", import.meta.url), "utf8"))
const pick = (prefix) =>
  registry.items
    .filter((i) => i.name.startsWith(prefix))
    .map((i) => ({ id: i.name, label: i.title.replace(/^DUWOP (theme|effect): /, ""), about: i.description.split(". ")[0] }))
const astro = ["mjs", "ts", "js", "mts"].some((ext) => existsSync(`astro.config.${ext}`))
// Law (ICM app-baseline): every app installs `classic` and Liquid (`theme-liquid`, which brings `effect-glass`), so
// their themes and effects are never asked about; the questions list only the extras. Astro sites carry no picker of
// their own, so they still choose.
const always = astro ? [] : ["classic", "theme-liquid"]
const inClassic = new Set(
  always.flatMap((n) => [n, ...(registry.items.find((i) => i.name === n)?.registryDependencies ?? [])]).map((d) => d.replace("@duwop/", "")),
)
const themes = pick("theme-")
const effects = pick("effect-")

// Only open stdin when a question is actually asked, and close it before shadcn runs (they would share it).
let rl, lines
async function ask(kind, all, preset) {
  const list = all.filter((x) => !inClassic.has(x.id))
  if (preset === undefined && !list.length) return []
  if (preset === undefined) {
    rl ??= createInterface({ input: process.stdin })
    lines ??= rl[Symbol.asyncIterator]()
    console.log(`\n${kind}:`)
    list.forEach((x, n) => console.log(`  ${String(n + 1).padStart(2)}. ${x.label.padEnd(14)} ${x.about}`))
    process.stdout.write(`${kind} to start with (numbers like 1,3; "all"; Enter for none): `)
    preset = (await lines.next()).value ?? ""
    if (!process.stdin.isTTY) console.log(preset)
  }
  const want = preset.trim().toLowerCase()
  if (want === "" || want === "none") return []
  if (want === "all") return list // classic's come anyway
  const chosen = []
  for (const word of want.split(/[\s,]+/).filter(Boolean)) {
    const named = (t) => [t.id, t.id.replace(/^\w+-/, ""), t.label.toLowerCase()].includes(word)
    if (all.some((t) => inClassic.has(t.id) && named(t))) continue // comes anyway
    const x = list[Number(word) - 1] ?? list.find(named)
    if (!x) fail(`Not on the ${kind.toLowerCase()} list: ${word}`)
    if (!chosen.includes(x)) chosen.push(x)
  }
  return chosen
}

console.log("DUWOP: every app gets Duskwood (light and dark), the Sun / Moon (light / dark) switch, the Appearance picker,")
console.log("the app shell (one header, page nav, account menu) and the Anymouse box.")
if (!astro) console.log(`Every app also gets classic and Liquid: ${[...inClassic].filter((d) => d !== "classic").map((d) => d.replace(/^\w+-/, "")).join(", ")}. Below are the extras.`)
const chosenThemes = await ask("Themes", themes, flag("themes"))
const chosenEffects = await ask("Effects", effects, flag("effects"))
rl?.close()

const config = JSON.parse(readFileSync("components.json", "utf8"))
// The shell needs the app's shadcn dropdown-menu. It isn't a registryDependency of app-shell (shadcn then stops to ask
// about overwriting an app's own copy), so add it here only when the app has none. Astro sites take no shell.
// Look anywhere but node_modules and dot-folders, since an app's ui alias can point anywhere (shadcn add --yes would overwrite it).
const findFile = (dir, name) =>
  readdirSync(dir, { withFileTypes: true }).some((e) =>
    e.isDirectory() ? e.name !== "node_modules" && !e.name.startsWith(".") && findFile(`${dir}/${e.name}`, name) : name.test(e.name),
  )
const hasMenu = findFile(".", /^dropdown-menu\.(tsx|jsx)$/)
const shell = astro ? [] : ["anymouse", "app-shell", ...always]
// Drifting glow and Horizon pull in Ambient glow themselves (registryDependencies), so shadcn adds it.
const items = ["theme", "appearance", astro ? "boot-astro" : "boot", ...shell, ...chosenThemes.map((x) => x.id), ...chosenEffects.map((x) => x.id)]
const url = flag("registry") || config.registries?.["@duwop"] || DEFAULT_REGISTRY
if (!url.includes("{name}")) fail(`The registry URL needs {name} in it, e.g. ${DEFAULT_REGISTRY}`)

const cmd = ["--yes", "shadcn@4", "add", "--yes", ...items.map((i) => `@duwop/${i}`), ...(astro || hasMenu ? [] : ["dropdown-menu"])]
console.log(`\nnpx ${cmd.join(" ")}`)
if (dryRun) process.exit(0)

if (config.registries?.["@duwop"] !== url) {
  config.registries = { ...config.registries, "@duwop": url }
  writeFileSync("components.json", `${JSON.stringify(config, null, 2)}\n`)
  console.log(`components.json: @duwop registry set to ${url}`)
}
if (!skipInstall) {
  const run = spawnSync("npx", cmd, { stdio: "inherit", shell: process.platform === "win32" })
  if (run.status !== 0) process.exit(run.status ?? 1)
}

// Vite: the boot script goes first in <head> so the page paints in the saved look (no flash).
const steps = []
const BOOT = '<script src="/duwop-boot.js" data-key="duwop-look"></script>'
if (astro) steps.push("Put <DuwopBoot /> first in your layout's <head>.")
else if (existsSync("index.html") && !readFileSync("index.html", "utf8").includes("duwop-boot.js")) {
  const html = readFileSync("index.html", "utf8")
  const eol = html.includes("\r\n") ? "\r\n" : "\n"
  if (/<head>/.test(html)) {
    writeFileSync("index.html", html.replace(/<head>/, `<head>${eol}    ${BOOT}`))
    console.log("index.html: boot script added first in <head>.")
  } else steps.push(`In index.html <head>, first thing: ${BOOT}`)
}
// shadcn's Vite template wraps the app in its own ThemeProvider (from components/theme-provider), which sets
// light/dark itself and fights the DUWOP switch. Unwrap only that one, in the template's exact shape.
const main = ["src/main.tsx", "src/main.jsx"].find((f) => existsSync(f))
if (main && /ThemeProvider/.test(readFileSync(main, "utf8"))) {
  const src = readFileSync(main, "utf8")
  const out = src
    .replace(/^import \{ ThemeProvider \} from ["'][^"']*\/theme-provider(\.tsx|\.jsx)?["'];?\r?\n/m, "")
    .replace(/<ThemeProvider>\s*(<App \/>)\s*<\/ThemeProvider>/, "$1")
  if (!/ThemeProvider/.test(out)) {
    writeFileSync(main, out)
    console.log(`${main}: removed the template's ThemeProvider (the DUWOP switch does light/dark now). components/theme-provider.tsx is unused; delete it when you like.`)
  } else steps.push(`If ${main}'s <ThemeProvider> is shadcn's template one (components/theme-provider), remove it: it sets light/dark itself and fights the DUWOP switch.`)
}
if (astro) steps.push("Put <ModeToggle /> at the right end of your header, and <Appearance /> on a Settings page.")
else {
  steps.push('If you change storageKey in lib/duwop-config.ts, change data-key="duwop-look" in index.html to match.')
  steps.push("Put <Appearance /> on your Settings page (the shell links to /settings).")
  steps.push("Anymouse posts through your server: call sendAnymouse() (lib/anymouse-server.ts) from a POST route; it reads ANYMOUSE_DISCORD_WEBHOOK and ANYMOUSE_THREAD_ID.")
  steps.push("Last: wrap your app in the shell. Fill in the config below (the manual is DUWOP's README, \"App shell\").")
}

console.log(`
Done. Next:
${steps.map((s, n) => `  ${n + 1}. ${s}`).join("\n")}
Add more later, any time: npx shadcn@latest add @duwop/theme-<id> @duwop/effect-<id> (the picker finds them).`)
if (!astro)
  console.log(`
Shell config to fill in (src/App.tsx). Never edit components/app-shell.tsx itself; reinstall it to update.

import { AppShell, activeFor } from "@/components/app-shell"
import { Home } from "lucide-react"

<AppShell
  brand={{ name: "<App name>", mark: <AppLogo />, label: "<App name> home" }}
  nav={[{ label: "Home", icon: Home, href: "/" }]}   // every page; sub-pages go in children
  isActive={activeFor(location.pathname)}             // hash routes: activeFor(location.hash || "#/")
  linkAs={RouterLink}                                 // your router's link, as (href, ...props); leave out for plain <a>
  navigate={navigate}                                 // your router's navigate; leave out for full page loads
  user={{ name: me.name, detail: me.email }}          // no accounts? leave out user, canAdmin and onSignOut
  canAdmin={me.isAdmin}                               // adds Admin (/admin) to the account menu
  onSignOut={logOut}                                  // Log out, always the last menu item
  onLookChange={(look) => saveLook(look)}             // only if the app keeps the look on its server
  tools={undefined}                                   // your own header tools (search etc.)
>
  {/* your routes / pages */}
</AppShell>`)
process.exit(0)
