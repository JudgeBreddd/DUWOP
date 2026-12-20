# DUWOP

Our shadcn registry: the shared pieces every app, site and service we build starts from.

## Start a new app

In an app that already has shadcn set up (`npx shadcn@latest init`), run:

```sh
npx github:JudgeBreddd/DUWOP
```

It lists the add-on themes and effects, asks which to start with (numbers, names, `all`, or Enter for
none), then runs one `shadcn add` with the core plus what you picked. On a Vite app the core includes the
app shell (`app-shell`, see "App shell"), Anymouse (`anymouse`) and, if the app has none yet, shadcn's
`dropdown-menu` (the shell's account menu); an Astro site gets neither. It also adds the `@duwop` registry to
`components.json`, puts the boot script first in `index.html` (Vite), and takes out the `ThemeProvider` that
shadcn's Vite template ships (it sets light/dark itself and fights the DUWOP switch). Its last step prints the
`<AppShell>` config to fill in.

On a Vite app every theme comes anyway: the core also includes `classic` and Liquid (`theme-liquid`, which brings
`effect-glass`), so the only question left is the extra effects (Popcorn). An Astro site still picks its themes.

Skip the questions: `npx github:JudgeBreddd/DUWOP --themes sisyphus,linen --effects neon`. See the command
without installing anything: add `--dry-run`.

**Add more later, any time:** `npx shadcn add @duwop/theme-<id> @duwop/effect-<id>`. The picker on your
Settings page finds them by itself; no config edit.

## What's in it

- **Core (`@duwop/theme`, every app):** Duskwood (gold on deep ink, or ink on warm paper), light and dark;
  the Sun / Moon (light / dark) switch; AMOLED mode; 10 fonts, each size-adjusted so a line of text is the same
  width in every font.
- **Add-on themes (`@duwop/theme-<id>`):** `sisyphus` (P9's look: full black, starlight blue, Solid Glass's
  material on every component; dark only), `event-horizon-azure` (made for P9; dark only), `midnight`,
  `synthwave`, `linen`, `liquid` (cool blue over soft colour washes, made for `effect-glass`).
- **Add-on effects (`@duwop/effect-<id>`):** `underglow`, `ambient`, `motion` (needs `ambient`), `shine`,
  `horizon` (needs `ambient`), `neon`, `popcorn`, `glass` (Liquid glass). None is on by default. All of them stop moving for anyone
  whose system asks for reduced motion. `underglow` and `shine` reach the components too: filled buttons, cards and
  card-like parts, focused inputs, open menus and dialogs, chat bubbles (ghost and link buttons are left plain).
- **Packs:** `gods` (Glamours of the Gods), `command-center` and `aphrodite`. Install, then turn on in
  `lib/duwop-config.ts` with `extraThemes`.
- **Parts:** `appearance` (Settings picker), `anymouse`, `bento`, `app-shell` (the one header and page nav every
  app with pages runs; see App shell).
- **`classic`:** the kept classic add-on themes (Midnight, Synthwave, Linen) and the six classic effects in one item.
- **Components (`@duwop/<name>`):** P9's Solid Glass components (Base UI, base-nova) and its agent-app parts, one
  item each; on Sisyphus they wear Solid Glass's material. Made by `_engine/registry/tools/import/import-ui.py`;
  every later change is made here, not in an app. **See them all:** https://judgebreddd.github.io/DUWOP/ (the
  gallery in `preview/gallery.tsx`, on Sisyphus, rebuilt on every push to `main`).
