// This app's DUWOP settings (@duwop/theme). The one file an app edits: which look new visitors get,
// and which themes its users may pick. Installed add-on themes and effects (lib/duwop/) show up by themselves.

import type { Effect, Look, Theme } from "./theme";

export const duwopConfig: {
  /** localStorage key for the saved look. Give each app its own so two apps on one domain don't clash. */
  storageKey: string;
  /** What a first-time visitor sees. */
  defaultLook: Look;
  /** Theme ids users may pick, or "all". "custom" is the random palette roller. */
  themes: string[] | "all";
  /** This app's own effects (not DUWOP items), shown in the picker after the installed ones. Switching themes keeps them on. */
  extraEffects?: Effect[];
  /** Theme packs that aren't found by themselves (e.g. @duwop/gods: extraThemes: gods), offered after the installed ones. */
  extraThemes?: Theme[];
  /** false when the app hosts its own fonts (e.g. @fontsource, for a strict CSP): DUWOP then never calls Google Fonts. */
  loadFonts?: boolean;
} = {
  storageKey: "duwop-look",
  defaultLook: { theme: "duskwood", effects: [], amoled: false, font: "inter" },
  themes: "all",
};
