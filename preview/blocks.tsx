// The DUWOP blocks preview: each @duwop block as a whole page on Sisyphus, made-up data only (this page is public).
// ?block=login|settings|app-sidebar|chat|sidebar-nav picks one (sidebar-nav is P9's part, for the side-by-side with
// app-sidebar). Built beside the gallery by test/make-scratch.sh and published with it.
import * as React from "react"
import { createRoot } from "react-dom/client"
import { BellIcon, FolderIcon, HomeIcon, LifeBuoyIcon, PaletteIcon, SettingsIcon, SproutIcon, UserIcon } from "lucide-react"
import "./index.css"
import "./lib/duwop/themes/sisyphus.css"
import "./lib/duwop/themes/solid-glass.css"
import "./lib/duwop/effects/underglow.css"
import "./lib/duwop/effects/shine.css"

import { AppSidebar } from "@/components/app-sidebar"
import { Chat, type ChatMessage } from "@/components/chat"
import { Login } from "@/components/login"
import { Settings, SettingsRow } from "@/components/settings"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { SidebarFooter, SidebarNav, type SidebarThread } from "@/components/ui/sidebar-nav"
import { Switch } from "@/components/ui/switch"
import { TooltipProvider } from "@/components/ui/tooltip"

const BLOCKS = ["login", "settings", "app-sidebar", "chat", "sidebar-nav"] as const
type Block = (typeof BLOCKS)[number]
const fail = () => Promise.reject(new Error("This preview has no accounts: any sign-in is refused."))
const mark = <SproutIcon className="size-5 text-primary" />
const t0 = Date.UTC(2026, 4, 2, 15, 4)

function LoginDemo() {
  return <Login brand={{ name: "Garden Notes", mark }} description="Use the email your invite went to." onSubmit={fail} forgotHref="#" providers={[{ label: "Continue with Passkey", onClick: () => {} }]} footer="No account? Ask the garden admin." />
}

function SettingsDemo() {
  return (
    <Settings
      sections={[
        { id: "profile", label: "Profile", icon: UserIcon, description: "How others see you.", children: (
          <>
            <SettingsRow label="Display name" htmlFor="s-name"><Input id="s-name" defaultValue="Ada Lovelace" className="w-56" /></SettingsRow>
            <SettingsRow label="Email" description="Sign-in and notices go here."><span className="text-sm text-muted-foreground">ada@example.com</span></SettingsRow>
          </>
        ) },
        { id: "notifications", label: "Notifications", icon: BellIcon, children: (
          <>
            <SettingsRow label="Watering reminders" description="A nudge on dry days." htmlFor="s-water"><Switch id="s-water" defaultChecked /></SettingsRow>
            <SettingsRow label="Weekly summary" htmlFor="s-week"><Switch id="s-week" /></SettingsRow>
          </>
        ) },
        { id: "appearance", label: "Appearance", icon: PaletteIcon, description: "Apps put @duwop/appearance here.", children: (
          <SettingsRow label="Compact lists" htmlFor="s-compact"><Switch id="s-compact" /></SettingsRow>
        ) },
        { id: "account", label: "Account", icon: SettingsIcon, children: (
          <SettingsRow label="Delete account" description="Removes your notes. This cannot be undone."><Button variant="destructive">Delete</Button></SettingsRow>
        ) },
      ]}
    />
  )
}

function AppSidebarDemo() {
  const here = "/beds/north"
  return (
    <AppSidebar
      brand={{ name: "Garden Notes", mark }}
      isActive={(h) => h === here}
      header={<span className="text-sm font-medium">North bed</span>}
      groups={[
        { items: [{ label: "Home", href: "/", icon: HomeIcon }, { label: "Inbox", href: "/inbox", icon: BellIcon, badge: 3 }] },
        { label: "Beds", items: [{ label: "All beds", href: "/beds", icon: FolderIcon, children: [{ label: "North bed", href: "/beds/north" }, { label: "Herb spiral", href: "/beds/herbs" }] }] },
      ]}
      footer={[{ label: "Settings", href: "/settings", icon: SettingsIcon }, { label: "Help", href: "/help", icon: LifeBuoyIcon }]}
    >
      <div className="grid gap-4 p-6 md:grid-cols-2">
        <Card><CardHeader><CardTitle>Planted</CardTitle></CardHeader><CardContent className="text-sm text-muted-foreground">Peas, chard, two rows of carrots.</CardContent></Card>
        <Card><CardHeader><CardTitle>Next</CardTitle></CardHeader><CardContent className="text-sm text-muted-foreground">Mulch after the rain on Friday.</CardContent></Card>
      </div>
    </AppSidebar>
  )
}

