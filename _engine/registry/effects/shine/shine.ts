// Shine (@duwop/effect-shine): an add-on effect, on when its word is in data-fx. Installed in
// lib/duwop/effects/, lib/theme.ts finds it by itself and the picker shows it; delete this file (and its CSS)
// to take it out.

import type { Effect } from "@/lib/theme";
import "./shine.css";

export const effect: Effect = {
  id: "shine",
  name: "Shine",
  note: "A sweep of light across a card on hover.",
  order: 4,
};
