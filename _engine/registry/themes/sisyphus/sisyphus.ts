// Sisyphus (@duwop/theme-sisyphus): an add-on theme, P9 /next's look. Installed in lib/duwop/themes/, lib/theme.ts
// finds it by itself and the picker shows it; delete this file (and its CSS) to take the theme out.

import type { Theme } from "@/lib/theme";
import "./sisyphus.css";
import "./solid-glass.css";

export const theme: Theme = {
  id: "sisyphus",
  name: "Sisyphus",
  note: "Full black and starlight blue on Solid Glass. P9's look.",
  dark: true,
  font: "inter",
  // Solid Glass is its own glass: the glass effect (effect-glass) reuses --glass-blur and friends with other values.
  effects: [],
  order: 2,
};
