#!/usr/bin/env python3
"""Bring components into the registry: P9's components/ui (Solid Glass) and shadcn's base-nova stock and AI parts.

    python3 _engine/registry/tools/import/import-ui.py <group> [--p9 ~/repos/p9] [--ref origin/main]

Groups (one PR each): primitives, agent, stock, ai. Each file lands in _engine/registry/ui/ as its own item
(@duwop/<name>), with registryDependencies and npm dependencies read from its imports, and is added to (or
replaced in) registry.json. `primitives` also writes Sisyphus's Solid Glass material (themes/sisyphus/solid-glass.css)
from P9's solid-glass.css. The P9 commit each file came from is written to _engine/registry/ui/SOURCE.

Every later change to a component is made in the registry, not here: rerun this only to carry a newer P9 or
shadcn version over (then diff before committing). Not a registry item.
"""

import json
import re
import subprocess
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
UI = ROOT / "_engine/registry/ui"
REG = ROOT / "registry.json"
SHADCN = "https://ui.shadcn.com/r/styles/base-nova/{}.json"

GROUPS = {
    "primitives": "button checkbox collapsible command context-menu dialog dropdown-menu input input-group kbd popover "
    "resizable textarea toast toggle toggle-group tooltip".split(),
    "agent": "ask-card composer context-ring diff-view focus-switcher goal-bar macro-card model-menu panel "
    "project-switcher server-picker sidebar-nav status-glyph tag tool-steps turn-status usage-pace use-now "
    "workspace-panel".split(),
    "stock": "badge card chart item label select separator sheet sidebar skeleton switch table tabs use-mobile".split(),
    "ai": "attachment bubble code-block marker message message-scroller questionnaire trace".split(),
}
P9_GROUPS = ("primitives", "agent")
NOTE = {
    "primitives": "P9's Solid Glass {t}: Base UI, base-nova.",
    "agent": "P9's {t}, an agent-app part (Solid Glass).",
    "stock": "shadcn base-nova {t}. Takes Sisyphus's Solid Glass material through the colour it already uses.",
    "ai": "shadcn base-nova {t}, one of the 8 AI components. Takes Sisyphus's Solid Glass material.",
}


def title(name):
    return " ".join(w.capitalize() for w in name.split("-"))


def npm_name(spec):
    parts = spec.split("/")
    return "/".join(parts[:2]) if spec.startswith("@") else parts[0]


def normalise(src):
    """Imports in the form every item uses: cn from @/lib/utils, parts from @/components/ui."""
    src = src.replace('from "cn"', 'from "@/lib/utils"')
    src = re.sub(r'@/registry/base-nova/ui/', "@/components/ui/", src)
    src = re.sub(r'@/registry/base-nova/lib/', "@/lib/", src)
    src = re.sub(r'@/registry/base-nova/hooks/', "@/hooks/", src)
    # shadcn's site writes icons as <IconPlaceholder lucide="X" tabler=… />; the CLI turns them into the app's icon
    # library. DUWOP apps use lucide, so the lucide name is written in here.
    icons = []

    def icon(m):
        tag = m.group(0)
        name = re.search(r'lucide="(\w+)"', tag).group(1)
        icons.append(name)
        tag = re.sub(r'\s+(lucide|tabler|hugeicons|phosphor|remixicon)="[^"]*"', "", tag)
        return tag.replace("<IconPlaceholder", f"<{name}", 1)

    src = re.sub(r"<IconPlaceholder\b[^>]*?/>", icon, src, flags=re.S)
    src = re.sub(r'import \{ IconPlaceholder \} from "[^"]+"\n', "", src)
    if icons:
        names = ", ".join(sorted(set(icons)))
        # after the first one-line import, never inside a multi-line `import {` block
        src = re.sub(r'^(import [^\n]* from "[^"]+"\n)', rf'\1import {{ {names} }} from "lucide-react"\n', src, count=1, flags=re.M)
    return src


def deps(src, own):
    reg, npm = set(), set()
    for spec in re.findall(r'from "([^"]+)"', src):
        if spec.startswith("@/components/ui/"):
            reg.add(spec.rsplit("/", 1)[1])
        elif spec.startswith("@/hooks/"):
            reg.add(spec.rsplit("/", 1)[1])
        elif spec.startswith(("@/", ".", "react")) and not spec.startswith("react-"):
            continue
        else:
            npm.add(npm_name(spec))
    reg.discard(own)
    return sorted(reg), sorted(npm)


def item(name, group, src, path, kind="registry:ui"):
    reg, npm = deps(src, name)
    it = {
        "name": name,
        "type": kind,
        "title": title(name),
        "description": NOTE[group].format(t=title(name)),
        "files": [{"path": path, "type": kind}],
    }
    if reg:
        it["registryDependencies"] = [f"@duwop/{r}" for r in reg]
    if npm:
        it["dependencies"] = npm
    return it


