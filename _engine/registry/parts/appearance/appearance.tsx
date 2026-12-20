// DUWOP Appearance picker (@duwop/appearance): theme, AMOLED, font and effects, for a Settings page. It opens closed,
// as one line saying what's on, with Edit; Done or Escape closes it. Light / dark lives in the header Sun / Moon switch
// (mode-toggle.tsx, every app has it), not here.
// Shows only the themes this app allows (lib/duwop-config.ts) and the effects it has installed (none: no Effects section). Every change applies at once through
// applyLook, which also saves it to localStorage. onChange fires only when the user picks something, so an
// app can save the look to its own server there without echoing its own applyLook calls back. Light / dark changes
// come from the header switch: pass the same save to <ModeToggle onChange />.

import { Dices } from "lucide-react";
import { type CSSProperties, type KeyboardEvent, type ReactNode, useEffect, useId, useRef, useState } from "react";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import {
  allowedThemes,
  allThemes,
  applyLook,
  allEffects,
  fonts,
  isDark,
  type Look,
  loadLook,
  lookForTheme,
  onLookChange,
  paletteVars,
  previewing,
  rollPalette,
} from "@/lib/theme";
import { duwopConfig } from "@/lib/duwop-config";
import { cn } from "@/lib/utils";

const modeNames = { light: "Light", dark: "Dark", system: "System" } as const;
const button =
  "inline-flex min-h-11 shrink-0 items-center rounded-lg border bg-card px-4 text-sm font-medium outline-none transition-shadow hover:ring-1 hover:ring-primary/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

