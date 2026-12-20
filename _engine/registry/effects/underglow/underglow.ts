// Underglow (@duwop/effect-underglow): an add-on effect, on when its word is in data-fx. Installed in
// lib/duwop/effects/, lib/theme.ts finds it by itself and the picker shows it; delete this file (and its CSS)
// to take it out.

import type { Effect } from "@/lib/theme";
import "./underglow.css";

export const effect: Effect = {
  id: "underglow",
  name: "Underglow",
  note: "Cards lift and glow in the theme's colour when you point at them.",
  order: 1,
};