# ---- Solid Glass material, scoped to Sisyphus ------------------------------------------------------------------

SCOPE = ':where([data-theme="sisyphus"])'
TOKENS = '.dark.dark.dark.dark[data-theme="sisyphus"]'  # beats sisyphus.css's .dark.dark.dark[data-theme] tokens


def top_level_split(sel):
    """Split a selector list at the commas outside any brackets (:is(a, b) stays whole)."""
    parts, depth, cur = [], 0, ""
    for ch in sel:
        depth += ch in "([" and 1 or ch in ")]" and -1 or 0
        if ch == "," and depth == 0:
            parts.append(cur)
            cur = ""
        else:
            cur += ch
    return parts + [cur]


def scope_rules(css):
    """Prefix every style rule's selectors with SCOPE (no specificity added). At-rule blocks (@media, @layer) are
    entered; @keyframes bodies are left alone."""
    out, i, depth_stack = [], 0, []
    while i < len(css):
        if css.startswith("/*", i):
            j = css.index("*/", i) + 2
            out.append(css[i:j])
            i = j
            continue
        if css[i] == "}":
            depth_stack.pop()
            out.append("}")
            i += 1
            continue
        # read a prelude up to { or ; or }
        m = re.compile(r"[^{};]*?(?=/\*|[{};])", re.S).match(css, i)
        if not m or not m.group(0).strip() or css.startswith("/*", m.end()):
            if m and m.group(0) and css.startswith("/*", m.end()):
                out.append(m.group(0))
                i = m.end()
                continue
            out.append(css[i])
            i += 1
            continue
        pre, end = m.group(0), m.end()
        if css[end] != "{":
            out.append(css[i : end + 1])
            i = end + 1
            continue
        inside = depth_stack[-1] if depth_stack else "top"
        lead = pre[: len(pre) - len(pre.lstrip())]
        sel = pre.strip()
        if sel.startswith("@"):
            depth_stack.append("keyframes" if sel.startswith("@keyframes") else "group")
            out.append(pre + "{")
        elif inside in ("top", "group"):
            parts = [p.strip() for p in top_level_split(sel)]
            fixed = []
            for p in parts:
                if p in (":root", ".dark"):
                    fixed.append(TOKENS)
                else:
                    fixed.append(f"{SCOPE} {p}")
            depth_stack.append("rule")
            out.append(lead + ",\n".join(fixed) + " {")
        else:
            depth_stack.append("rule")
            out.append(pre + "{")
        i = end + 1
    return "".join(out)


def material(sg, ref):
    lines = sg.split("\n")
    start = next(n for n, l in enumerate(lines) if l.startswith("/* ---- The material"))
    motion = next(n for n, l in enumerate(lines) if l.startswith("/* ---- Motion"))
    body = "\n".join(lines[start:motion])
    # Sisyphus is dark only: the light panes for reduced transparency are dropped
    body = re.sub(r"\n  :root \{\n    --panel: [^}]*\}\n", "\n", body)
    head = f"""/* Solid Glass's material on Sisyphus (@duwop/theme-sisyphus): the rim, hairline and shadow every glass surface
   wears, keyed on the colour utilities shadcn's components already use (.bg-card, .bg-popover, data-slot …).
   From Solid Glass (MIT, DeepLethe, 6e8903e) as P9 ships it ({ref}), made by
   _engine/registry/tools/import/import-ui.py: every rule is scoped to :where([data-theme="sisyphus"]) (no specificity
   added), since the material reads tokens only Sisyphus sets. Outside any layer on purpose, as in Solid Glass. */

@layer base {{
  {SCOPE} body {{
    background-image:
      radial-gradient(62rem 42rem at 12% -6rem, var(--light-1), transparent 62%),
      radial-gradient(52rem 38rem at 92% 4rem, var(--light-2), transparent 60%),
      radial-gradient(64rem 46rem at 55% 110%, var(--light-3), transparent 62%);
    background-repeat: no-repeat;
    background-attachment: fixed;
  }}
}}

"""
    tail = "\n".join(lines[motion:])
    return head + scope_rules(body) + "\n" + tail


# ---- main -----------------------------------------------------------------------------------------------------


