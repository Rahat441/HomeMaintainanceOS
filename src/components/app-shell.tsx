"use client";

import {
  Boxes,
  CalendarCheck,
  Ellipsis,
  FileText,
  Hammer,
  House,
  LayoutDashboard,
  Plus,
  Search,
  Users,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { cx } from "@/components/ui";

type NavItem = { href: string; label: string; short?: string; icon: LucideIcon };

const navSections: { title?: string; items: NavItem[] }[] = [
  {
    items: [
      { href: "/", label: "Dashboard", short: "Home", icon: LayoutDashboard },
      { href: "/maintenance", label: "Maintenance", short: "Tasks", icon: CalendarCheck },
      { href: "/repairs", label: "Repairs", icon: Hammer },
    ],
  },
  {
    title: "Assets",
    items: [
      { href: "/equipment", label: "Equipment", icon: Boxes },
      { href: "/house-components", label: "House components", icon: House },
    ],
  },
  {
    title: "Records",
    items: [
      { href: "/documents", label: "Documents", icon: FileText },
      { href: "/providers", label: "Providers", icon: Users },
    ],
  },
];

const allItems = navSections.flatMap((s) => s.items);
const mobileTabs = ["/", "/maintenance", "/equipment", "/repairs"].map((href) => allItems.find((i) => i.href === href)!);
const mobileMore = allItems.filter((i) => !mobileTabs.includes(i));

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

/** Closes a popover on outside click, Escape, or navigation. */
function usePopover() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    function onPointer(event: PointerEvent) {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return { open, setOpen, ref };
}

export function Sidebar({
  houseName,
  overdueCount,
  openRepairs,
}: Readonly<{ houseName: string | null; overdueCount: number; openRepairs: number }>) {
  const pathname = usePathname();
  const more = usePopover();
  const badges: Record<string, { count: number; tone: "danger" | "warn" }> = {
    "/maintenance": { count: overdueCount, tone: "danger" },
    "/repairs": { count: openRepairs, tone: "warn" },
  };

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-line bg-canvas lg:flex">
        <div className="flex h-14 items-center gap-2.5 border-b border-line px-5">
          <span className="grid size-7 place-items-center rounded-lg bg-accent text-canvas">
            <House className="size-4" strokeWidth={2.5} />
          </span>
          <div className="min-w-0 leading-tight">
            <div className="text-sm font-semibold text-fg">HomeOS</div>
            {houseName && <div className="truncate text-[11px] text-muted">{houseName}</div>}
          </div>
        </div>

        <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
          {navSections.map((section, i) => (
            <div key={section.title ?? i}>
              {section.title && <p className="mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted/70">{section.title}</p>}
              <ul className="space-y-0.5">
                {section.items.map((item) => {
                  const active = isActive(pathname, item.href);
                  const badge = badges[item.href];
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        className={cx(
                          "flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-sm transition-colors",
                          active ? "bg-surface-2 font-medium text-fg" : "text-fg-soft hover:bg-surface hover:text-fg",
                        )}
                      >
                        <item.icon className={cx("size-4", active ? "text-accent" : "text-muted")} />
                        <span className="flex-1">{item.label}</span>
                        {badge && badge.count > 0 && (
                          <span
                            className={cx(
                              "rounded-full px-1.5 text-[11px] font-semibold tabular-nums",
                              badge.tone === "danger" ? "bg-danger/15 text-danger" : "bg-warn/15 text-warn",
                            )}
                          >
                            {badge.count}
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </aside>

      {/* Mobile bottom tabs */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-canvas/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        <ul className="grid grid-cols-5">
          {mobileTabs.map((item) => {
            const active = isActive(pathname, item.href);
            const badge = badges[item.href];
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cx("relative flex flex-col items-center gap-1 py-2.5 text-[11px]", active ? "text-fg" : "text-muted")}
                >
                  <item.icon className={cx("size-5", active && "text-accent")} />
                  {item.short ?? item.label}
                  {badge && badge.count > 0 && (
                    <span className={cx("absolute top-1.5 left-1/2 ml-2 size-2 rounded-full", badge.tone === "danger" ? "bg-danger" : "bg-warn")} />
                  )}
                </Link>
              </li>
            );
          })}
          <li>
            <div ref={more.ref} className="relative">
              <button
                type="button"
                onClick={() => more.setOpen((v) => !v)}
                aria-expanded={more.open}
                className={cx(
                  "flex w-full flex-col items-center gap-1 py-2.5 text-[11px]",
                  mobileMore.some((i) => isActive(pathname, i.href)) ? "text-fg" : "text-muted",
                )}
              >
                <Ellipsis className="size-5" />
                More
              </button>
              {more.open && (
                <div className="absolute right-2 bottom-full mb-2 w-52 rounded-xl border border-line-strong bg-surface-2 p-1 shadow-xl shadow-black/50">
                  {mobileMore.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cx(
                        "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors hover:bg-surface-3",
                        isActive(pathname, item.href) ? "text-fg" : "text-fg-soft",
                      )}
                    >
                      <item.icon className="size-4 text-muted" />
                      {item.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </li>
        </ul>
      </nav>
    </>
  );
}

export function TopBar() {
  const router = useRouter();
  const pathname = usePathname();
  const inputRef = useRef<HTMLInputElement>(null);

  // "/" focuses search, like most productivity apps.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement;
      if (event.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) && !target.isContentEditable) {
        event.preventDefault();
        inputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-line bg-canvas/85 px-4 backdrop-blur sm:px-6 lg:px-8">
      <Link href="/" className="mr-1 grid size-7 shrink-0 place-items-center rounded-lg bg-accent text-canvas lg:hidden" aria-label="HomeOS home">
        <House className="size-4" strokeWidth={2.5} />
      </Link>

      <form
        role="search"
        className="relative max-w-md flex-1"
        onSubmit={(event) => {
          event.preventDefault();
          const q = new FormData(event.currentTarget).get("q")?.toString().trim();
          if (q) router.push(`/search?q=${encodeURIComponent(q)}`);
        }}
      >
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
        <input
          key={pathname}
          ref={inputRef}
          name="q"
          type="search"
          aria-label="Search"
          placeholder="Search everything…"
          className="w-full rounded-lg border border-line bg-surface py-1.5 pr-10 pl-9 text-sm text-fg outline-none transition placeholder:text-muted focus:border-line-strong focus:bg-surface-2"
        />
        <kbd className="pointer-events-none absolute top-1/2 right-2.5 hidden -translate-y-1/2 rounded border border-line-strong px-1.5 text-[10px] text-muted sm:block">/</kbd>
      </form>

      <div className="ml-auto">
        <AddMenu />
      </div>
    </div>
  );
}

function AddMenu() {
  const { open, setOpen, ref } = usePopover();

  const items = [
    { href: "/maintenance?new=1", label: "Maintenance task", icon: CalendarCheck },
    { href: "/repairs?new=1", label: "Repair", icon: Hammer },
    { href: "/equipment?new=1", label: "Equipment", icon: Boxes },
    { href: "/house-components?new=1", label: "House component", icon: House },
    { href: "/documents?new=1", label: "Document", icon: FileText },
    { href: "/providers?new=1", label: "Provider", icon: Users },
  ];

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-sm font-medium text-canvas transition-colors hover:bg-accent/85"
      >
        <Plus className="size-4" strokeWidth={2.5} />
        <span className="hidden sm:inline">New</span>
      </button>
      {open && (
        <div role="menu" className="absolute right-0 mt-2 w-52 overflow-hidden rounded-xl border border-line-strong bg-surface-2 p-1 shadow-xl shadow-black/50">
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              role="menuitem"
              className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-fg-soft transition-colors hover:bg-surface-3 hover:text-fg"
            >
              <item.icon className="size-4 text-muted" />
              {item.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
