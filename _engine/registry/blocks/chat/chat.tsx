// @duwop/chat: an agent chat on the DUWOP parts. P9's chat rebuilt where it hand-rolled a part (the map is in the
// design-suite project, phase 5): replies are Markdown rendered as React, fenced code is a CodeBlock (Shiki loads only
// when one appears), attachments are Attachments, notices are Markers, the working line is TurnStatus, tool steps are a
// StepGroup, asks are AskCards, and the thread is a MessageScroller with a jump-to-latest button. The app owns the data
// and passes messages in; every callback is optional so a read-only thread works too.
import { type ReactNode, useMemo, useRef, useState } from "react"
import Markdown, { type Components } from "react-markdown"
import remarkGfm from "remark-gfm"
import { FileTextIcon, ImageIcon, PaperclipIcon, XIcon } from "lucide-react"
import { AskCard } from "@/components/ui/ask-card"
import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentTitle,
} from "@/components/ui/attachment"
import { Bubble, BubbleContent } from "@/components/ui/bubble"
import { Button } from "@/components/ui/button"
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockLine,
  CodeBlockTitle,
} from "@/components/ui/code-block"
import { Command, CommandItem, CommandList, CommandShortcut } from "@/components/ui/command"
import { Composer } from "@/components/ui/composer"
import { Marker, MarkerContent } from "@/components/ui/marker"
import { Message, MessageContent, MessageGroup, MessageHeader } from "@/components/ui/message"
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/message-scroller"
import type { Activity } from "@/components/ui/status-glyph"
import { type Step, StepGroup } from "@/components/ui/tool-steps"
import { TurnStatus } from "@/components/ui/turn-status"
import { useHighlightedCode } from "@/hooks/use-highlighted-code"
import { cn } from "@/lib/utils"

export type ChatFile = { name: string; detail?: string; image?: string; state?: "uploading" | "error" | "done" }
export type ChatPart =
  | { type: "text"; text: string }
  | { type: "steps"; steps: Step[]; summary?: string }
  | { type: "ask"; question: string; options?: string[]; eyebrow?: string; answer?: string }
  | { type: "files"; files: ChatFile[] }
export type ChatMessage =
  | { id: string; role: "user" | "assistant"; author?: string; at?: number; parts: ChatPart[] }
  | { id: string; role: "notice"; text: string; tone?: "info" | "warn" | "error"; action?: ReactNode }
export type ChatCommand = { name: string; hint?: string }

export type ChatProps = {
  messages: ChatMessage[]
  /** The agent is working: shows the TurnStatus line and turns Send into Stop. */
  running?: { activity?: Activity; label?: string; since?: number; tokens?: number }
  onSend?: (text: string, files: File[]) => unknown
  onStop?: () => void
  onAnswer?: (messageId: string, option: string) => void
  /** Shown above the first message, e.g. a "Show earlier" button. */
  head?: ReactNode
  /** Shown when there are no messages. */
  empty?: ReactNode
  /** Slash commands: typing "/" lists them above the composer. */
  commands?: ChatCommand[]
  /** Under the text box, right side (a ModelMenu, a context ring). */
  tools?: ReactNode
  placeholder?: string
  className?: string
}

const time = (at?: number) => (at ? new Date(at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : null)

/** A fenced code block: Shiki colours (loaded on first use), the language and a Copy button. */
export function ChatCode({ code, language }: { code: string; language: string }) {
  const lines = useHighlightedCode(code, language)
  return (
    <CodeBlock className="my-3">
      <CodeBlockHeader>
        <CodeBlockTitle>{language}</CodeBlockTitle>
        <CodeBlockActions>
          <CodeBlockCopyButton value={code} />
        </CodeBlockActions>
      </CodeBlockHeader>
      <CodeBlockContent>
        {lines.map((l, n) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: lines have no identity but their place
          <CodeBlockLine key={n}>{l}</CodeBlockLine>
        ))}
      </CodeBlockContent>
    </CodeBlock>
  )
}

