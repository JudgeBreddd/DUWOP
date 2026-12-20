// Popcorn rain (@duwop/effect-popcorn): an add-on effect, on when its word is in data-fx. Installed in
// lib/duwop/effects/, lib/theme.ts finds it by itself and the picker shows it; delete this file (and its CSS)
// to take it out.
// Its look is drawn by <PopcornRain /> (components/popcorn.tsx); put that once near the top of the layout.

import type { Effect } from "@/lib/theme";

export const effect: Effect = {
  id: "popcorn",
  name: "Popcorn rain",
  note: "Popcorn drifting down behind the page.",
  keep: true,
  order: 7,
};
