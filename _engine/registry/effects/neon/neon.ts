// Neon (@duwop/effect-neon): an add-on effect, on when its word is in data-fx. Installed in
// lib/duwop/effects/, lib/theme.ts finds it by itself and the picker shows it; delete this file (and its CSS)
// to take it out.

import type { Effect } from "@/lib/theme";
import "./neon.css";

export const effect: Effect = {
  id: "neon",
  name: "Neon",
  note: "Headings glow like neon tubes, with the odd flicker.",
  order: 6,
};
