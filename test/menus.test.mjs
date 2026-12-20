// Menus are solid so their text reads over anything behind them (Tyler, 2026-12-20).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";

test("no menu or popover background is see-through", () => {
  const dir = new URL("../_engine/registry/ui/", import.meta.url);
  const hits = readdirSync(dir).filter((f) => /bg-popover\/\d/.test(readFileSync(new URL(f, dir), "utf8")));
  assert.deepEqual(hits, []);
});