const REPLY = `Here's the plan, sorted by month:

| Month | Sow |
|---|---|
| March | peas, spinach |
| May | beans, squash |

The watering script, if you want it on the timer:

\`\`\`ts
const beds = ["north", "herbs"]
for (const bed of beds) water(bed, { minutes: 6 })
\`\`\`

Want me to add **kale** for July?`

function ChatDemo() {
  const [messages, setMessages] = React.useState<ChatMessage[]>([
    { id: "n0", role: "notice", text: "Chat started in garden-notes" },
    { id: "u1", role: "user", at: t0, parts: [{ type: "files", files: [{ name: "seed-list.csv", detail: "2 KB" }] }, { type: "text", text: "Sort my seed list by month and give me a watering script." }] },
    { id: "a1", role: "assistant", author: "Agent", at: t0 + 60_000, parts: [
      { type: "steps", summary: "Read 1 file, ran 1 command", steps: [
        { id: "s1", label: "Read seed-list.csv", status: "done" },
        { id: "s2", label: "sort -t, -k3 seed-list.csv", status: "done", output: "peas,March\nbeans,May" },
      ] },
      { type: "text", text: REPLY },
      { type: "ask", eyebrow: "Needs you", question: "Add kale to the July row?", options: ["Add kale", "Not this year"] },
    ] },
  ])
  const [running, setRunning] = React.useState(false)
  const since = React.useMemo(() => Date.now() - 8_000, [])
  return (
    <div className="h-dvh">
      <Chat
        messages={messages}
        running={running ? { activity: "writing", label: "Writing", since, tokens: 920 } : undefined}
        onSend={(text) => { setMessages((m) => [...m, { id: `u${m.length}`, role: "user", at: Date.now(), parts: [{ type: "text", text }] }]); setRunning(true) }}
        onStop={() => setRunning(false)}
        onAnswer={(id, option) => setMessages((m) => m.map((x) => x.id === id && x.role === "assistant" ? { ...x, parts: x.parts.map((p) => p.type === "ask" ? { ...p, answer: option } : p) } : x))}
        commands={[{ name: "plan", hint: "Make a plan" }, { name: "water", hint: "Run the timer" }]}
        placeholder="Ask about the garden"
      />
    </div>
  )
}

const threads: SidebarThread[] = [
  { id: "t1", title: "Sort the seed list", agent: "claude", projectName: "garden-notes", updated: "2m", state: "running", since: Date.now() - 50_000 },
  { id: "t2", title: "Fix the watering timer", agent: "codex", projectName: "garden-notes", updated: "1h", state: "needs-review", asks: 1 },
  { id: "t3", title: "Draft the July newsletter", agent: "claude", projectName: "allotment", updated: "3h", state: "idle" },
  { id: "t4", title: "Compost ratios", agent: "claude", projectName: "allotment", updated: "1d", state: "stopped" },
]

function SidebarNavDemo() {
  const [active, setActive] = React.useState("t1")
  return (
    <div className="flex h-dvh">
      <aside className="flex w-72 shrink-0 flex-col border-r bg-sidebar">
        <SidebarNav activeId={active} threads={threads} archivedThreads={[]} onSelect={setActive} className="min-h-0 flex-1" />
        <SidebarFooter onAction={() => {}} />
      </aside>
      <div className="flex-1 p-6 text-sm text-muted-foreground">P9's sidebar-nav (its chat list), for comparison with @duwop/app-sidebar.</div>
    </div>
  )
}

function Blocks() {
  const block = (new URLSearchParams(location.search).get("block") ?? "login") as Block
  React.useEffect(() => {
    document.documentElement.dataset.fx = new URLSearchParams(location.search).get("fx")?.replaceAll(",", " ") ?? ""
  }, [])
  const page = { login: LoginDemo, settings: SettingsDemo, "app-sidebar": AppSidebarDemo, chat: ChatDemo, "sidebar-nav": SidebarNavDemo }[block] ?? LoginDemo
  const P = page
  return (
    <TooltipProvider>
      <nav aria-label="Blocks" data-blocks-nav className="fixed right-2 bottom-2 z-50 flex gap-1 rounded-xl border bg-popover/90 p-1 text-xs backdrop-blur">
        {BLOCKS.map((b) => (
          <a key={b} href={`?block=${b}`} aria-current={b === block ? "page" : undefined} className="rounded-lg px-2 py-1 text-muted-foreground hover:text-foreground aria-[current]:bg-accent aria-[current]:text-foreground">{b}</a>
        ))}
        <a href="./" className="rounded-lg px-2 py-1 text-muted-foreground hover:text-foreground">components</a>
      </nav>
      <P />
    </TooltipProvider>
  )
}

createRoot(document.getElementById("root")!).render(<Blocks />)