- **`typeset` and `base`:** `@duwop/typeset` styles rendered Markdown inside any `[data-md]` element (headings, lists,
  code, quotes, tables; P9 `/next`'s rules). `@duwop/base` is every component plus `typeset` in one install:
  `npx shadcn add @duwop/base`.
- **Blocks (`@duwop/<block>`, into `components/`):** whole screens built from the components, so an app only wires
  data and writes its text. `login` (passkey, email and password, error line), `settings` (sections as cards,
  `SettingsRow` per setting, a side list of sections that becomes chips on phones), `app-sidebar` (shadcn Sidebar:
  groups, sub-pages, fold to icons, a sheet on phones) and `chat` (P9's chat on the AI components: scroller,
  bubbles, Markdown and Shiki code via `ChatMarkdown`, steps, asks, attachments, slash list, send and stop).
  **See them:** https://judgebreddd.github.io/DUWOP/blocks.html (`?block=login|settings|app-sidebar|chat`).

### Install by hand

Add the registry to `components.json` once:

```json
"registries": { "@duwop": "https://raw.githubusercontent.com/JudgeBreddd/DUWOP/main/public/r/{name}.json" }
```

Then:

```sh
npx shadcn add @duwop/theme @duwop/appearance @duwop/boot         # Vite app
npx shadcn add @duwop/theme @duwop/appearance @duwop/boot-astro   # Astro site
```

| Item | Adds |
|---|---|
| `theme` | `lib/duwop.css` (imported into your main CSS for you), `lib/theme.ts`, `lib/duwop-config.ts`, `components/mode-toggle.tsx` (the Sun / Moon (light / dark) switch: put `<ModeToggle />` in your header) |
| `appearance` | `components/appearance.tsx`: drop `<Appearance />` on a Settings page. It opens closed, as one line ("Appearance · Duskwood · Dark · Inter · no effects") with Edit. That line doesn't wrap: if you wrap the picker in your own element inside a grid, give the wrapper `min-w-0`, or on a phone the grid widens to fit the line |
| `boot` | `public/duwop-boot.js`. In `index.html` `<head>`, first thing: `<script src="/duwop-boot.js" data-key="duwop-look"></script>` (use your config's `storageKey`) |
| `boot-astro` | `boot` plus `components/DuwopBoot.astro`: put `<DuwopBoot />` first in your layout's `<head>` |
| `theme-<id>`, `effect-<id>` | `lib/duwop/themes/<id>.ts` + `.css` (or `effects/`). Found by `theme.ts` with `import.meta.glob` (Vite and Astro) |
| `design-docs` | Starter `PRODUCT.md` and `DESIGN.md` for Impeccable |

Updating later: `npx shadcn add @duwop/theme --overwrite`, then restore your `lib/duwop-config.ts` from git
(the update overwrites it too).

### Use

```tsx
import "./styles.css" // your main CSS first, before anything that imports lib/theme
import { applyLook, loadLook } from "@/lib/theme"

applyLook(loadLook()) // on startup: the saved look, or the default from duwop-config.ts
```

Import your main CSS (the one that imports `lib/duwop.css`) before any module that imports `lib/theme`.
`theme.ts` loads the add-on themes' and effects' CSS, and add-on rules beat core rules of the same weight only
by coming later. If core comes last, ASCII and 8-bit lose their square corners and themed card borders.

Put `<div className="fx-ambient"><div className="fx-horizon" /></div>` near the top of the page for Ambient,
Drifting and Horizon. Add `fx-lift` to cards that should glow (Underglow) or shine (Shine), `fx-neon` to
headings for Neon, and `fx-title` to page titles for each theme's title look.

**Liquid glass** (`effect-glass`) needs no markup: with it on, the header, tabs, buttons, menus and dialogs
turn to glass on any theme, and cards get plain frost. Add `fx-glass` to anything else that floats over
content, such as a bottom nav bar. Desktop Chromium bends the backdrop at the edges; Safari, Firefox and
phones get frost; a device set to reduce transparency gets solid panels. Text on glass keeps 4.5:1, except
accent-coloured small text in light mode: mark an active nav item with a lighter pill and an accent icon,
not an accent label. `theme-liquid` is the companion look: it retunes the glass to be clearer.

Pick the default look and the allowed themes in `lib/duwop-config.ts`. To save the look somewhere other
than the browser, subscribe with `onLookChange(look => ...)`.

**Try-it link:** open any page with `?duwop=theme:outrun,+neon,-glow,mode:light` to see a look without saving it
(the DUWOP Chop Shop makes these). Ids the app doesn't have are skipped. While the link is open nothing is saved:
not to the browser, not through `onLookChange`, not through the pickers' `onChange`. Clicks in the pickers still
show; the app's own `applyLook` calls can't undo the link. Reload without it for the saved look.

## Sun / Moon switch

Every app carries it at the right of the header's top row, on every page. It comes with `@duwop/theme`, so there is nothing else to install (an app that installed the theme before it did: `npx shadcn add @duwop/mode`).

```tsx
import { Anymouse } from "@/components/anymouse"
import { ModeToggle } from "@/components/mode-toggle"

<header>
  …
  <Anymouse inHeader />
  <ModeToggle />   {/* Sun, Moon */}
</header>
```

Two sides, Sun (light) and Moon (dark); no System button. On a theme with both looks (Duskwood) it changes only the
mode. On a theme with one look (Ember is dark only, Linen light only) it jumps to the person's theme for the other
side: the one they last left there (kept on the look as `lightTheme` / `darkTheme`), else Daylight for Sun and the
config's default theme for Moon, else the first allowed theme that can show that side. Font and effects follow the
theme, as a pick in the Appearance picker does. A side no allowed theme can show is disabled and says why. A config
`defaultLook` may still use `mode: "system"` (follows the device until the first click). Saving the look to your server?
Save the whole look (it carries `lightTheme` / `darkTheme`). Pass the same function to `<ModeToggle onChange={save} />` as to
`<Appearance onChange={save} />`, or subscribe once with `onLookChange`. The Appearance picker has no mode row: the header switch is the one place. `baseline-check.py`
passes an app only when `<ModeToggle` is in its source.

## Anymouse

`npx shadcn add @duwop/anymouse` installs an anonymous idea / bug / gripe box. Every app puts it in its
header, so it is on every page, just left of the light/dark switch:

```tsx
import { Anymouse } from "@/components/anymouse"

<header>
  …
  <Anymouse inHeader />   {/* mouse icon + "Anymouse"; the word hides on phones */}
  <ModeToggle />
  <AccountMenu />
</header>
```

A plain `<Anymouse />` (outlined button) can sit on a Settings page as well. The server answers
`POST /api/anymouse` with `sendAnymouse()` from `lib/anymouse-server.ts`.

## Bento board

`npx shadcn add @duwop/bento` installs a tile board people can arrange: `components/bento.tsx` plus the layout
code in `lib/duwop/bento/` (plain JS, so a page without React can use it too).

```tsx
import { Bento } from "@/components/bento"

<Bento
  board="home"   // one saved layout per board
  tiles={[
    { id: "sales", title: "Sales this week", w: 6, h: 4, children: <SalesChart /> },
    { id: "alerts", title: "Needs you", w: 3, h: 2, rank: 0, children: <Alerts /> },
  ]}
/>
```

Sizes are columns (of 12) by squares: a row is as tall as a column is wide, so `w: 3, h: 3` is square. Tiles are
packed biggest first, and a lower `rank` goes first (put what needs the user at 0). "Edit layout" lets people
drag a tile by any part of it, resize it from any edge or corner, or move it with the arrow keys (Shift and arrows
resize); dotted guides show where edges line up. The layout is kept in the browser (`bento.layouts.v2.<board>`);
"Reset layout" asks, then puts every tile back. Phones get one column, which isn't saved or arranged. Changing
`board` starts that board's own layout. Needs React 19 (the shadcn templates' default). In Astro, render it with
`client:only="react"`.

Built on [gridstack.js](https://gridstackjs.com) (MIT). K9 uses the same layout code. Icons elsewhere in DUWOP
and in K9 are [Lucide](https://lucide.dev) (ISC).

## App shell

`npx shadcn add @duwop/app-shell` installs `components/app-shell.tsx`: the one header, page nav, account menu and
phone tab bar every DUWOP app with pages runs, so every app looks and behaves the same. Don't edit the copy in an
app; set it through its props and reinstall to update (a check reports an edited copy).

**Before installing:** the shell uses the app's shadcn `dropdown-menu`, DUWOP's `anymouse` and core's Sun / Moon
switch. An app without a menu yet runs `npx shadcn add dropdown-menu` (and `npx shadcn add @duwop/anymouse`) first.
The item doesn't list them as dependencies on purpose: when it did, shadcn stopped to ask about overwriting the app's
own copies, and with `-y` it skipped the shell itself.

```tsx
import { AppShell, activeFor } from "@/components/app-shell"
import { LayoutDashboard, Package, Receipt } from "lucide-react"

const RouterLink = ({ href, ...p }) => <Link to={href} {...p} />  // once, outside render; leave out for hash routes

<AppShell
  brand={{ name: "Flipside", mark: <Logo />, label: "Flipside" }}
  nav={[
    { label: "Dashboard", icon: LayoutDashboard, href: "/" },
    { label: "Items", icon: Package, href: "/items" },
    { label: "Sales", icon: Receipt, href: "/sales", match: ["/orders"] },
  ]}
  isActive={activeFor(location.pathname)}   // hash routes: activeFor(location.hash || "#/")
  linkAs={RouterLink}
  navigate={navigate}                          // the router's; default is a full page load
  user={{ name: me.name, detail: me.email }}   // leave out on apps with no accounts (Settings shows as a gear)
  canAdmin={me.isAdmin}                        // adds Admin (/admin) to the account menu
  onSignOut={logOut}                           // return a promise and a failed log-out is shown
  onLookChange={(look) => saveLook(look)}      // Sun / Moon; return a promise and a failed save is shown
  tools={<Search />}                           // your own header tools; on phones they move into More
>
  <Routes>…</Routes>
</AppShell>
```

- **Order, every app:** brand, pages, your tools, Anymouse, Sun / Moon, account menu (Settings, Admin when allowed,
  Log out last). `settingsHref` and `adminHref` change the two paths.
- **Pages:** `variant="top"` (default) puts them in the top bar. Use `variant="sidebar"` when they don't fit at 1280
  or have sub-pages (`children`). In the top bar, when the names don't fit, the pages show as icons (each name shows
  on hover and keyboard focus); when even the icons don't fit, the phone tab bar takes over, so no page is ever
  out of sight. Names hide only when they really don't fit; if that happens at 1280 wide, the browser console says to
  use the sidebar. Buttons and menu items grow to 44px whenever the tab bar shows (phones and squeezed tablets).
- **Width budget for `tools`:** they never shrink, so every pixel they take comes out of the page names. Keep them
  to about 240px at 1280 (one search box, or two or three icon buttons); anything bigger belongs on the page.
- **Phones:** the first 4 pages are tabs at the bottom; More holds the rest, sub-pages and `tools`. The tab bar
  hides while someone is typing in a field.
- **Saving the look:** `onLookChange` gets the look's own fields only (`theme`, `effects`, `amoled`, `font`, and
  `palette`, `mode`, `lightTheme`, `darkTheme` when set). Save all of them, or a refetch can undo the switch.
- **Errors:** if part of the header throws, a plain header with the first page and Log out shows instead; to retry
  after a route change, give `<AppShell>` a `key`.
- shadcn strips a file's leading comment on install, so this section is the shell's manual.
- **Updating a copy:** never edit `components/app-shell.tsx` in an app; change the props instead. To take a new
  version, run `npx shadcn add @duwop/app-shell --overwrite` (it touches only that file), then
  `python3 ICM/_system/scripts/baseline-check.py <app>`: the `shell` row reads `ok` for the current version,
  `outdated` for an older one (reinstall when convenient) and `modified` when the file matches no version (reinstall
  now; on an app marked moved it holds the gate). Need a change? Make it here, bump `SHELL_VERSION`, build. The
  hash leaves out import paths (shadcn rewrites them to each app's aliases), so a copy that swaps one module path
  for another still reads `ok`; a changed import list or any other line reads `modified`.
- **Contract test:** `node shell-check.mjs <url> <adapter.mjs>` (in `_engine/registry/tools/shell-check/`, run from
  the app's folder with Playwright installed) checks the running app at 1280 and 390, for each sign-in: one page header
  and it is the shell's (`data-duwop-shell`), Anymouse then Sun / Moon then the account menu at the right end, Log out
  last with Settings in the menu, Admin only for the roles that may see it (at both widths), every listed page clicked
  from the shell's own links and landing there with the shell still the one header, Log out signing out (when the
  adapter has `signedOut`), no page errors. Extra controls after the account menu, and a second Sun / Moon, fail.
  The adapter is a small `.mjs` with `pages` (required), `roles`, `signIn(page, role, url)`, `signedOut(page, role)` and
  `appDir`; the comment at the top of `shell-check.mjs` shows its shape. It checks what the screen shows: that a
  member really gets 403 from `/admin` and a logged-out session 401 belongs in the app's own tests. Each failure is one
  line naming the problem; exit 1.
- **Tools keep no state of their own:** a tool moves between the header and the More sheet when the layout crosses
  the phone width (rotating a tablet does it), and React remounts it there. Keep a search box's text and the like in
  the app's state (`value` + `onChange`), not inside the tool.
- **Popovers and selects work inside the More sheet:** the sheet is a non-modal `<dialog>` (`show()`, not
  `showModal()`), so a tool's popup that portals to `<body>` opens above it and takes clicks. The rest of the shell is
  `inert` while the sheet is up, Tab wraps inside the sheet, Escape closes a tool's popup first and the sheet second, and
  focus goes back to More. A tap on the dimmed backdrop while a popup is open closes both (accepted).

## Build

```sh
npm run build   # writes public/r/*.json, then records app-shell's installed-form hash per SHELL_VERSION
```

Changed `app-shell.tsx`? Bump `SHELL_VERSION` in it before publishing: the build adds the new version to
`_engine/registry/parts/app-shell/installed-hashes.json` and keeps the old ones, so apps on an older copy read
`outdated`, not `modified`. When a version is published, add it to `released` in that file: from then on the build
stops if `app-shell.tsx` changes without a new `SHELL_VERSION`, so a published version's hash can't be overwritten.
(Without npm: `npx -y shadcn@4 build && node _engine/registry/tools/shell-check/record-hashes.mjs`.)

## Pin check (did an app edit a component?)

Components are meant to be changed here, never in the app. After installing, record what came in, and check it in CI:

```sh
node <duwop>/_engine/registry/tools/pin/pin.mjs record <appDir>   # writes <appDir>/duwop-source.json
node <duwop>/_engine/registry/tools/pin/pin.mjs check <appDir>    # exit 1, "duwop-pin-mismatch: <file>", per edit
```

`duwop-source.json` holds this repo's commit and the sha256 of every installed file. After an update from here
(`shadcn add` again), or an edit you mean to keep, run `record` again.

## Sources

- P9 (`components/ui`, Solid Glass as P9 ships it, `/next`'s tokens): the commit per group is in
  `_engine/registry/ui/SOURCE`; Sisyphus's tokens came from P9 `1a98ad9f` (`test/fixtures/p9/SOURCE`).
- [Solid Glass](https://github.com/deeplethe/solid-glass) (MIT, DeepLethe), commit `6e8903e`: see `LICENSE`.
- shadcn/ui's base-nova components (MIT).

MIT licence.
