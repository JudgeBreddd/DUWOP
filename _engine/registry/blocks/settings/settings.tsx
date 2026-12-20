// @duwop/settings: a settings page. The app passes its sections and fills each with <SettingsRow>s; the look is DUWOP's.
// Wide screens: the section list on the left, lit for the section in view. Phones: the list is a row of chips on top.
import { type ComponentType, type ReactNode, useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

export type SettingsSection = {
  id: string
  label: string
  icon?: ComponentType<{ className?: string }>
  description?: ReactNode
  children: ReactNode
}

export function Settings({ title = "Settings", sections }: { title?: ReactNode; sections: SettingsSection[] }) {
  const [inView, setInView] = useState(sections[0]?.id)

  useEffect(() => {
    const seen = new IntersectionObserver(
      (entries) => {
        const top = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]
        if (top) setInView(top.target.id.replace(/^settings-/, ""))
      },
      { rootMargin: "0px 0px -60% 0px" },
    )
    for (const s of sections) {
      const el = document.getElementById(`settings-${s.id}`)
      if (el) seen.observe(el)
    }
    return () => seen.disconnect()
  }, [sections])

  const link = (s: SettingsSection, chip: boolean) => (
    <a
      key={s.id}
      href={`#settings-${s.id}`}
      aria-current={inView === s.id ? "true" : undefined}
      onClick={() => setInView(s.id)}
      className={cn(
        "flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
        "aria-[current]:bg-accent aria-[current]:font-medium aria-[current]:text-foreground",
        chip && "border py-1.5",
      )}
    >
      {s.icon && <s.icon className="size-4" />}
      {s.label}
    </a>
  )

  return (
    <div data-duwop-block="settings" className="mx-auto w-full max-w-5xl px-4 py-6 md:px-6">
      <h1 className="mb-6 text-2xl font-semibold tracking-tight">{title}</h1>
      <nav aria-label="Settings sections" className="-mx-4 mb-6 flex gap-2 overflow-x-auto px-4 pb-1 md:hidden">
        {sections.map((s) => link(s, true))}
      </nav>
      <div className="flex gap-8">
        <nav aria-label="Settings sections" className="sticky top-6 hidden h-fit w-48 shrink-0 flex-col gap-0.5 md:flex">
          {sections.map((s) => link(s, false))}
        </nav>
        <div className="flex min-w-0 flex-1 flex-col gap-6">
          {sections.map((s) => (
            <Card key={s.id} id={`settings-${s.id}`} className="scroll-mt-6">
              <CardHeader>
                <CardTitle>{s.label}</CardTitle>
                {s.description && <CardDescription>{s.description}</CardDescription>}
              </CardHeader>
              <CardContent className="flex flex-col divide-y">{s.children}</CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  )
}

/** One setting: its label and a line of help on the left, the control on the right (stacked on phones). */
export function SettingsRow({ label, description, htmlFor, children }: { label: ReactNode; description?: ReactNode; htmlFor?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div className="grid gap-1">
        <Label htmlFor={htmlFor}>{label}</Label>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  )
}
