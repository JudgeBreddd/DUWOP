// Synthwave (@duwop/theme-synthwave): an add-on theme. Installed in lib/duwop/themes/, lib/theme.ts finds it by
// itself and the picker shows it; delete this file (and its CSS) to take the theme out.

import type { Theme } from "@/lib/theme";
import "./synthwave.css";

export const theme: Theme = {
  id: "synthwave",
  name: "Synthwave",
  note: "Neon pink and cyan.",
  dark: true,
  order: 4,
};