type Hast = { value?: string; children?: Hast[]; properties?: { className?: string[] } }
const md: Components = {
  pre({ node }) {
    const code = (node as Hast | undefined)?.children?.[0]
    const language = code?.properties?.className?.[0]?.replace(/^language-/, "") ?? "text"
    const text = code?.children?.map((c) => c.value ?? "").join("") ?? ""
    return <ChatCode code={text.replace(/\n$/, "")} language={language} />
  },
  a: ({ node: _, ...p }) => <a {...p} target="_blank" rel="noreferrer" />,
}

/** Markdown as React, styled by Typeset (data-md). */
export function ChatMarkdown({ text, className }: { text: string; className?: string }) {
  return (
    <div data-md="" className={cn("min-w-0", className)}>
      <Markdown remarkPlugins={[remarkGfm]} components={md}>
        {text}
      </Markdown>
    </div>
  )
}

function Files({ files, onRemove }: { files: ChatFile[]; onRemove?: (n: number) => void }) {
  return (
    <AttachmentGroup>
      {files.map((f, n) => (
        <Attachment key={`${f.name}-${n}`} size="sm" state={f.state ?? "done"}>
          <AttachmentMedia variant={f.image ? "image" : "icon"}>
            {f.image ? <img src={f.image} alt="" /> : /\.(png|jpe?g|gif|webp)$/i.test(f.name) ? <ImageIcon /> : <FileTextIcon />}
          </AttachmentMedia>
          <AttachmentContent>
            <AttachmentTitle>{f.name}</AttachmentTitle>
            {f.detail && <AttachmentDescription>{f.detail}</AttachmentDescription>}
          </AttachmentContent>
          {onRemove && (
            <AttachmentActions>
              <AttachmentAction aria-label={`Remove ${f.name}`} onClick={() => onRemove(n)}>
                <XIcon />
              </AttachmentAction>
            </AttachmentActions>
          )}
        </Attachment>
      ))}
    </AttachmentGroup>
  )
}

function Parts({ m, onAnswer }: { m: Extract<ChatMessage, { parts: ChatPart[] }>; onAnswer?: ChatProps["onAnswer"] }) {
  return m.parts.map((p, n) => {
    const key = `${m.id}-${n}`
    if (p.type === "text") return m.role === "user" ? <p key={key} className="whitespace-pre-wrap">{p.text}</p> : <ChatMarkdown key={key} text={p.text} />
    if (p.type === "steps") return <StepGroup key={key} steps={p.steps} summary={p.summary} />
    if (p.type === "files") return <Files key={key} files={p.files} />
    if (p.answer)
      return (
        <Marker key={key} variant="border">
          <MarkerContent>
            {p.question} <span className="font-medium text-foreground">{p.answer}</span>
          </MarkerContent>
        </Marker>
      )
    return <AskCard key={key} question={p.question} options={p.options} eyebrow={p.eyebrow} onAnswer={onAnswer && ((o) => onAnswer(m.id, o))} />
  })
}

function Row({ m, onAnswer }: { m: ChatMessage; onAnswer?: ChatProps["onAnswer"] }) {
  if (m.role === "notice")
    return (
      <Marker variant="separator" role={m.tone === "error" ? "alert" : "status"} className={cn("justify-center", m.tone === "warn" && "text-amber-500", m.tone === "error" && "text-destructive")}>
        <MarkerContent className="flex items-center gap-2">
          {m.text}
          {m.action}
        </MarkerContent>
      </Marker>
    )
  const at = time(m.at)
  if (m.role === "user") {
    const text = m.parts.filter((p) => p.type !== "files")
    const files = m.parts.filter((p) => p.type === "files")
    return (
      <Message align="end">
        <MessageContent className="items-end">
          {files.length > 0 && <Parts m={{ ...m, parts: files }} />}
          {text.length > 0 && (
            <Bubble>
              <BubbleContent>
                <Parts m={{ ...m, parts: text }} />
              </BubbleContent>
            </Bubble>
          )}
          {at && <span className="px-1 text-xs text-muted-foreground">{at}</span>}
        </MessageContent>
      </Message>
    )
  }
  return (
    <Message>
      <MessageContent className="w-full gap-2">
        {(m.author || at) && (
          <MessageHeader className="gap-2">
            {m.author && <span className="font-medium text-foreground">{m.author}</span>}
            {at && <span>{at}</span>}
          </MessageHeader>
        )}
        <Parts m={m} onAnswer={onAnswer} />
      </MessageContent>
    </Message>
  )
}

