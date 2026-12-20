// @duwop/app-shell: the one app shell every DUWOP app with pages runs (law: ICM app-baseline, 2026-11-30).
// Never edit this file in an app: set it through the props below, and reinstall to update. baseline-check.py reports an
// edited copy as `modified`, and on an app that has moved to the shell that holds its gate. Usage is in DUWOP's README.
import { LogOut, Menu, Settings, Shield, X } from "lucide-react";
import {
  Component,
  type ComponentType,
  type ErrorInfo,
  type MouseEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Anymouse } from "@/components/anymouse";
import { ModeToggle } from "@/components/mode-toggle";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Look } from "@/lib/theme";
import { cn } from "@/lib/utils";

// baseline-check.py reads this to tell an outdated copy from a modified one; bump it with every release of the shell.
export const SHELL_VERSION = "1.0.0";

export type ShellLinkProps = {
  href: string;
  className?: string;
  children?: ReactNode;
  title?: string;
  onClick?: () => void;
  "aria-current"?: "page";
  "aria-label"?: string;
  "data-tip"?: string;
};

export type ShellNavItem = {
  label: string;
  icon: ComponentType<{ className?: string }>;
  href: string;
  /** More hrefs that light this item too (its sub-pages: `["/requests"]` keeps Admin lit on /requests/12). */
  match?: string[];
  /** Sub-pages, shown under it in the sidebar and the More sheet. */
  children?: ShellNavItem[];
};

export type ShellUser = { name: string; detail?: string };

type Common = {
  brand: { name: ReactNode; mark?: ReactNode; label: string; href?: string };
  nav: ShellNavItem[];
  /** True when this href is the current page. Build it from the router, e.g. `activeFor(location.pathname)`. */
  isActive: (href: string) => boolean;
  /** The router's link, taking `href`: `({ href, ...p }) => <Link to={href} {...p} />`, defined once outside render.
   *  Leave out for plain anchors (hash routes like `#/cards`). */
  linkAs?: ComponentType<ShellLinkProps>;
  /** Go to a page from the account menu: the router's `navigate`. Default: `location.assign`. */
  navigate?: (href: string) => void;
  settingsHref?: string;
  adminHref?: string;
  /** Called with the whole look after a Sun / Moon click. Return a promise to have a failed save shown. */
  onLookChange?: (look: Look) => unknown;
  /** The app's own header tools (search etc.). On a phone they move into the More sheet. */
  tools?: ReactNode;
  /** `top` (default): pages in the top bar. `sidebar`: pages down the left (when they don't fit at 1280, or have sub-pages). */
  variant?: "top" | "sidebar";
  children?: ReactNode;
};

/** With accounts: Log out is always the last menu item. Without: a Settings button sits where the menu would. */
export type AppShellProps = Common &
  (
    | { user: ShellUser; canAdmin?: boolean; onSignOut: () => unknown }
    | { user?: undefined; canAdmin?: undefined; onSignOut?: undefined }
  );

