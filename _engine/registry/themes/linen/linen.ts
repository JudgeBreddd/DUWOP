// Linen (@duwop/theme-linen): an add-on theme. Installed in lib/duwop/themes/, lib/theme.ts finds it by
// itself and the picker shows it; delete this file (and its CSS) to take the theme out.

import type { Theme } from "@/lib/theme";
import "./linen.css";

export const theme: Theme = {
  id: "linen",
  name: "Linen",
  note: "Scandi neutrals: oat, clay and sage.",
  dark: false,
  font: "outfit",
  display: "Fraunces",
  order: 14,
};
