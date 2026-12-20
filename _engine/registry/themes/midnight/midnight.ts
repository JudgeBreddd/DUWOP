// Midnight (@duwop/theme-midnight): an add-on theme. Installed in lib/duwop/themes/, lib/theme.ts finds it by
// itself and the picker shows it; delete this file (and its CSS) to take the theme out.

import type { Theme } from "@/lib/theme";
import "./midnight.css";

export const theme: Theme = {
  id: "midnight",
  name: "Midnight",
  note: "Electric blue, after dark.",
  dark: true,
  order: 1,
};
