// @duwop/app-sidebar: the left sidebar for an app's pages, settings and options, on shadcn's Sidebar. It folds to icons
// (Ctrl/Cmd+B or the button), becomes a sheet on phones, and keeps its open state in a cookie. Set it through its props.
import type { ComponentType, ReactNode } from "react"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { Separator } from "@/components/ui/separator"

export type AppSidebarItem = {
  label: string
  href: string
  icon?: ComponentType<{ className?: string }>
  /** A count or short word at the right, e.g. 3 unread. */
  badge?: ReactNode
  /** Sub-pages, shown under it. */
  children?: AppSidebarItem[]
}
export type AppSidebarGroup = { label?: string; items: AppSidebarItem[] }
export type AppSidebarLinkProps = { href: string; className?: string; children?: ReactNode }

export type AppSidebarProps = {
  brand: { name: ReactNode; mark?: ReactNode; href?: string }
  groups: AppSidebarGroup[]
  /** True when this href is the current page. */
  isActive: (href: string) => boolean
  /** The router's link, taking `href`, defined once outside render. Leave out for plain anchors. */
  linkAs?: ComponentType<AppSidebarLinkProps>
  /** Items pinned to the bottom (Settings, Help); same shape as a group's items. */
  footer?: AppSidebarItem[]
  /** The page's own header tools, right of the fold button. */
  header?: ReactNode
  defaultOpen?: boolean
  children?: ReactNode
}

export function AppSidebar({ brand, groups, isActive, linkAs, footer = [], header, defaultOpen = true, children }: AppSidebarProps) {
  const L: ComponentType<AppSidebarLinkProps> = linkAs ?? (({ href, ...p }) => <a href={href} {...p} />)
  const item = (i: AppSidebarItem) => (
    <SidebarMenuItem key={i.href}>
      <SidebarMenuButton isActive={isActive(i.href)} tooltip={i.label} render={<L href={i.href} />}>
        {i.icon && <i.icon />}
        <span>{i.label}</span>
      </SidebarMenuButton>
      {i.badge != null && <SidebarMenuBadge>{i.badge}</SidebarMenuBadge>}
      {i.children && i.children.length > 0 && (
        <SidebarMenuSub>
          {i.children.map((c) => (
            <SidebarMenuSubItem key={c.href}>
              <SidebarMenuSubButton isActive={isActive(c.href)} render={<L href={c.href} />}>
                <span>{c.label}</span>
              </SidebarMenuSubButton>
            </SidebarMenuSubItem>
          ))}
        </SidebarMenuSub>
      )}
    </SidebarMenuItem>
  )

  return (
    <SidebarProvider defaultOpen={defaultOpen} data-duwop-block="app-sidebar">
      <Sidebar collapsible="icon">
        <SidebarHeader>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton size="lg" tooltip={typeof brand.name === "string" ? brand.name : undefined} render={<L href={brand.href ?? "/"} />}>
                {brand.mark && <span className="grid size-8 shrink-0 place-items-center">{brand.mark}</span>}
                <span className="truncate font-semibold">{brand.name}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>
        <SidebarContent>
          {groups.map((g, n) => (
            <SidebarGroup key={g.label ?? n}>
              {g.label && <SidebarGroupLabel>{g.label}</SidebarGroupLabel>}
              <SidebarGroupContent>
                <SidebarMenu>{g.items.map(item)}</SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
        </SidebarContent>
        {footer.length > 0 && (
          <SidebarFooter>
            <SidebarMenu>{footer.map(item)}</SidebarMenu>
          </SidebarFooter>
        )}
        <SidebarRail />
      </Sidebar>
      <SidebarInset>
        <header className="flex h-12 shrink-0 items-center gap-2 border-b px-3">
          <SidebarTrigger />
          {header && (
            <>
              <Separator orientation="vertical" className="h-4" />
              <div className="flex min-w-0 flex-1 items-center gap-2">{header}</div>
            </>
          )}
        </header>
        <div className="min-w-0 flex-1">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  )
}
