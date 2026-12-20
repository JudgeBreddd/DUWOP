// Drifting glow (@duwop/effect-motion): an add-on effect, on when its word is in data-fx. Installed in
// lib/duwop/effects/, lib/theme.ts finds it by itself and the picker shows it; delete this file (and its CSS)
// to take it out.

import type { Effect } from "@/lib/theme";
import "./motion.css";

export const effect: Effect = {
  id: "motion",
  name: "Drifting glow",
  note: "Moves the ambient glow and the horizon grid. Needs one of them on.",
  order: 3,
};