export function Appearance({
  className,
  onChange,
  children,
  defaultOpen = false,
}: {
  className?: string;
  onChange?: (look: Look) => void;
  /** App-specific settings shown at the bottom of the card (e.g. a toggle only this app has). */
  children?: ReactNode;
  /** Start open (default: closed, one summary line with Edit). */
  defaultOpen?: boolean;
}) {
  const [look, setLook] = useState<Look>(loadLook);
  const [open, setOpen] = useState(defaultOpen);
  const bodyId = useId();
  const editRef = useRef<HTMLButtonElement>(null);
  // The header switch changes the look too: keep this copy current so a pick here can't undo its mode.
  useEffect(() => {
    const off = onLookChange(setLook, true);
    return () => {
      off();
    };
  }, []);
  const themes = allowedThemes();
  const theme = allThemes.find((t) => t.id === look.theme);
  const change = (patch: Partial<Look>) => {
    const next = applyLook({ ...look, ...patch }, { picked: true });
    setLook(next);
    if (!previewing) onChange?.(next); // a ?duwop= try-it link is never saved
  };
  const toggle = (id: string, on: boolean) =>
    change({
      effects: on ? [...look.effects, id] : look.effects.filter((e) => e !== id),
    });
  const hasBackdrop = look.effects.includes("ambient") || look.effects.includes("horizon");

  // The closed line: theme · mode · font · effects.
  const mode = !theme ? "" : theme.dark !== "both" ? (theme.dark ? "Dark" : "Light") : modeNames[look.mode ?? "dark"];
  const n = look.effects.length;
  const summary = [theme?.name, mode, fonts.find((f) => f.id === look.font)?.name, n === 0 ? "no effects" : n === 1 ? "1 effect" : n + " effects"]
    .filter(Boolean)
    .join(" · ");
  const close = () => {
    setOpen(false);
    editRef.current?.focus();
  };
  const onEscape = (e: KeyboardEvent) => {
    if (e.key !== "Escape") return;
    e.stopPropagation();
    close();
  };

  return (
    <Card onKeyDown={open ? onEscape : undefined} className={cn("gap-6 p-5", className)}>
      <div className="flex items-center gap-3">
        <p title={summary} className="min-w-0 flex-1 truncate text-sm">
          <span className="font-medium">Appearance</span>
          <span className="text-muted-foreground"> · {summary}</span>
        </p>
        <button
          ref={editRef}
          type="button"
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={() => (open ? close() : setOpen(true))}
          className={button}
        >
          {open ? "Done" : "Edit"}
        </button>
      </div>
      {open && (
        <div id={bodyId} className="flex flex-col gap-6 border-t pt-5">
          <div className="space-y-3">
            <p className="text-sm font-medium">Theme</p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {themes.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  // A theme brings its own font and effects; they can still be changed below.
                  onClick={() =>
                    change({
                      ...lookForTheme(t.id, look),
                      palette: t.id === "custom" ? (look.palette ?? rollPalette()) : look.palette,
                    })
                  }
                  aria-pressed={look.theme === t.id}
                  // The preview carries the theme itself (and AMOLED), so it shows the real colours.
                  data-theme={t.id}
                  data-amoled={look.amoled ? "" : undefined}
                  style={t.id === "custom" && look.palette ? (paletteVars(look.palette) as CSSProperties) : undefined}
                  className={cn(
                    isDark(t, look.mode) && "dark",
                    "rounded-xl border bg-background p-3 text-left text-foreground transition-shadow",
                    look.theme === t.id ? "ring-2 ring-primary" : "hover:ring-1 hover:ring-primary/50",
                  )}
                >
                  <div className="flex items-center gap-1.5">
                    <span className="size-4 rounded-full bg-primary" />
                    <span className="size-4 rounded-full" style={{ background: "var(--glow2)" }} />
                    <span className="size-4 rounded-full bg-card ring-1 ring-border" />
                    {t.id === "custom" && <Dices className="ml-auto size-4 text-muted-foreground" aria-hidden />}
                  </div>
                  <p className="mt-2 text-sm font-medium">{t.name}</p>
                  <p className="max-w-prose text-xs text-muted-foreground">{t.note}</p>
                </button>
              ))}
            </div>
            {look.theme === "custom" && (
              <button
                type="button"
                onClick={() => change({ palette: rollPalette() })}
                className="inline-flex items-center gap-2 rounded-lg border bg-card px-3 py-2 text-sm hover:ring-1 hover:ring-primary/50"
              >
                <Dices className="size-4" aria-hidden /> Roll again
              </button>
            )}
            <p className="text-sm text-muted-foreground">
              Picking a theme also sets its own font and effects. You can change them below. Light or dark: the
              switch at the top of the page.
            </p>
            <label htmlFor="duwop-amoled" className="flex items-center gap-3 pt-2 text-sm">
              <Switch
                id="duwop-amoled"
                checked={look.amoled}
                onCheckedChange={(on) => change({ amoled: on })}
                disabled={!theme || !isDark(theme, look.mode)}
                aria-label="AMOLED mode"
              />
              <span>
                AMOLED mode
                <span className="block max-w-prose text-xs text-muted-foreground">
                  True black backgrounds: easier on OLED screens and their batteries. Works with every dark theme.
                </span>
              </span>
            </label>
          </div>
          <div className="space-y-3 border-t pt-5">
            <p className="text-sm font-medium">Font</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {fonts.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => change({ font: f.id })}
                  aria-pressed={look.font === f.id}
                  title={f.note}
                  className={cn(
                    "rounded-lg border bg-card px-3 py-2 text-left text-sm transition-shadow",
                    look.font === f.id ? "ring-2 ring-primary" : "hover:ring-1 hover:ring-primary/50",
                  )}
                >
                  {f.name}
                </button>
              ))}
            </div>
            <p className="max-w-prose text-xs text-muted-foreground">
              {fonts.find((f) => f.id === look.font)?.note}{" "}
              {duwopConfig.loadFonts === false
                ? "This site hosts its own fonts; one it does not have shows in the system font."
                : "Fonts other than System load from Google Fonts."}
            </p>
          </div>
          {allEffects.length > 0 && (
            <div className="space-y-3 border-t pt-5">
              <p className="text-sm font-medium">Effects</p>
              {allEffects.map((e) => (
                <label key={e.id} htmlFor={"duwop-fx-" + e.id} className="flex items-center gap-3 text-sm">
                  <Switch
                    id={"duwop-fx-" + e.id}
                    checked={look.effects.includes(e.id)}
                    onCheckedChange={(on) => toggle(e.id, on)}
                    disabled={e.id === "motion" && !hasBackdrop}
                    aria-label={e.name}
                  />
                  <span>
                    {e.name}
                    <span className="block max-w-prose text-xs text-muted-foreground">{e.note}</span>
                  </span>
                </label>
              ))}
              <p className="max-w-prose text-xs text-muted-foreground">
                Movement is switched off if your device is set to reduce motion.
              </p>
            </div>
          )}
          {children}
          <div className="flex justify-end border-t pt-5">
            <button type="button" onClick={close} className={button}>
              Done
            </button>
          </div>
        </div>
      )}
    </Card>
  );
}
