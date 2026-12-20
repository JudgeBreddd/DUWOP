#!/usr/bin/env bash
# Dev-space install step for the Sisyphus test (recipe DUWOP.toml). Online; runs in the staged copy of the fork.
#  1. a fresh base-nova Vite app (shadcn init) in ./scratch/app
#  2. @duwop/theme and @duwop/theme-sisyphus added to it from this checkout's built registry (public/r), served on loopback
#  3. P9 /next's CSS (test/fixtures/p9, see SOURCE) beside it, and test/page.html as p9.html and sisyphus.html
#  4. one Vite build of both pages, so the two sides go through the same Tailwind
set -euo pipefail
export npm_config_cache=/cache/npm-cache npm_config_audit=false npm_config_fund=false
root=$PWD
npm install
[ ! -e scratch ] || { echo "scratch/ already exists: stage a clean tree"; exit 1; }
# init in a folder with no package.json, or shadcn tries to init this repo itself. base-nova = Base UI + the nova preset
mkdir scratch && (cd scratch && npx shadcn init -t vite -b base -p nova -n app --no-monorepo -y)
python3 -m http.server 8765 --bind 127.0.0.1 -d public >/dev/null 2>&1 &
server=$!; trap 'kill $server' EXIT
sleep 1
cd scratch/app
node -e '
const fs = require("fs"); const c = JSON.parse(fs.readFileSync("components.json", "utf8"));
c.registries = { ...(c.registries || {}), "@duwop": "http://127.0.0.1:8765/r/{name}.json" };
fs.writeFileSync("components.json", JSON.stringify(c, null, 2));
console.log("style:", c.style, "css:", c.tailwind.css);'
npx shadcn add -y @duwop/theme @duwop/theme-sisyphus
css=$(node -p 'require("./components.json").tailwind.css')
echo "== $css"; cat "$css" | head -20
test -f src/lib/duwop/themes/sisyphus.css && test -f src/lib/duwop.css
mkdir -p p9src
cp -r "$root/test/fixtures/p9/src/." p9src/
page=$(cat "$root/test/page.html")
printf '<!doctype html><html class="dark" data-theme="sisyphus"><head><meta charset="utf-8"><link rel="stylesheet" href="/%s"><link rel="stylesheet" href="/src/lib/duwop/themes/sisyphus.css"></head>%s</html>\n' "$css" "$page" > sisyphus.html
printf '<!doctype html><html class="dark"><head><meta charset="utf-8"><link rel="stylesheet" href="/p9src/styles/next.css"></head>%s</html>\n' "$page" > p9.html
cat > vite.test.config.mjs <<'JS'
import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
export default defineConfig({
  plugins: [tailwindcss()],
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  build: { rollupOptions: { input: { p9: "p9.html", sisyphus: "sisyphus.html" } } },
});
JS
npx vite build --config vite.test.config.mjs
ls dist
