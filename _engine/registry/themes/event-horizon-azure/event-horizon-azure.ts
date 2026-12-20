// Event Horizon Azure (@duwop/theme-event-horizon-azure): an add-on theme, made for P9. Installed in lib/duwop/themes/,
// lib/theme.ts finds it by itself and the picker shows it. P9's Dev Focus editor has a matching theme
// (apps/dev/public/event-horizon-azure-theme.json) with its syntax colours. The id keeps P9's, so saved looks still load.

import type { Theme } from "@/lib/theme";
import "./event-horizon-azure.css";

export const theme: Theme = {
  id: "p9-event-horizon-azure",
  name: "Event Horizon Azure",
  note: "Near-black navy, violet structure, azure behaviour, amber literals.",
  dark: true,
  effects: [],
  order: 3,
};
