// Horizon (@duwop/effect-horizon): an add-on effect, on when its word is in data-fx. Installed in
// lib/duwop/effects/, lib/theme.ts finds it by itself and the picker shows it; delete this file (and its CSS)
// to take it out.

import type { Effect } from "@/lib/theme";
import "./horizon.css";

export const effect: Effect = {
  id: "horizon",
  name: "Horizon",
  note: "An 80s neon grid running to the horizon.",
  order: 5,
};
