// The DUWOP preview: every @duwop component on Sisyphus, with made-up data only (this page is public).
// Built by test/make-scratch.sh into the scratch app (which has @duwop/base and the theme installed) and published
// on the fork's GitHub Pages by .github/workflows/preview.yml. Each component sits in a [data-gallery] section.
import * as React from "react"
import { createRoot } from "react-dom/client"
import { Bar, BarChart, XAxis } from "recharts"
import { BotIcon, FileTextIcon, FolderIcon, SearchIcon, TerminalIcon, XIcon } from "lucide-react"
import "./index.css"
import "./lib/duwop/themes/sisyphus.css"
import "./lib/duwop/themes/solid-glass.css"
import "./lib/duwop/effects/underglow.css"
import "./lib/duwop/effects/shine.css"

import { AskCard } from "@/components/ui/ask-card"
import { Attachment, AttachmentAction, AttachmentActions, AttachmentContent, AttachmentDescription, AttachmentMedia, AttachmentTitle } from "@/components/ui/attachment"
import { Badge } from "@/components/ui/badge"
import { Bubble, BubbleContent, BubbleGroup } from "@/components/ui/bubble"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import { Checkbox } from "@/components/ui/checkbox"
import { CodeBlock, CodeBlockActions, CodeBlockContent, CodeBlockCopyButton, CodeBlockHeader, CodeBlockTitle } from "@/components/ui/code-block"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandShortcut } from "@/components/ui/command"
import { Composer, ComposerFooter, ComposerFooterEnd, ComposerPick } from "@/components/ui/composer"
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from "@/components/ui/context-menu"
import { ContextRing } from "@/components/ui/context-ring"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { DiffStats, DiffView, patchStats } from "@/components/ui/diff-view"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { type FocusMode, FocusSwitcher } from "@/components/ui/focus-switcher"
import { GoalBar } from "@/components/ui/goal-bar"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item"
import { Kbd, KbdGroup } from "@/components/ui/kbd"
import { Label } from "@/components/ui/label"
import { MacroCard } from "@/components/ui/macro-card"
import { Marker, MarkerContent, MarkerIcon } from "@/components/ui/marker"
import { Message, MessageContent, MessageGroup } from "@/components/ui/message"
import { MessageScroller, MessageScrollerButton, MessageScrollerContent, MessageScrollerItem, MessageScrollerProvider, MessageScrollerViewport } from "@/components/ui/message-scroller"
import { type ModelConfig, ModelMenu } from "@/components/ui/model-menu"
import { Panel, PanelRow } from "@/components/ui/panel"
import { Popover, PopoverContent, PopoverDescription, PopoverHeader, PopoverTitle, PopoverTrigger } from "@/components/ui/popover"
import { ProjectSwitcher } from "@/components/ui/project-switcher"
import { Questionnaire, QuestionnaireActions, QuestionnaireChoice, QuestionnaireChoices, QuestionnaireItem, QuestionnaireNext, QuestionnaireSubmit, QuestionnaireTitle } from "@/components/ui/questionnaire"
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { ServerPicker } from "@/components/ui/server-picker"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { SidebarFooter, SidebarNav } from "@/components/ui/sidebar-nav"
import { Skeleton } from "@/components/ui/skeleton"
import { StatusGlyph } from "@/components/ui/status-glyph"
import { Switch } from "@/components/ui/switch"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Tag } from "@/components/ui/tag"
import { Textarea } from "@/components/ui/textarea"
import { Toaster, toast } from "@/components/ui/toast"
import { Toggle } from "@/components/ui/toggle"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { StepGroup } from "@/components/ui/tool-steps"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { Trace, TraceCollapsible, TraceCollapsibleContent, TraceCollapsibleTrigger, TraceIcon, TraceLine, TraceTitle } from "@/components/ui/trace"
import { TurnStatus } from "@/components/ui/turn-status"
import { UsagePace } from "@/components/ui/usage-pace"
import { WorkspacePanel } from "@/components/ui/workspace-panel"

const noop = () => {}
const patch = `--- a/src/greet.ts
+++ b/src/greet.ts
@@ -1,3 +1,4 @@
 export function greet(name: string) {
-  return "Hi " + name
+  const who = name.trim() || "friend"
+  return \`Hello, \${who}\`
 }`
