import type { EquipmentCondition, RepairStatus } from "@prisma/client";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";

import { conditionLabels, dueState, lifespanUsed, relativeDue, repairStatusLabels } from "@/lib/format";

export function cx(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

/* ---------- Buttons ---------- */

const buttonBase =
  "inline-flex items-center justify-center gap-2 rounded-lg text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50";

export const buttonStyles = {
  primary: cx(buttonBase, "bg-accent px-3.5 py-2 text-canvas hover:bg-accent/85"),
  secondary: cx(buttonBase, "border border-line-strong bg-surface-2 px-3.5 py-2 text-fg hover:bg-surface-3"),
  ghost: cx(buttonBase, "px-2.5 py-1.5 text-fg-soft hover:bg-surface-2 hover:text-fg"),
};

/* ---------- Layout ---------- */

export function PageHeader({
  title,
  description,
  eyebrow,
  actions,
  back,
}: Readonly<{
  title: React.ReactNode;
  description?: React.ReactNode;
  eyebrow?: React.ReactNode;
  actions?: React.ReactNode;
  back?: { href: string; label: string };
}>) {
  return (
    <header className="mb-8">
      {back && (
        <Link href={back.href} className="mb-4 inline-flex items-center gap-1 text-sm text-muted transition-colors hover:text-fg">
          ← {back.label}
        </Link>
      )}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          {eyebrow && <div className="mb-2 text-xs font-medium uppercase tracking-[0.14em] text-muted">{eyebrow}</div>}
          <h1 className="text-2xl font-semibold tracking-tight text-fg sm:text-[28px]">{title}</h1>
          {description && <p className="mt-1.5 max-w-2xl text-sm text-muted">{description}</p>}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}

export function Card({
  children,
  className,
  title,
  action,
  description,
}: Readonly<{
  children: React.ReactNode;
  className?: string;
  title?: React.ReactNode;
  action?: React.ReactNode;
  description?: React.ReactNode;
}>) {
  return (
    <section className={cx("rounded-xl border border-line bg-surface", className)}>
      {(title || action) && (
        <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-3.5">
          <div>
            {title && <h2 className="text-sm font-semibold text-fg">{title}</h2>}
            {description && <p className="mt-0.5 text-xs text-muted">{description}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function StatCard({
  label,
  value,
  icon: Icon,
  tone = "neutral",
  href,
  hint,
}: Readonly<{
  label: string;
  value: React.ReactNode;
  icon: LucideIcon;
  tone?: Tone;
  href?: string;
  hint?: string;
}>) {
  const body = (
    <div className="flex h-full flex-col justify-between gap-4 rounded-xl border border-line bg-surface p-4 transition-colors group-hover:border-line-strong group-hover:bg-surface-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted">{label}</span>
        <span className={cx("grid size-7 place-items-center rounded-md", toneIconBg[tone])}>
          <Icon className="size-3.5" />
        </span>
      </div>
      <div>
        <div className="text-2xl font-semibold tabular-nums tracking-tight text-fg">{value}</div>
        {hint && <div className="mt-0.5 text-xs text-muted">{hint}</div>}
      </div>
    </div>
  );

  return href ? (
    <Link href={href} className="group block">
      {body}
    </Link>
  ) : (
    <div className="group">{body}</div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  compact,
}: Readonly<{ icon: LucideIcon; title: string; description?: string; action?: React.ReactNode; compact?: boolean }>) {
  return (
    <div className={cx("flex flex-col items-center text-center", compact ? "px-4 py-8" : "rounded-xl border border-dashed border-line-strong px-6 py-14")}>
      <span className="grid size-10 place-items-center rounded-full bg-surface-2 text-muted">
        <Icon className="size-4.5" />
      </span>
      <p className="mt-3 text-sm font-medium text-fg">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/* ---------- Badges ---------- */

export type Tone = "neutral" | "accent" | "ok" | "warn" | "danger";

const toneBadge: Record<Tone, string> = {
  neutral: "bg-surface-3 text-fg-soft ring-line-strong",
  accent: "bg-accent/10 text-accent ring-accent/25",
  ok: "bg-ok/10 text-ok ring-ok/25",
  warn: "bg-warn/10 text-warn ring-warn/25",
  danger: "bg-danger/10 text-danger ring-danger/25",
};

const toneIconBg: Record<Tone, string> = {
  neutral: "bg-surface-3 text-fg-soft",
  accent: "bg-accent/12 text-accent",
  ok: "bg-ok/12 text-ok",
  warn: "bg-warn/12 text-warn",
  danger: "bg-danger/12 text-danger",
};

export function Badge({ tone = "neutral", children, dot }: Readonly<{ tone?: Tone; children: React.ReactNode; dot?: boolean }>) {
  return (
    <span className={cx("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset", toneBadge[tone])}>
      {dot && <span className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

const conditionTone: Record<EquipmentCondition, Tone> = {
  EXCELLENT: "ok",
  GOOD: "accent",
  FAIR: "warn",
  NEEDS_ATTENTION: "danger",
  RETIRED: "neutral",
};

export function ConditionBadge({ condition }: Readonly<{ condition: EquipmentCondition }>) {
  return (
    <Badge tone={conditionTone[condition]} dot>
      {conditionLabels[condition]}
    </Badge>
  );
}

export const repairStatusTone: Record<RepairStatus, Tone> = {
  REPORTED: "warn",
  IN_PROGRESS: "accent",
  COMPLETED: "ok",
  CANCELLED: "neutral",
};

export function RepairStatusBadge({ status }: Readonly<{ status: RepairStatus }>) {
  return (
    <Badge tone={repairStatusTone[status]} dot>
      {repairStatusLabels[status]}
    </Badge>
  );
}

export function DueBadge({ date }: Readonly<{ date: Date | null | undefined }>) {
  const state = dueState(date);
  if (!date || state === "none") return <Badge>No schedule</Badge>;
  const tone: Tone = state === "overdue" ? "danger" : state === "soon" ? "warn" : "neutral";
  return <Badge tone={tone}>{relativeDue(date)}</Badge>;
}

/* ---------- Lifespan ---------- */

export function LifespanBar({
  start,
  lifespanMonths,
  showLabel = true,
}: Readonly<{ start: Date | null | undefined; lifespanMonths: number | null | undefined; showLabel?: boolean }>) {
  const used = lifespanUsed(start, lifespanMonths);
  if (used === null) {
    return showLabel ? <p className="text-xs text-muted">Lifespan unknown</p> : null;
  }

  const pct = Math.min(100, Math.round(used * 100));
  const color = used >= 1 ? "bg-danger" : used >= 0.75 ? "bg-warn" : "bg-ok";

  return (
    <div>
      {showLabel && (
        <div className="mb-1.5 flex justify-between text-xs">
          <span className="text-muted">Lifespan used</span>
          <span className={cx("tabular-nums", used >= 0.75 ? "text-fg" : "text-fg-soft")}>{Math.round(used * 100)}%</span>
        </div>
      )}
      <div className="h-1.5 overflow-hidden rounded-full bg-surface-3">
        <div className={cx("h-full rounded-full", color)} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

/* ---------- Data list ---------- */

export function DetailList({ items }: Readonly<{ items: { label: string; value: React.ReactNode }[] }>) {
  return (
    <dl className="divide-y divide-line">
      {items.map((item) => (
        <div key={item.label} className="flex items-baseline justify-between gap-4 px-5 py-2.5 text-sm">
          <dt className="text-muted">{item.label}</dt>
          <dd className="min-w-0 truncate text-right text-fg">{item.value ?? <span className="text-muted">—</span>}</dd>
        </div>
      ))}
    </dl>
  );
}

/* ---------- Form fields ---------- */

export const inputClass =
  "w-full rounded-lg border border-line-strong bg-canvas px-3 py-2 text-sm text-fg outline-none transition placeholder:text-muted/70 focus:border-accent/70 focus:ring-2 focus:ring-accent/20";

export function Field({
  label,
  children,
  hint,
  className,
}: Readonly<{ label: string; children: React.ReactNode; hint?: string; className?: string }>) {
  return (
    <label className={cx("grid gap-1.5", className)}>
      <span className="text-xs font-medium text-fg-soft">{label}</span>
      {children}
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function FieldGroup({ title, children }: Readonly<{ title: string; children: React.ReactNode }>) {
  return (
    <fieldset className="grid gap-4">
      <legend className="mb-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">{title}</legend>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}
