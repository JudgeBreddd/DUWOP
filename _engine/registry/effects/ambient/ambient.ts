// Ambient glow (@duwop/effect-ambient): an add-on effect, on when its word is in data-fx. Installed in
// lib/duwop/effects/, lib/theme.ts finds it by itself and the picker shows it; delete this file (and its CSS)
// to take it out.

import type { Effect } from "@/lib/theme";
import "./ambient.css";

export const effect: Effect = {
  id: "ambient",
  name: "Ambient glow",
  note: "A soft wash of the theme's colours behind the page.",
  order: 2,
};