const install = `$ npm install
added 214 packages in 3.1s`
const chartConfig = { visits: { label: "Visits", color: "var(--chart-1)" } } satisfies ChartConfig
const chartData = [
  { day: "Mon", visits: 12 }, { day: "Tue", visits: 19 }, { day: "Wed", visits: 9 },
  { day: "Thu", visits: 24 }, { day: "Fri", visits: 17 },
]

function Section({ name, wide, children }: { name: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <section data-gallery={name} className={`flex min-w-0 flex-col gap-3 ${wide ? "md:col-span-2" : ""}`}>
      <h2 className="font-mono text-xs text-muted-foreground">@duwop/{name}</h2>
      <div className="flex min-w-0 flex-wrap items-start gap-3">{children}</div>
    </section>
  )
}

function Gallery() {
  const [text, setText] = React.useState("Draft a release note for the new picker")
  const [focus, setFocus] = React.useState<FocusMode>("chat")
  const [effort, setEffort] = React.useState("medium")
  const [project, setProject] = React.useState("garden")
  const [server, setServer] = React.useState("home")
  const [model, setModel] = React.useState<ModelConfig>({ agentId: "a1", modelId: "m1", effort: "medium", speed: "standard", permission: "ask" })
  const since = React.useMemo(() => Date.now() - 42_000, [])
  // The effects switched on, as the Appearance picker would set them: words in data-fx on <html>. ?fx=underglow,shine
  const [fx, setFx] = React.useState<string[]>(() => (new URLSearchParams(location.search).get("fx") ?? "").split(",").filter(Boolean))
  React.useEffect(() => {
    document.documentElement.dataset.fx = fx.join(" ")
  }, [fx])

  return (
    <TooltipProvider>
      <main className="mx-auto flex max-w-6xl flex-col gap-8 p-4 md:p-8">
        <header className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">DUWOP components</h1>
          <p className="text-sm text-muted-foreground">Every @duwop component on Sisyphus. All data on this page is made up.</p>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm" data-effects>
            <span className="text-muted-foreground">Effects (hover and focus the parts):</span>
            {[["underglow", "Underglow"], ["shine", "Shine"]].map(([id, label]) => (
              <Toggle key={id} variant="outline" size="sm" data-fx-toggle={id} pressed={fx.includes(id)}
                onPressedChange={(on) => setFx((cur) => (on ? [...cur, id] : cur.filter((x) => x !== id)))}>
                {label}
              </Toggle>
            ))}
          </div>
        </header>
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
          <Section name="button">
            <Button>Primary</Button><Button variant="secondary">Secondary</Button>
            <Button variant="outline">Outline</Button><Button variant="ghost">Ghost</Button>
            <Button variant="destructive">Delete</Button>
          </Section>
          <Section name="badge">
            <Badge>New</Badge><Badge variant="secondary">Draft</Badge><Badge variant="outline">v2</Badge><Badge variant="destructive">Failed</Badge>
          </Section>
          <Section name="input">
            <div className="grid w-full gap-2"><Label htmlFor="g-name">Name (@duwop/label)</Label><Input id="g-name" placeholder="Ada Lovelace" /></div>
          </Section>
          <Section name="input-group">
            <InputGroup><InputGroupAddon><SearchIcon /></InputGroupAddon><InputGroupInput placeholder="Search notes" /></InputGroup>
          </Section>
          <Section name="textarea"><Textarea placeholder="Write a note" /></Section>
          <Section name="checkbox">
            <label className="flex items-center gap-2 text-sm"><Checkbox defaultChecked /> Remember me</label>
            <label className="flex items-center gap-2 text-sm"><Switch defaultChecked /> Notifications (@duwop/switch)</label>
          </Section>
          <Section name="toggle">
            <Toggle aria-label="Bold" defaultPressed>B</Toggle>
            <ToggleGroup defaultValue={["left"]}><ToggleGroupItem value="left">Left</ToggleGroupItem><ToggleGroupItem value="center">Center</ToggleGroupItem><ToggleGroupItem value="right">Right</ToggleGroupItem></ToggleGroup>
          </Section>
          <Section name="kbd"><KbdGroup><Kbd>Ctrl</Kbd><Kbd>K</Kbd></KbdGroup></Section>
          <Section name="select">
            <Select defaultValue="weekly">
              <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="daily">Daily</SelectItem><SelectItem value="weekly">Weekly</SelectItem><SelectItem value="monthly">Monthly</SelectItem></SelectContent>
            </Select>
          </Section>
          <Section name="tabs">
            <Tabs defaultValue="one" className="w-full">
              <TabsList><TabsTrigger value="one">Overview</TabsTrigger><TabsTrigger value="two">Activity</TabsTrigger></TabsList>
              <TabsContent value="one" className="text-sm text-muted-foreground">Three tasks due this week.</TabsContent>
              <TabsContent value="two" className="text-sm text-muted-foreground">Nothing new.</TabsContent>
            </Tabs>
          </Section>
          <Section name="card">
            <Card className="w-full">
              <CardHeader><CardTitle>Weekly summary</CardTitle><CardDescription>Made-up numbers.</CardDescription></CardHeader>
              <CardContent className="text-sm">12 notes, 3 tasks done.</CardContent>
              <CardFooter><Button size="sm">Open</Button></CardFooter>
            </Card>
          </Section>
          <Section name="item">
            <Item variant="outline" className="w-full">
              <ItemMedia variant="icon"><FileTextIcon /></ItemMedia>
              <ItemContent><ItemTitle>garden-plan.md</ItemTitle><ItemDescription>Edited 2 hours ago</ItemDescription></ItemContent>
            </Item>
          </Section>
          <Section name="table" wide>
            <Table>
              <TableHeader><TableRow><TableHead>Task</TableHead><TableHead>Owner</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
              <TableBody>
                <TableRow><TableCell>Water the tomatoes</TableCell><TableCell>Sam</TableCell><TableCell>Done</TableCell></TableRow>
                <TableRow><TableCell>Fix the gate</TableCell><TableCell>Alex</TableCell><TableCell>Open</TableCell></TableRow>
              </TableBody>
            </Table>
          </Section>
          <Section name="chart">
            <ChartContainer config={chartConfig} className="h-40 w-full">
              <BarChart data={chartData}><XAxis dataKey="day" tickLine={false} axisLine={false} /><ChartTooltip content={<ChartTooltipContent />} /><Bar dataKey="visits" fill="var(--color-visits)" radius={4} /></BarChart>
            </ChartContainer>
          </Section>
          <Section name="skeleton">
            <div className="flex w-full flex-col gap-2"><Skeleton className="h-4 w-3/4" /><Skeleton className="h-4 w-1/2" /><Separator className="my-1" /><span className="text-xs text-muted-foreground">@duwop/separator above</span></div>
          </Section>
          <Section name="dialog">
            <Dialog>
              <DialogTrigger render={<Button variant="outline" />}>Open dialog</DialogTrigger>
              <DialogContent><DialogHeader><DialogTitle>Rename note</DialogTitle><DialogDescription>Pick a new name.</DialogDescription></DialogHeader></DialogContent>
            </Dialog>
            <Sheet>
              <SheetTrigger render={<Button variant="outline" />}>Open sheet</SheetTrigger>
              <SheetContent><SheetHeader><SheetTitle>Filters</SheetTitle><SheetDescription>@duwop/sheet</SheetDescription></SheetHeader></SheetContent>
            </Sheet>
          </Section>
          <Section name="popover">
            <Popover>
              <PopoverTrigger render={<Button variant="outline" />}>Popover</PopoverTrigger>
              <PopoverContent><PopoverHeader><PopoverTitle>Due date</PopoverTitle><PopoverDescription>Friday</PopoverDescription></PopoverHeader></PopoverContent>
            </Popover>
            <DropdownMenu>
              <DropdownMenuTrigger render={<Button variant="outline" />}>Menu</DropdownMenuTrigger>
              <DropdownMenuContent><DropdownMenuItem>Rename</DropdownMenuItem><DropdownMenuItem>Duplicate</DropdownMenuItem></DropdownMenuContent>
            </DropdownMenu>
            <Tooltip><TooltipTrigger render={<Button variant="outline" />}>Tooltip</TooltipTrigger><TooltipContent>Saved</TooltipContent></Tooltip>
            <Button variant="outline" onClick={() => toast.add({ title: "Saved", description: "Your note is saved." })}>Toast</Button>
          </Section>
          <Section name="context-menu">
            <ContextMenu>
              <ContextMenuTrigger className="flex h-16 w-full items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">Right-click here</ContextMenuTrigger>
              <ContextMenuContent><ContextMenuItem>Copy</ContextMenuItem><ContextMenuItem>Paste</ContextMenuItem></ContextMenuContent>
            </ContextMenu>
          </Section>
          <Section name="collapsible">
            <Collapsible defaultOpen className="w-full text-sm">
              <CollapsibleTrigger render={<Button variant="ghost" size="sm" />}>Details</CollapsibleTrigger>
              <CollapsibleContent className="px-3 text-muted-foreground">Opened by default.</CollapsibleContent>
            </Collapsible>
          </Section>
          <Section name="command">
            <Command className="w-full rounded-lg border">
              <CommandInput placeholder="Type a command" />
              <CommandList>
                <CommandEmpty>No results.</CommandEmpty>
                <CommandGroup heading="Notes"><CommandItem>New note<CommandShortcut>N</CommandShortcut></CommandItem><CommandItem>Search<CommandShortcut>/</CommandShortcut></CommandItem></CommandGroup>
              </CommandList>
            </Command>
          </Section>
          <Section name="resizable">
            <ResizablePanelGroup className="h-24 w-full rounded-lg border">
              <ResizablePanel defaultSize={50}><div className="p-3 text-sm">Left</div></ResizablePanel>
              <ResizableHandle withHandle />
              <ResizablePanel defaultSize={50}><div className="p-3 text-sm">Right</div></ResizablePanel>
            </ResizablePanelGroup>
          </Section>

          <Section name="composer" wide>
            <Composer value={text} onValueChange={setText} onSubmit={noop} className="w-full"
              trailing={<ComposerFooter><ComposerFooterEnd><ComposerPick label="Effort" value={effort} onValueChange={setEffort} options={[{ value: "low", label: "Low" }, { value: "medium", label: "Medium" }, { value: "high", label: "High" }]} /></ComposerFooterEnd></ComposerFooter>} />
          </Section>
          <Section name="turn-status">
            <TurnStatus activity="writing" label="Writing" since={since} tokens={1840} />
            <StatusGlyph activity="searching" />
          </Section>
          <Section name="tag">
            <Tag icon={<FileTextIcon />}>notes.md</Tag><Tag progress={0.6}>upload.png</Tag><Tag error="Too large">video.mov</Tag>
          </Section>
          <Section name="ask-card">
            <AskCard question="Publish the garden plan to the shared folder?" options={["Publish", "Not yet"]} onAnswer={noop} />
          </Section>
          <Section name="tool-steps">
            <StepGroup summary="Ran 3 steps" defaultOpen steps={[
              { id: "s1", label: "Read garden-plan.md", status: "done", detail: "garden-plan.md" },
              { id: "s2", label: "Edited greet.ts", status: "done", patch },
              { id: "s3", label: "Running the tests", status: "running", detail: "npm test" },
            ]} />
          </Section>
          <Section name="diff-view" wide>
            <DiffStats {...patchStats(patch)} />
            <DiffView patch={patch} className="w-full" />
          </Section>
          <Section name="context-ring">
            <ContextRing used={68_400} window={200_000} parts={[{ key: "sys", label: "System", tokens: 12_000, tint: "var(--chart-1)" }, { key: "chat", label: "Chat", tokens: 56_400, tint: "var(--chart-2)" }]} />
          </Section>
          <Section name="usage-pace">
            <UsagePace contextPercent={34} className="w-full" windows={[
              { id: "5h", label: "5 hours", usedPercent: 40, pacePercent: 55, status: "under" },
              { id: "7d", label: "7 days", usedPercent: 71, pacePercent: 60, status: "over" },
            ]} />
          </Section>
          <Section name="goal-bar" wide>
            <GoalBar title="Ship the garden planner" defaultOpen className="w-full" steps={[
              { id: "g1", label: "Sketch the beds", done: true }, { id: "g2", label: "Pick the seeds", done: true }, { id: "g3", label: "Order supplies", done: false },
            ]} />
          </Section>
          <Section name="focus-switcher">
            <FocusSwitcher value={focus} onValueChange={setFocus} />
          </Section>
          <Section name="project-switcher">
            <ProjectSwitcher value={project} onValueChange={setProject} onAddProject={noop} projects={[{ id: "garden", name: "Garden planner" }, { id: "recipes", name: "Recipe box" }]} />
          </Section>
          <Section name="server-picker">
            <ServerPicker value={server} onValueChange={setServer} options={[
              { id: "home", label: "Home box", status: "online", detail: "2 chats" }, { id: "cloud", label: "Cloud box", status: "offline" },
            ]} />
          </Section>
          <Section name="model-menu">
            <ModelMenu config={model} onChange={(p) => setModel((m) => ({ ...m, ...p }))} onToggleFavorite={noop}
              agents={[{ id: "a1", name: "Builder", icon: "bot" }, { id: "a2", name: "Reviewer", icon: "shield" }]}
              models={[{ id: "m1", name: "Large model", agentId: "a1", favorite: true, shortcut: "1" }, { id: "m2", name: "Small model", agentId: "a1", favorite: false, shortcut: "2" }]} />
          </Section>
          <Section name="macro-card">
            <MacroCard onRun={noop} onStop={noop} onNew={noop} className="w-full" macros={[
              { id: "dev", title: "Dev server", shortcut: "D", running: true, elapsed: "4m" },
              { id: "test", title: "Run tests", shortcut: "T", note: "Last run passed" },
            ]} />
          </Section>
          <Section name="panel">
            <Panel title="Files" onClose={noop} className="w-full">
              <PanelRow chosen><FolderIcon className="size-4" /> src</PanelRow>
              <PanelRow><FileTextIcon className="size-4" /> README.md</PanelRow>
            </Panel>
          </Section>
          <Section name="sidebar-nav">
            <div className="flex w-full max-w-xs flex-col rounded-lg border">
              <SidebarNav activeId="t1" onSelect={noop} archivedThreads={[]} threads={[
                { id: "t1", title: "Plan the garden beds", projectName: "Garden planner", state: "running", since },
                { id: "t2", title: "Recipe tags", projectName: "Recipe box", state: "needs-review", updated: "1h" },
                { id: "t3", title: "Seed list", projectName: "Garden planner", state: "idle", updated: "2d" },
              ]} />
              <SidebarFooter onAction={noop} />
            </div>
          </Section>
          <Section name="workspace-panel">
            <WorkspacePanel serverLabel="Home box" onOpenDev={noop} onToggleScript={noop} onAddScript={noop} className="w-full"
              workspace={{ folder: "~/projects/garden", hasGit: true, branch: "main", status: "2 changed", scripts: [{ id: "dev", name: "dev", command: "npm run dev", running: true }] }}
              tasks={[{ id: "k1", title: "Build preview", kind: "script", status: "running", elapsed: "12s" }]} />
          </Section>

          <Section name="message" wide>
            <MessageGroup className="w-full">
              <Message align="end"><MessageContent><Bubble><BubbleContent>Can you sort my seed list by month?</BubbleContent></Bubble></MessageContent></Message>
              <Message><MessageContent><Bubble variant="muted"><BubbleContent>Sure: peas in March, beans in May, kale in July.</BubbleContent></Bubble></MessageContent></Message>
            </MessageGroup>
          </Section>
          <Section name="bubble">
            <BubbleGroup className="w-full"><Bubble><BubbleContent>Default</BubbleContent></Bubble><Bubble variant="secondary"><BubbleContent>Secondary</BubbleContent></Bubble><Bubble variant="tinted" align="end"><BubbleContent>Tinted</BubbleContent></Bubble></BubbleGroup>
          </Section>
          <Section name="marker">
            <Marker><MarkerIcon><BotIcon /></MarkerIcon><MarkerContent>Assistant joined</MarkerContent></Marker>
            <Marker role="status"><MarkerContent>Thinking...</MarkerContent></Marker>
          </Section>
          <Section name="attachment">
            <Attachment className="w-full">
              <AttachmentMedia><FileTextIcon /></AttachmentMedia>
              <AttachmentContent><AttachmentTitle>seed-catalog.pdf</AttachmentTitle><AttachmentDescription>PDF · 1.2 MB</AttachmentDescription></AttachmentContent>
              <AttachmentActions><AttachmentAction aria-label="Remove seed-catalog.pdf"><XIcon /></AttachmentAction></AttachmentActions>
            </Attachment>
          </Section>
          <Section name="code-block">
            <CodeBlock className="w-full">
              <CodeBlockHeader><CodeBlockTitle><TerminalIcon /> Terminal</CodeBlockTitle><CodeBlockActions><CodeBlockCopyButton value={install} /></CodeBlockActions></CodeBlockHeader>
              <CodeBlockContent>{install}</CodeBlockContent>
            </CodeBlock>
          </Section>
          <Section name="trace">
            <Trace className="w-full">
              <TraceLine status="running"><TraceIcon><SearchIcon /></TraceIcon><TraceTitle>Searching 12 files</TraceTitle></TraceLine>
              <TraceCollapsible>
                <TraceCollapsibleTrigger><TraceLine><TraceIcon><TerminalIcon /></TraceIcon><TraceTitle>Ran node --version</TraceTitle></TraceLine></TraceCollapsibleTrigger>
                <TraceCollapsibleContent><CodeBlock size="sm"><CodeBlockContent>v24.0.0</CodeBlockContent></CodeBlock></TraceCollapsibleContent>
              </TraceCollapsible>
            </Trace>
          </Section>
          <Section name="message-scroller">
            <div className="h-40 w-full overflow-hidden rounded-lg border">
              <MessageScrollerProvider>
                <MessageScroller>
                  <MessageScrollerViewport>
                    <MessageScrollerContent className="p-3">
                      {["Morning! What's on the list?", "Water the tomatoes, then fix the gate.", "Done with the tomatoes.", "Great. The gate needs two hinges."].map((t, i) => (
                        <MessageScrollerItem key={i} messageId={`m${i}`} scrollAnchor={i % 2 === 0}>
                          <Message align={i % 2 === 0 ? "end" : "start"}><MessageContent><Bubble variant={i % 2 === 0 ? "default" : "muted"}><BubbleContent>{t}</BubbleContent></Bubble></MessageContent></Message>
                        </MessageScrollerItem>
                      ))}
                    </MessageScrollerContent>
                  </MessageScrollerViewport>
                  <MessageScrollerButton />
                </MessageScroller>
              </MessageScrollerProvider>
            </div>
          </Section>
          <Section name="questionnaire">
            <Questionnaire className="w-full" defaultItem="bed" items={[{ name: "bed", required: true, choices: [{ value: "raised" }, { value: "ground" }] }]} onSubmit={noop}>
              <QuestionnaireItem name="bed" required>
                <QuestionnaireTitle>Which bed type?</QuestionnaireTitle>
                <QuestionnaireChoices>
                  <QuestionnaireChoice value="raised">Raised</QuestionnaireChoice>
                  <QuestionnaireChoice value="ground">In the ground</QuestionnaireChoice>
                </QuestionnaireChoices>
              </QuestionnaireItem>
              <QuestionnaireActions><QuestionnaireNext>Next</QuestionnaireNext><QuestionnaireSubmit>Save</QuestionnaireSubmit></QuestionnaireActions>
            </Questionnaire>
          </Section>
          <Section name="typeset" wide>
            <div data-md className="text-sm">
              <h2>Planting notes</h2>
              <p>Start <code>peas</code> indoors, then move them out.</p>
              <ul><li>Water in the morning</li><li>Mulch after rain</li></ul>
              <blockquote>Plant when the soil is warm.</blockquote>
              <table><thead><tr><th>Crop</th><th>Month</th></tr></thead><tbody><tr><td>Beans</td><td>May</td></tr></tbody></table>
            </div>
          </Section>
        </div>
      </main>
      <Toaster />
    </TooltipProvider>
  )
}

createRoot(document.getElementById("root")!).render(<Gallery />)
