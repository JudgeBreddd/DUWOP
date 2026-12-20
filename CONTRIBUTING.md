# Contributing to DUWOP

Written for a contributor's coding agent (Claude Code or similar) and the person driving it. Read this
whole file before changing anything here.

## What DUWOP is

**DU**sk**W**ood **O**asis **P**ackaged: a shadcn registry. Each "item" is a set of files an app pulls in
with `npx shadcn add @duwop/<name>`. GitHub serves the built JSON in `public/r/` for free, so there is no
server. The core item is `theme` (Duskwood, the Sun / Moon (light / dark) switch, fonts); every other theme and
effect is an opt-in add-on.

Two people work on it: Kaize (owner, merges PRs) and Tyler. Both use Claude Code with shadcn. Kaize designs
with the Impeccable skill, Tyler with UI/UX Pro Max. Either is fine here: the design tool shapes how a theme
looks, but every package must follow the rules below so it drops into any app.

## Layout

| Path | Holds |
|---|---|
| `registry.json` | The item list and the files each item installs. Edit this to add an item |
| `_engine/registry/` | Grouped by kind: `core/` (every app), `boot/`, `themes/` (add-on themes), `effects/`, `packs/` (theme packs), `parts/` (app parts: picker, Anymouse, bento), `tools/` (new-app picker, design-doc starters). Folder names never change where a file installs |
| `_engine/registry/core/` | The `theme` item every app installs: `duwop.css` (Duskwood light and dark, the shared rules every theme builds on), `theme.ts` (font list, `applyLook`, `loadLook`, `onLookChange`, `rollPalette`; finds installed add-ons in `lib/duwop/themes/` and `lib/duwop/effects/` by itself), `duwop-config.ts` (the one file an app edits) |
| `_engine/registry/themes/<id>/` | One add-on theme each (`<id>.ts` + `<id>.css`), item `theme-<id>`. Installing it is all an app does: no config edit. |
| `_engine/registry/effects/<id>/` | One add-on effect each (`<id>.ts` + `<id>.css`), item `effect-<id>`, found the same way |
| `_engine/registry/parts/appearance/` | `appearance.tsx`: the Settings → Appearance picker |
| `_engine/registry/boot/` | `duwop-boot.js` (blocking head script, paints the saved look before first paint) and `DuwopBoot.astro` |
| `_engine/registry/packs/gods/` | `gods.css` + `gods.ts`: **Glamours of the Gods**, the model for a theme pack |
| `_engine/registry/core/mode-toggle.tsx` | `mode-toggle.tsx`: Sun / Moon (light / dark) switch |
| `_engine/registry/effects/popcorn/` | `popcorn.ts` + `popcorn.tsx`: an add-on effect with its own component (`<PopcornRain />`) |
| `_engine/registry/parts/bento/` | `bento.tsx` (`<Bento />`, a drag-and-resize tile board on gridstack.js) + `layout.mjs` / `guides.mjs` (plain JS layout code, shared with K9, which keeps byte copies: change both together) + `bento.css` (theme tokens only) |
| `_engine/registry/tools/design-docs/` | Starter `PRODUCT.md` / `DESIGN.md` written against DUWOP token names |
| `_engine/registry/tools/new-app/new-app.mjs` | The new-app picker (`npx github:JudgeBreddd/DUWOP`, the `bin` in `package.json`). It lists every `theme-<id>` and `effect-<id>` item in `registry.json`, so a new one shows up there with no edit. Vite apps also get `anymouse` + `app-shell` (+ shadcn `dropdown-menu` when missing); the last step prints the shell config |
| `public/r/` | Build output (`npm run build`). Committed, because GitHub serves it |

## Rules

1. **Modular.** Only what every app needs goes in `theme`. A themed pack, an effect only some apps want,
   or a special component is its own item that installs separately.
2. **No app-specific code in packages.** App choices live in that app's `lib/duwop-config.ts`.
3. **Public repo.** Nothing secret, ever: no keys, tokens, `.env`, private hostnames or personal data.
4. **Two-part theme selectors**, so a theme beats an app's own `:root` / `.dark` tokens whatever order CSS
   loads: `.dark[data-theme="x"]` for dark and `[data-theme="x"]:not(.dark)` for light. Against core's own
   rules a theme wins a tie only by loading later, so apps import their main CSS before `lib/theme`.
5. **Reduced motion.** Every animated effect stops under `prefers-reduced-motion: reduce`. An effect that
   lets the page show through (like `glass`) goes solid under `prefers-reduced-transparency: reduce`.
