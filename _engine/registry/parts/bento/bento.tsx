// DUWOP bento (@duwop/bento): a drag-and-resize tile board for shadcn apps, on gridstack.js (MIT).
//   <Bento board="home" tiles={[{ id: "sales", title: "Sales", w: 6, h: 4, children: <SalesChart /> }, ...]} />
// Sizes are in squares on a 12-column board (a row is as tall as a column is wide). Tiles without a saved spot are
// packed biggest first (rank: lower goes first). "Edit layout" lets the user drag a tile by any part of it, resize it
// from any edge or corner, or move it with the arrow keys (Shift + arrows resizes). The layout is kept in this
// browser's local storage per board; "Reset layout" puts every tile back. Phones (under 700px) get one column, never
// saved and not editable. Astro: render it with client:only="react" (it reads local storage).
import { GridStack, type GridItemHTMLElement, type GridStackNode } from "gridstack";
import "gridstack/dist/gridstack.min.css";
import "@/lib/duwop/bento/bento.css";
import { type KeyboardEvent, type ReactNode, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { COLUMNS, ROW_PX, current, defaultLayout, loadLayouts, saveLayouts, type Layouts, type Pos } from "@/lib/duwop/bento/layout.mjs";
import { attachGuides } from "@/lib/duwop/bento/guides.mjs";
import { cn } from "@/lib/utils";

export type BentoTile = {
  id: string;
  title?: string;
  /** Width in columns (1-12) and height in squares; default 4 x 3. */
  w?: number;
  h?: number;
  /** Lower comes first when tiles are packed; default 9. */
  rank?: number;
  children: ReactNode;
};

type Props = {
  tiles: BentoTile[];
  /** Which saved layout this board uses: one per page or dashboard. */
  board?: string;
  /** Local storage prefix (keys are <ns>.layouts.v2.<board>). */
  ns?: string;
  /** Name read out for the board, e.g. "Dashboard tiles". */
  label?: string;
  className?: string;
};

const STEP: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const PHONE = 700;
const store = () => (typeof window === "undefined" ? null : window.localStorage);

// A new board or prefix starts a fresh grid, so one board's positions can never be saved under another's name.
export function Bento(props: Props) {
  return <BentoBoard key={(props.ns ?? "bento") + ":" + (props.board ?? "main")} {...props} />;
}

function BentoBoard({ tiles, board = "main", ns = "bento", label = "Tiles", className }: Props) {
  const gridEl = useRef<HTMLDivElement>(null);
  const grid = useRef<GridStack | null>(null);
  const items = useRef(new Map<string, HTMLDivElement>());
  const filling = useRef(false);
  const [st, setSt] = useState<Layouts | null>(null);
  const [editing, setEditing] = useState(false);
  const editingRef = useRef(false);
  editingRef.current = editing;
  const [confirming, setConfirming] = useState(false);
  const [wide, setWide] = useState(true);
  const [said, setSaid] = useState("");

  const defaults = useMemo(
    () => defaultLayout(tiles.map((t) => ({ key: t.id, size: { w: t.w ?? 4, h: t.h ?? 3 }, rank: t.rank ?? 9 })), (i) => i.rank, ROW_PX),
    [tiles],
  );
  const titleOf = (id: string) => tiles.find((t) => t.id === id)?.title ?? id;

  // Where each tile goes: its saved spot, else its packed default. Read once per tile (gridstack owns it after that).
  const spot = (id: string, saved: Layouts | null): Pos => (saved && current(saved).items[id]) || defaults[id];

  const save = (next: Layouts) => {
    setSt(next);
    try {
      const s = store();
      if (s) saveLayouts(s, board, next, ns);
    } catch {
      /* storage full or blocked: the layout just isn't kept */
    }
  };

  // Only what the user arranges in Edit layout is saved (never a window resize reflowing the board), and only on the
  // full 12-column board; the phone's one column is gridstack's reflow of it.
  const keep = () => {
    const g = grid.current;
    if (!g || filling.current || !editingRef.current || g.getColumn() !== COLUMNS || !st) return;
    const cur = current(st);
    const next = { ...cur, items: { ...cur.items } };
    for (const el of g.getGridItems()) {
      const { id, x = 0, y = 0, w = 1, h = 1 } = el.gridstackNode ?? {};
      if (id && id !== "__proto__") next.items[String(id)] = { x, y, w, h };
    }
    save({ ...st, layouts: st.layouts.map((l) => (l.name === cur.name ? next : l)) });
  };
  const keepRef = useRef(keep);
  keepRef.current = keep;

  const describe = (n?: GridStackNode) =>
    n ? `${titleOf(String(n.id))}: column ${(n.x ?? 0) + 1}, row ${(n.y ?? 0) + 1}, ${n.w} wide, ${n.h} tall` : "";
  const describeRef = useRef(describe);
  describeRef.current = describe;

  // Square cells on the full board, plain 64px rows on a phone.
  const fitCells = () => {
    const g = grid.current, el = gridEl.current;
    if (!g || !el) return;
    const want = g.getColumn() === 1 ? ROW_PX : Math.round(el.clientWidth / COLUMNS) || ROW_PX;
    if (Math.abs(g.getCellHeight() - want) >= 1) g.cellHeight(want);
    setWide(g.getColumn() === COLUMNS);
  };

  // Load the saved layouts on the client.
  useEffect(() => {
    const s = store();
    setSt(s ? loadLayouts(s, board, ROW_PX, ns) : { active: "Main", layouts: [{ name: "Main", items: {}, hidden: [], sections: [] }] });
  }, [board, ns]);

  // Start gridstack once the layout is known; re-make the tiles when the set of tiles changes.
  useLayoutEffect(() => {
    const el = gridEl.current;
    if (!el || !st) return;
    if (!grid.current) {
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const made = GridStack.init(
        {
          column: COLUMNS, cellHeight: ROW_PX, margin: 5, staticGrid: true, animate: !still,
          resizable: { handles: "n,e,s,w,ne,se,sw,nw" },
          columnOpts: { breakpoints: [{ w: PHONE, c: 1 }], layout: "list" },
        },
        el,
      );
      if (!made) return;
      grid.current = made;
      const guides = attachGuides(made, el, "bento");
      made.on("change", () => keepRef.current());
      // gridstack keeps one handler per drag event, so this one replaces the guides' and clears them itself.
      const stop = (_e: Event, item: GridItemHTMLElement) => { guides.clear(); setSaid(describeRef.current(item.gridstackNode)); };
      made.on("dragstop", stop);
      made.on("resizestop", stop);
    }
    const g = grid.current;
    filling.current = true;
    g.batchUpdate();
    g.removeAll(false);
    for (const t of tiles) {
      const item = items.current.get(t.id);
      if (item) g.makeWidget(item);
    }
    g.batchUpdate(false);
    filling.current = false;
    fitCells();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [st === null, tiles.map((t) => t.id).join("\n")]);

  useEffect(() => {
    const el = gridEl.current;
    if (!el) return;
    const ro = new ResizeObserver(() => fitCells());
    ro.observe(el);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [st === null]);

  useEffect(() => () => { grid.current?.destroy(false); grid.current = null; }, []);

  useEffect(() => {
    grid.current?.setStatic(!editing);
    if (!editing) setConfirming(false);
  }, [editing]);

  // A window narrowed to one column leaves Edit layout: that view isn't something to arrange.
  useEffect(() => { if (!wide) setEditing(false); }, [wide]);

  const reset = () => {
    const g = grid.current;
    if (!g || !st) return;
    const cur = current(st);
    save({ ...st, layouts: st.layouts.map((l) => (l.name === cur.name ? { ...l, items: {} } : l)) });
    // load() places them all at once; moving them one by one would let each push the next out of its spot.
    filling.current = true;
    g.load(tiles.map((t) => ({ id: t.id, ...defaults[t.id] })), false);
    filling.current = false;
    closeConfirm();
    setSaid("Layout reset.");
  };

  // The question replaces "Reset layout"; focus goes to Cancel, and back to "Reset layout" when it closes.
  const resetBtn = useRef<HTMLButtonElement>(null);
  const refocus = useRef(false);
  const closeConfirm = () => { refocus.current = true; setConfirming(false); };
  useEffect(() => {
    if (!confirming && refocus.current) { refocus.current = false; resetBtn.current?.focus(); }
  }, [confirming]);

  const onKey = (e: KeyboardEvent<HTMLDivElement>, id: string) => {
    const step = STEP[e.key];
    const g = grid.current, item = items.current.get(id) as GridItemHTMLElement | undefined;
    if (!editing || !step || !g || !item?.gridstackNode) return;
    e.preventDefault();
    const n = item.gridstackNode, [dx, dy] = step;
    if (e.shiftKey) g.update(item, { w: Math.max(1, Math.min(COLUMNS - (n.x ?? 0), (n.w ?? 1) + dx)), h: Math.max(1, (n.h ?? 1) + dy) });
    else g.update(item, { x: Math.max(0, Math.min(COLUMNS - (n.w ?? 1), (n.x ?? 0) + dx)), y: Math.max(0, (n.y ?? 0) + dy) });
    setSaid(describe(item.gridstackNode)); // update() fires "change", which saves
  };

  return (
    <section className={cn("bento", className)} aria-label={label}>
      <div className="bento-bar" onKeyDown={(e) => { if (confirming && e.key === "Escape") closeConfirm(); }}>
        {editing && <p className="bento-bar-note">Drag a tile to move it, drag an edge to resize, or use the arrow keys.</p>}
        {editing && !confirming && (
          <Button ref={resetBtn} variant="ghost" onClick={() => setConfirming(true)}>Reset layout</Button>
        )}
        {confirming && (
          <>
            <span className="bento-bar-note" role="status">Put every tile back where it started?</span>
            <Button variant="destructive" onClick={reset}>Reset</Button>
            <Button variant="ghost" autoFocus onClick={closeConfirm}>Cancel</Button>
          </>
        )}
        {wide && (
          <Button variant={editing ? "default" : "outline"} aria-pressed={editing} onClick={() => setEditing((v) => !v)}>
            {editing ? "Done" : "Edit layout"}
          </Button>
        )}
      </div>
      <div ref={gridEl} className={cn("grid-stack bento-grid", editing && "bento-editing")}>
        {st &&
          tiles.map((t) => {
            const p = spot(t.id, st);
            return (
              <div
                key={t.id}
                ref={(el) => { if (el) items.current.set(t.id, el); else items.current.delete(t.id); }}
                className="grid-stack-item"
                gs-id={t.id} gs-x={p.x} gs-y={p.y} gs-w={p.w} gs-h={p.h}
                tabIndex={editing ? 0 : undefined}
                aria-label={editing ? `${t.title ?? t.id}. Arrow keys move it; Shift and arrow keys resize it` : undefined}
                onKeyDown={(e) => onKey(e, t.id)}
              >
                <div className="grid-stack-item-content">
                  {t.title && <h3 className="bento-title">{t.title}</h3>}
                  <div className="bento-body" inert={editing || undefined}>{t.children}</div>
                </div>
              </div>
            );
          })}
      </div>
      <p className="bento-sr" aria-live="polite">{said}</p>
    </section>
  );
}
