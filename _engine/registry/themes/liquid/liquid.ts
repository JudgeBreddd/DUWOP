// Liquid (@duwop/theme-liquid): an add-on theme. Installed in lib/duwop/themes/, lib/theme.ts finds it by
// itself and the picker shows it; delete this file (and its CSS) to take the theme out. Installing it also
// installs effect-glass (registry dependency): Liquid is the colourful backdrop the glass needs to bend.

import type { Theme } from "@/lib/theme";
import "./liquid.css";

export const theme: Theme = {
  id: "liquid",
  name: "Liquid",
  note: "Soft colour washes under clear glass, light or dark.",
  dark: "both",
  font: "system",
  effects: ["glass"],
  order: 15,
};