6. **Contrast.** Titles at least 3:1, button and body text at least 4.5:1 (WCAG AA), in every mode a
   theme ships.
7. **Fonts are measured.** A new font needs an `adjust` value so a sample line is the same width as Inter,
   within 3%. Measure it in a browser; don't guess.
8. **Generic names, own code.** Name looks generically ("8-bit", not a product's name), don't copy another
   project's code, fonts or images unless its licence allows it, and note the licence in the PR.
9. **Animate cheaply.** Move things with `transform` / `opacity`, not `background-position` or filters on
   page-sized layers (that made an early theme stutter).

## Recipe: a new theme pack (like `gods`)

A pack is a folder in `packs/`: `_engine/registry/packs/<pack>/`, beside `gods/` and `command-center/`.

1. Make `_engine/registry/packs/<pack>/<pack>.css` and `<pack>.ts`.
2. In the CSS, one block per theme and mode. Each sets the shadcn tokens plus DUWOP's: `--nh`, `--nc`,
   `--primary`, `--glow2`. Copy the shape of a block in `gods.css`.
3. In the TS, export an array of `Theme` (type from `./theme`): `id`, `name`, `note`, `dark`
   (`true`, `false` or `"both"`), optional `display` font and default `effects`. See `gods.ts`.
4. Add the item to `registry.json` with a `css` entry `"@import \"@/lib/<pack>.css\"": {}` and no
   `registryDependencies` (the app already has `@duwop/theme`; listing it makes shadcn ask to overwrite the
   app's `duwop-config.ts`). Copy the `gods` entry.
5. Apps turn it on in their config: `import { <pack> } from "./<pack>"` then `extraThemes: <pack>`.
6. Say in the item's `description` what it is and how to turn it on.

A **single add-on theme** is a folder `themes/<id>/` with `<id>.ts` (exports `theme`) and `<id>.css`, plus a
`theme-<id>` item installing both to `@lib/duwop/themes/`: copy `themes/outrun/` and its item. A new **effect**
is the same under `effects/<id>/` (exports `effect`, item `effect-<id>`; copy `effects/neon/`). Neither lists
`@duwop/theme` as a dependency: the app already has it, and re-adding it makes shadcn ask to overwrite the app's
`duwop-config.ts`. Core (`core/`) changes only for what every app needs.

## Test before a PR

1. `npm install`, then `npm run build`. It must write `public/r/<item>.json` with no errors.
   Changed `parts/app-shell/app-shell.tsx`? Bump its `SHELL_VERSION` first; the build records the new version's hash.
   On publish, add the version to `released` in `parts/app-shell/installed-hashes.json`; the build then refuses to
   change that version's hash.
2. Serve the build: `python -m http.server 4174` inside `public/`.
3. In a throwaway Vite (or Astro) + shadcn app outside this repo, add to `components.json`:
   `"registries": { "@duwop": "http://localhost:4174/r/{name}.json" }`
   (an `http://` URL; a Windows `C:/...` path fails with "unknown scheme").
4. `npx shadcn add @duwop/theme @duwop/appearance @duwop/boot @duwop/<your-item>` (or run the new-app picker from
   this repo: `node <path-to-this-repo>/_engine/registry/tools/new-app/new-app.mjs --registry http://localhost:4174/r/{name}.json`).
   A `theme-<id>` or `effect-<id>` shows up in the picker by itself; a pack needs `extraThemes` in `lib/duwop-config.ts`.
   Run the app.
5. Check every theme in the pack in light and dark (whichever it ships) at desktop and phone width,
   check contrast (rule 6), and reload to confirm no flash of the wrong theme.
6. Put screenshots in the PR description, not in the repo (`*.png` is not published).

## How to send work

- Branch from `main` (`theme/<pack-name>`, `fix/<thing>`). Never push to `main`.
- One PR per round of work. Commit the rebuilt `public/r/` with the source change.
- The PR says what the item is, how to turn it on, what you tested, and any borrowed references with
  their licences. Kaize reviews and merges.
- `main` is protected: every PR needs Kaize's approval (`.github/CODEOWNERS`), and pushing a new commit
  after approval needs approval again. Each PR is audited against this file before it's approved.
- Don't edit another person's open PR, and don't remove or rename anyone else's pack or theme ids: apps
  have saved looks that use them. Propose that in an issue first.

## Updating an app later

`npx shadcn add @duwop/<item> --overwrite` also overwrites the app's `lib/duwop-config.ts`. Restore that
one file from git afterwards.