def main():
    args = sys.argv[1:]
    if not args or args[0] not in [*GROUPS, "base"]:
        sys.exit(f"usage: import-ui.py <{'|'.join(GROUPS)}|base> [--p9 DIR] [--ref REF]")
    group = args[0]
    only = None  # --only a,b: import just these from the group, leaving its other (since restyled) files alone
    if group == "base":
        return base()
    opt = dict(zip(args[1::2], args[2::2])) if len(args) > 1 else {}
    if "--only" in opt:
        only = opt["--only"].split(",")
        GROUPS[group] = [n for n in GROUPS[group] if n in only]
    p9 = Path(opt.get("--p9", Path.home() / "repos/p9")).expanduser()
    ref = opt.get("--ref", "origin/main")
    UI.mkdir(parents=True, exist_ok=True)
    reg = json.loads(REG.read_text())
    new = []

    if group in P9_GROUPS:
        sha = subprocess.check_output(["git", "-C", str(p9), "rev-parse", ref], text=True).strip()
        show = lambda p: subprocess.check_output(["git", "-C", str(p9), "show", f"{sha}:{p}"], text=True)
        for name in GROUPS[group]:
            ext = "ts" if name.startswith("use-") else "tsx"
            src = normalise(show(f"apps/web/src/components/ui/{name}.{ext}"))
            path = f"_engine/registry/ui/{name}.{ext}"
            (ROOT / path).write_text(src)
            new.append(item(name, group, src, path))
        source = UI / "SOURCE"
        rows = [r for r in (source.read_text().splitlines() if source.exists() else []) if not r.startswith(group + " ")]
        rows.append(f"{group} P9 {sha} apps/web/src/components/ui")
        if group == "primitives":
            (ROOT / "_engine/registry/themes/sisyphus/solid-glass.css").write_text(
                material(show("apps/web/src/solid-glass.css"), f"P9 {sha[:8]}")
            )
        source.write_text("\n".join(sorted(rows)) + "\n")
    else:
        for name in GROUPS[group] + (["use-highlighted-code"] if group == "ai" else []):
            data = json.load(urllib.request.urlopen(SHADCN.format(name)))
            for f in data["files"]:
                src = normalise(f["content"])
                file = f["path"].rsplit("/", 1)[1]
                path = f"_engine/registry/ui/{file}"
                (ROOT / path).write_text(src)
            if name == "use-highlighted-code":
                files = [
                    {"path": "_engine/registry/ui/use-highlighted-code.ts", "type": "registry:hook"},
                    {"path": "_engine/registry/ui/highlighter.tsx", "type": "registry:lib"},
                ]
                srcs = "".join((ROOT / f["path"]).read_text() for f in files)
                it = item(name, "ai", srcs, "", "registry:hook")
                it["files"] = files
                it["description"] = "shadcn's Shiki highlighter hook for Code Block (loads Shiki only when used)."
                new.append(it)
            else:
                new.append(item(name, group, src, path, "registry:hook" if name.startswith("use-") else "registry:ui"))
            # the imports' packages, with shadcn's version pin where it gives one (recharts@3.8.0); "cn" is the utils file
            pins = {npm_name(d.rsplit("@", 1)[0] if d.count("@") > d.startswith("@") else d): d for d in data.get("dependencies", []) if d != "cn"}
            npm = sorted({pins.get(d, d) for d in new[-1].get("dependencies", [])} | set(pins.values()))
            if npm:
                new[-1]["dependencies"] = npm

    names = {i["name"] for i in new}
    kept = [i for i in reg["items"] if i["name"] not in names]
    reg["items"] = kept + new
    REG.write_text(json.dumps(reg, indent=2) + "\n")
    print(f"{group}: {len(new)} items:", " ".join(sorted(names)))


def base():
    """@duwop/typeset (styles/typeset.css as the item's css, which shadcn writes into the app's index.css) and
    @duwop/base (every component item plus typeset, one add). Re-run after any group so base lists every item."""
    reg = json.loads(REG.read_text())
    css = re.sub(r"/\*.*?\*/", "", (ROOT / "_engine/registry/styles/typeset.css").read_text(), flags=re.S)
    rules = {}
    for sel, body in re.findall(r"([^{}]+)\{([^{}]*)\}", css):
        decls = [d.split(":", 1) for d in body.split(";") if d.strip()]
        rules[" ".join(sel.split())] = {k.strip(): v.strip() for k, v in decls}
    ui = sorted(i["name"] for i in reg["items"] if any(f["path"].startswith("_engine/registry/ui/") for f in i.get("files", [])))
    new = [
        {"name": "typeset", "type": "registry:item", "title": "Typeset",
         "description": "Markdown inside any element marked data-md: spacing, lists, quotes, code and tables in the theme's tokens.",
         "css": {"@layer components": rules}},
        {"name": "base", "type": "registry:item", "title": "DUWOP base",
         "description": "Every DUWOP component (Code Block included) and Typeset in one add.",
         "registryDependencies": [f"@duwop/{n}" for n in ui + ["typeset"]]},
    ]
    reg["items"] = [i for i in reg["items"] if i["name"] not in ("typeset", "base")] + new
    REG.write_text(json.dumps(reg, indent=2) + "\n")
    print(f"base: {len(ui)} components + typeset; typeset: {len(rules)} rules")


if __name__ == "__main__":
    main()