// One form for both sides: no ?query, no trailing slash (but "/" and "#/" stay as they are).
const plainPath = (p: string) => p.replace(/\?.*$/, "").replace(/([^#/])\/+$/, "$1");

/** isActive from the current path (`location.pathname`, or `location.hash || "#/"` for hash routes): the home href
 *  (`/` or `#/`) only on itself, any other href on itself and on the pages below it. Queries and a trailing slash
 *  are ignored on both sides. */
export function activeFor(path: string) {
  const here = plainPath(path);
  return (href: string) => {
    const base = plainPath(href);
    return here === base || (!["", "/", "#", "#/"].includes(base) && here.startsWith(`${base}/`));
  };
}

const PHONE = "(max-width: 767.98px)";
const TABS = 4;

function useMedia(query: string) {
  return useSyncExternalStore(
    (cb) => {
      const m = matchMedia(query);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => matchMedia(query).matches,
    () => false,
  );
}

function PlainLink({ href, ...p }: ShellLinkProps) {
  return <a href={href} {...p} />;
}

function itemActive(item: ShellNavItem, isActive: (href: string) => boolean): boolean {
  return isActive(item.href) || !!item.match?.some(isActive) || !!item.children?.some((c) => itemActive(c, isActive));
}

class Boundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("app-shell: a part of the header failed; showing the plain header", error, info.componentStack);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

const target = "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";
const navLink = cn(
  "flex h-9 shrink-0 items-center gap-2 rounded-lg px-2.5 text-[13px] font-medium text-muted-foreground transition-colors motion-reduce:transition-none hover:bg-accent hover:text-foreground",
  target,
);
const navOn = "bg-accent text-foreground shadow-[inset_0_-2px_0_var(--primary)]";
// Icon-only pages: the name shows under the icon on hover and keyboard focus (title shows on neither focus nor touch).
// Drawn by ::after from data-tip, so it adds no text to the link; aria-label keeps the name to the label alone.
const tip =
  "after:pointer-events-none after:absolute after:top-full after:left-1/2 after:z-40 after:mt-1.5 after:hidden after:-translate-x-1/2 after:whitespace-nowrap after:rounded-md after:border after:bg-popover after:px-2 after:py-1 after:text-xs after:text-popover-foreground after:shadow-md after:content-[attr(data-tip)] hover:after:block focus-visible:after:block";

export function AppShell(props: AppShellProps) {
  const { brand, nav, tools, variant = "top", children, onLookChange, onSignOut } = props;
  // The tab bar and sidebar sit outside the header's error boundary, so a throwing isActive only unlights a page.
  const isActive = (href: string) => {
    try {
      return props.isActive(href);
    } catch (e) {
      console.error("app-shell: isActive threw; showing the page as not current", e);
      return false;
    }
  };
  const L = props.linkAs ?? PlainLink;
  const go = props.navigate ?? ((href: string) => window.location.assign(href));
  const settingsHref = props.settingsHref ?? "/settings";
  const adminHref = props.adminHref ?? "/admin";
  // squeezed = the window width the pages need even as icons; below it the top bar gives way to the phone tab bar,
  // so no page is ever clipped out of sight (tablets, narrowed windows).
  const [squeezed, setSqueezed] = useState(0);
  const phone = useMedia(PHONE) || squeezed > 0;
  // Touch sizes (44px) go with the tab bar, wherever it shows: phones, and tablets where the pages don't fit.
  const touch = phone ? "min-h-11" : undefined;
  const [notice, setNotice] = useState("");
  const [typing, setTyping] = useState(false);
  const moreRef = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const need = useRef(0);
  const [tight, setTight] = useState(false);
  const navKey = nav.map((i) => i.label).join("|");
  // biome-ignore lint/correctness/useExhaustiveDependencies: navKey is the trigger; a new page list is measured afresh.
  useLayoutEffect(() => {
    setTight(false);
    setSqueezed(0);
  }, [navKey]);

  useEffect(() => {
    if (!squeezed) return;
    const grow = () => window.innerWidth >= squeezed && setSqueezed(0);
    window.addEventListener("resize", grow);
    return () => window.removeEventListener("resize", grow);
  }, [squeezed]);

  // Top bar: when the labelled pages don't fit, show icons only (each name shows on hover and focus, and stays for screen
  // readers). When even the icons don't fit, the tab bar takes over. Labels come back once there's room for them.
  // biome-ignore lint/correctness/useExhaustiveDependencies: phone and variant swap the nav element navRef points at.
  useLayoutEffect(() => {
    const el = navRef.current;
    if (!el) return;
    const measure = () => {
      if (!tight && el.scrollWidth > el.clientWidth + 1) {
        need.current = el.scrollWidth;
        if (window.innerWidth >= 1280) console.warn("app-shell: the page names don't fit in the top bar at 1280 wide; use variant=\"sidebar\" (app-baseline)");
        setTight(true);
      } else if (tight && el.clientWidth >= need.current) setTight(false);
      else if (tight && el.scrollWidth > el.clientWidth + 1) {
        console.warn("app-shell: the pages don't fit in the top bar even as icons; showing the tab bar (or use variant=\"sidebar\")");
        setSqueezed(window.innerWidth + el.scrollWidth - el.clientWidth);
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [tight, phone, variant]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 8000);
    return () => clearTimeout(t);
  }, [notice]);

  // The on-screen keyboard: hide the tab bar while a field has focus, so it never sits over what's being typed.
  useEffect(() => {
    const field = (e: Event) => (e.target as Element | null)?.matches?.("input:not([type=checkbox],[type=radio],[type=button],[type=submit]),textarea,select,[contenteditable='true']") ?? false;
    const on = (e: FocusEvent) => setTyping(field(e));
    const off = () => setTyping(false);
    document.addEventListener("focusin", on);
    document.addEventListener("focusout", off);
    return () => {
      document.removeEventListener("focusin", on);
      document.removeEventListener("focusout", off);
    };
  }, []);

  useEffect(() => {
    if (typing && !document.activeElement?.matches?.("input,textarea,select,[contenteditable='true']")) setTyping(false);
  });

  // One save at a time, latest look wins: quick Sun, Moon clicks can't land on the server in the wrong order.
  const saves = useRef<{ busy: boolean; next: Look | null }>({ busy: false, next: null });
  const lookChanged = useCallback(
    (look: Look) => {
      const q = saves.current;
      q.next = look;
      if (q.busy) return;
      q.busy = true;
      const run = (): Promise<void> => {
        const l = q.next;
        q.next = null;
        if (!l) {
          q.busy = false;
          return Promise.resolve();
        }
        return Promise.resolve()
          .then(() => onLookChange?.(l))
          .catch(() => setNotice("The look changed on this device only: it couldn't be saved to your account."))
          .then(run);
      };
      void run();
    },
    [onLookChange],
  );

  const signOut = () => {
    Promise.resolve()
      .then(() => onSignOut?.())
      .catch(() => setNotice("Couldn't log out. Check the connection and try again."));
  };

  // The More sheet opens with show(), not showModal(): a modal dialog sits in the top layer and makes everything else
  // inert, so a tool's popover or select (portaled to <body>) would open underneath it, unclickable (Astra B04, seen in
  // DIBBS Watch). Instead the rest of the shell goes inert and the sheet draws its own backdrop; body portals stay live.
  const [moreOpen, setMoreOpen] = useState(false);
  const page = useRef<HTMLDivElement>(null);
  const openMore = () => {
    opener.current = document.activeElement as HTMLElement | null;
    moreRef.current?.show();
    setMoreOpen(true);
  };
  const closeMore = () => moreRef.current?.close();

  // Phone: the first pages are tabs; More holds the rest, plus the sub-pages of any tab (else they'd be unreachable).
  const tabs = nav.length > TABS ? nav.slice(0, TABS) : nav;
  const rest = [...tabs.filter((i) => i.children?.length), ...(nav.length > TABS ? nav.slice(TABS) : [])];
  const more = rest.length > 0 || (phone && !!tools);
  const moreLit = nav.slice(TABS).some((i) => itemActive(i, isActive));
  // A one-page app (a form, say) gets no tab bar: one tab is no navigation, and the brand already goes home.
  const bar = phone && (nav.length > 1 || more);

  const brandLink = (
    <L href={brand.href ?? nav[0]?.href ?? "/"} aria-label={`${brand.label} home`} className={cn("flex shrink-0 items-center gap-2.5 rounded-lg", phone && "min-h-11 min-w-11 justify-center", target)}>
      {brand.mark}
      <span className={cn("text-[15px] font-bold", brand.mark && "max-md:hidden")}>{brand.name}</span>
    </L>
  );

  // Plain anchors and plain text only: the logo, the router link or isActive may be what failed. A click still goes
  // through the app's `navigate` (a router's base path, e.g. "/team", isn't in the href), else a full page load.
  const plainGo = (e: MouseEvent<HTMLAnchorElement>) => {
    if (!props.navigate || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    const href = e.currentTarget.getAttribute("href") ?? "/";
    try {
      props.navigate(href);
    } catch (err) {
      console.error(err);
      window.location.assign(href);
    }
  };
  const fallbackHeader = (
    <header data-duwop-shell={SHELL_VERSION} className="sticky top-0 z-30 border-b bg-background">
      <div className="mx-auto flex h-14 max-w-[1800px] items-center gap-3 px-4 md:px-6">
        <a href={brand.href ?? nav[0]?.href ?? "/"} onClick={plainGo} aria-label={`${brand.label} home`} className={cn("text-[15px] font-bold", target)}>
          {brand.label}
        </a>
        <a href={nav[0]?.href ?? "/"} onClick={plainGo} className={navLink}>
          {nav[0]?.label ?? "Home"}
        </a>
        {props.user && (
          <button type="button" onClick={signOut} className={cn(navLink, "ml-auto", phone && "min-h-11")}>
            <LogOut className="size-4" aria-hidden /> Log out
          </button>
        )}
      </div>
    </header>
  );

  const initials = props.user ? (props.user.name.trim() || "?").split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase() : "";

  const header = (
    <header data-duwop-shell={SHELL_VERSION} className="sticky top-0 z-30 border-b bg-background">
      <div className="mx-auto flex h-14 max-w-[1800px] items-center gap-2 px-4 md:gap-4 md:px-6">
        {brandLink}
        {variant === "top" && !phone && (
          <nav ref={navRef} aria-label="Pages" className="flex min-w-0 flex-1 items-center gap-0.5 md:gap-1">
            {nav.map((item) => {
              const on = itemActive(item, isActive);
              const icons = tight;
              return (
                <L
                  key={item.href}
                  href={item.href}
                  aria-current={on ? "page" : undefined}
                  aria-label={icons ? item.label : undefined}
                  data-tip={icons ? item.label : undefined}
                  className={cn(navLink, "relative", icons && tip, on && navOn)}
                >
                  <item.icon className="size-4 shrink-0" aria-hidden />
                  <span className={icons ? "sr-only" : undefined}>{item.label}</span>
                </L>
              );
            })}
          </nav>
        )}
        {!phone && tools && <div className="flex min-w-0 items-center gap-2">{tools}</div>}
        <div className={cn("ml-auto flex shrink-0 items-center gap-1 md:gap-2", phone && "[&_button]:min-h-11 [&_button]:min-w-11")}>
          <Anymouse inHeader />
          <ModeToggle onChange={lookChanged} />
          {props.user ? (
            <DropdownMenu>
              <DropdownMenuTrigger aria-label="Account menu" className={cn("flex h-9 items-center gap-2 rounded-lg px-1.5 hover:bg-accent md:px-2", target)}>
                <span aria-hidden className="grid size-7 place-items-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground shadow-[0_0_14px_var(--glow)]">
                  {initials}
                </span>
                <span className={cn("max-w-40 truncate text-[13px]", phone && "hidden")}>{props.user.name}</span>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 motion-reduce:duration-0">
                <DropdownMenuGroup>
                  <DropdownMenuLabel>
                    {props.user.name}
                    {props.user.detail && <span className="block text-xs font-normal text-muted-foreground">{props.user.detail}</span>}
                  </DropdownMenuLabel>
                  <DropdownMenuItem onClick={() => go(settingsHref)} className={touch}>
                    <Settings /> Settings
                  </DropdownMenuItem>
                  {props.canAdmin && (
                    <DropdownMenuItem onClick={() => go(adminHref)} className={touch}>
                      <Shield /> Admin
                    </DropdownMenuItem>
                  )}
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={signOut} className={touch}>
                  <LogOut /> Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <L href={settingsHref} aria-label="Settings" title="Settings" className={cn("grid size-9 place-items-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground", phone && "size-11", target)}>
              <Settings className="size-4" aria-hidden />
            </L>
          )}
        </div>
      </div>
    </header>
  );

  const sideItem = (item: ShellNavItem, depth = 0): ReactNode => {
    const on = depth ? isActive(item.href) || !!item.match?.some(isActive) : itemActive(item, isActive);
    return (
      <li key={item.href}>
        <L href={item.href} aria-current={on ? "page" : undefined} className={cn(navLink, "w-full", depth && "pl-9 text-[12.5px]", on && "bg-accent text-foreground shadow-[inset_2px_0_0_var(--primary)]")}>
          {!depth && <item.icon className="size-4 shrink-0" aria-hidden />}
          {item.label}
        </L>
        {item.children && <ul className="mt-0.5 space-y-0.5">{item.children.map((c) => sideItem(c, depth + 1))}</ul>}
      </li>
    );
  };

  const sheetItem = (item: ShellNavItem, depth = 0): ReactNode => {
    const on = depth ? isActive(item.href) || !!item.match?.some(isActive) : itemActive(item, isActive);
    return (
      <li key={item.href}>
        <L href={item.href} onClick={closeMore} aria-current={on ? "page" : undefined} className={cn(navLink, "min-h-11 w-full text-sm", depth && "pl-10", on && navOn)}>
          {!depth && <item.icon className="size-4 shrink-0" aria-hidden />}
          {item.label}
        </L>
        {item.children && <ul>{item.children.map((c) => sheetItem(c, depth + 1))}</ul>}
      </li>
    );
  };

  const tab = "flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-lg px-1 text-[11px] font-medium text-muted-foreground";

  // While the sheet is up the page behind it takes no clicks, focus or reading (the sheet is inert-modal, see openMore).
  const sheetUp = moreOpen && phone && !!more;
  useEffect(() => {
    if (page.current) page.current.inert = sheetUp;
    if (moreOpen && !sheetUp) {
      // grew past phone width with the sheet open: the sheet and the More button unmounted, so focus goes to main
      setMoreOpen(false);
      if (document.activeElement === document.body) document.getElementById("app-main")?.focus();
    }
  }, [moreOpen, sheetUp]);
  // Keys while the sheet is up. Escape closes it when focus is in it or nowhere (body), not when it came from a tool's
  // popover portaled outside the sheet: that Escape closes only the popover. Tab wraps inside the sheet (show() has no
  // focus trap of its own); keys from a portaled popover are left to it.
  useEffect(() => {
    if (!sheetUp) return;
    const keys = (e: KeyboardEvent) => {
      const sheet = moreRef.current;
      const t = e.target as Node | null;
      if (!sheet || e.defaultPrevented) return;
      const loose = t === document.body || t === document.documentElement;
      if (e.key === "Escape" && (loose || sheet.contains(t))) {
        e.preventDefault();
        sheet.close();
      } else if (e.key === "Tab" && (loose || sheet.contains(t))) {
        const all = [...sheet.querySelectorAll<HTMLElement>("a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex='-1'])")];
        const first = all[0];
        const last = all[all.length - 1];
        const to = loose ? (e.shiftKey ? last : first) : e.shiftKey && t === first ? last : !e.shiftKey && t === last ? first : null;
        if (to) {
          e.preventDefault();
          to.focus();
        }
      }
    };
    document.addEventListener("keydown", keys);
    return () => document.removeEventListener("keydown", keys);
  }, [sheetUp]);

  return (
    <div className="min-h-dvh">
      <div ref={page} className="contents">
      {/* biome-ignore lint/a11y/useValidAnchor: a skip link; the href is the no-JS path, the click keeps hash routers still. */}
      <a
        href="#app-main"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("app-main")?.focus();
        }}
        className="sr-only z-50 rounded-lg bg-background px-3 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
        Skip to content
      </a>
      <Boundary fallback={fallbackHeader}>{header}</Boundary>
      {notice && (
        <div role="alert" className="sticky top-14 z-20 flex items-center gap-3 border-b bg-destructive/10 px-4 py-2 text-sm text-foreground md:px-6">
          <span className="min-w-0 flex-1">{notice}</span>
          <button type="button" onClick={() => setNotice("")} aria-label="Dismiss" className={cn("grid size-9 shrink-0 place-items-center rounded-lg hover:bg-accent", phone && "size-11", target)}>
            <X className="size-4" aria-hidden />
          </button>
        </div>
      )}
      <div className="mx-auto flex max-w-[1800px]">
        {variant === "sidebar" && !phone && (
          <nav data-duwop-shell-nav="" aria-label="Pages" className="sticky top-14 h-[calc(100dvh-3.5rem)] w-56 shrink-0 overflow-y-auto border-r p-3">
            <ul className="space-y-0.5">{nav.map((i) => sideItem(i))}</ul>
          </nav>
        )}
        <main id="app-main" tabIndex={-1} className={cn("min-w-0 flex-1 px-4 py-5 outline-none md:px-6", bar && "pb-[calc(5.5rem+env(safe-area-inset-bottom))]")}>
          {children}
        </main>
      </div>
      {bar && !typing && (
        <nav data-duwop-shell-nav="" aria-label="Tab bar" className="fixed inset-x-0 bottom-0 z-30 border-t bg-background pb-[env(safe-area-inset-bottom)]">
          <ul className="flex gap-1 px-2 py-1">
            {tabs.map((item) => {
              const on = itemActive(item, isActive);
              return (
                <li key={item.href} className="flex min-w-0 flex-1">
                  <L href={item.href} aria-current={on ? "page" : undefined} className={cn(tab, target, on && "text-foreground [&>svg]:text-primary")}>
                    <item.icon className="size-5" aria-hidden />
                    <span className="w-full truncate text-center">{item.label}</span>
                  </L>
                </li>
              );
            })}
            {more && (
              <li className="flex min-w-0 flex-1">
                <button type="button" onClick={openMore} aria-haspopup="dialog" aria-current={moreLit || undefined} className={cn(tab, target, moreLit && "text-foreground [&>svg]:text-primary")}>
                  <Menu className="size-5" aria-hidden />
                  <span>More</span>
                </button>
              </li>
            )}
          </ul>
        </nav>
      )}
      </div>
      {sheetUp && (
        // The sheet's backdrop: a tap outside closes it. Keyboard users close it with Escape or the Close button.
        // biome-ignore lint/a11y/noStaticElementInteractions: a backdrop, not a control; Close and Escape are the keyboard way.
        // biome-ignore lint/a11y/useKeyWithClickEvents: as above.
        <div aria-hidden onClick={closeMore} className="fixed inset-0 z-40 bg-black/50" />
      )}
      {phone && more && (
        // Focus goes back to More on close. Escape and Tab: see the keys effect above. No aria-modal: the page behind is
        // inert already, and aria-modal would hide a tool's popover (portaled to <body>) from screen readers.
        <dialog
          ref={moreRef}
          data-duwop-shell-nav=""
          aria-label="More"
          onClose={() => {
            setMoreOpen(false);
            if (page.current) page.current.inert = false; // now, not after the render: inert things can't take focus
            opener.current?.focus();
          }}
          className="fixed inset-x-0 top-auto bottom-0 z-40 m-0 max-h-[80dvh] w-full max-w-none overflow-y-auto rounded-t-2xl border bg-popover p-0 text-popover-foreground"
        >
          <div className="p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          <div className="mb-1 flex items-center justify-between pl-2">
            <span className="text-sm font-semibold">More</span>
            <button type="button" onClick={closeMore} aria-label="Close" className={cn("grid size-11 place-items-center rounded-lg hover:bg-accent", target)}>
              <X className="size-4" aria-hidden />
            </button>
          </div>
          {rest.length > 0 && (
            <nav aria-label="More pages">
              <ul className="space-y-0.5">{rest.map((i) => sheetItem(i))}</ul>
            </nav>
          )}
          {tools && (
            <div className="mt-3 border-t pt-3">
              <Boundary fallback={<p className="px-2 text-sm text-muted-foreground">These tools didn't load.</p>}>{tools}</Boundary>
            </div>
          )}
          </div>
        </dialog>
      )}
    </div>
  );
}