export function Chat({ messages, running, onSend, onStop, onAnswer, head, empty, commands = [], tools, placeholder = "Message", className }: ChatProps) {
  const [text, setText] = useState("")
  const [files, setFiles] = useState<File[]>([])
  const picker = useRef<HTMLInputElement>(null)
  const slash = text.startsWith("/") && !text.includes(" ") ? commands.filter((c) => c.name.startsWith(text.slice(1))) : []
  const pending = useMemo(() => files.map((f) => ({ name: f.name, detail: `${Math.max(1, Math.round(f.size / 1024))} KB` })), [files])

  const send = (value: string) => {
    if (!value.trim() && files.length === 0) return
    onSend?.(value, files)
    setText("")
    setFiles([])
  }

  return (
    <div data-duwop-block="chat" className={cn("flex h-full min-h-0 flex-col", className)}>
      <MessageScrollerProvider>
        <MessageScroller className="min-h-0 flex-1">
          <MessageScrollerViewport>
            <MessageScrollerContent className="mx-auto w-full max-w-3xl gap-6 px-4 py-6">
              {head}
              {messages.length === 0 && empty}
              <MessageGroup className="gap-6">
                {messages.map((m) => (
                  <MessageScrollerItem key={m.id} messageId={m.id} scrollAnchor={m.role === "user"}>
                    <Row m={m} onAnswer={onAnswer} />
                  </MessageScrollerItem>
                ))}
              </MessageGroup>
              {running && <TurnStatus activity={running.activity ?? "thinking"} label={running.label} since={running.since} tokens={running.tokens} />}
            </MessageScrollerContent>
          </MessageScrollerViewport>
          <MessageScrollerButton />
        </MessageScroller>
      </MessageScrollerProvider>
      {onSend && (
        <div className="relative mx-auto w-full max-w-3xl px-4 pb-4">
          {slash.length > 0 && (
            <Command className="absolute inset-x-4 bottom-full mb-2 h-auto rounded-xl border bg-popover shadow-md">
              <CommandList>
                {slash.map((c) => (
                  <CommandItem key={c.name} value={c.name} onSelect={() => setText(`/${c.name} `)}>
                    /{c.name}
                    {c.hint && <CommandShortcut>{c.hint}</CommandShortcut>}
                  </CommandItem>
                ))}
              </CommandList>
            </Command>
          )}
          <input ref={picker} type="file" multiple hidden onChange={(e) => setFiles((was) => [...was, ...Array.from(e.target.files ?? [])])} />
          <Composer
            value={text}
            onValueChange={setText}
            onSubmit={send}
            onStop={onStop}
            running={!!running}
            placeholder={placeholder}
            canSubmit={!!text.trim() || files.length > 0}
            above={pending.length > 0 ? <Files files={pending} onRemove={(n) => setFiles((was) => was.filter((_, i) => i !== n))} /> : undefined}
            leading={
              <Button type="button" variant="ghost" size="icon-sm" aria-label="Attach files" onClick={() => picker.current?.click()}>
                <PaperclipIcon />
              </Button>
            }
            trailing={tools}
          />
        </div>
      )}
    </div>
  )
}
