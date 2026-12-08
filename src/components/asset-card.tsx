import type { EquipmentCondition } from "@prisma/client";
import Link from "next/link";

import { ConditionBadge, DueBadge, LifespanBar } from "@/components/ui";

/** Grid card used by both the equipment and house-component lists. */
export function AssetCard({
  href,
  name,
  subtitle,
  detail,
  condition,
  nextDue,
  lifespanStart,
  lifespanMonths,
  taskCount,
}: Readonly<{
  href: string;
  name: string;
  subtitle: string;
  detail?: string | null;
  condition: EquipmentCondition;
  nextDue: Date | null;
  lifespanStart: Date | null;
  lifespanMonths: number | null;
  taskCount: number;
}>) {
  return (
    <Link
      href={href}
      className="group flex flex-col rounded-xl border border-line bg-surface p-4 transition-colors hover:border-line-strong hover:bg-surface-2"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold text-fg group-hover:text-white">{name}</h3>
          <p className="mt-0.5 truncate text-xs text-muted">{subtitle}</p>
        </div>
        <ConditionBadge condition={condition} />
      </div>

      <p className="mt-3 truncate text-xs text-fg-soft">{detail || <span className="text-muted">No details yet</span>}</p>

      <div className="mt-4">
        <LifespanBar start={lifespanStart} lifespanMonths={lifespanMonths} />
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
        <span className="text-xs text-muted">
          {taskCount} {taskCount === 1 ? "task" : "tasks"}
        </span>
        <DueBadge date={nextDue} />
      </div>
    </Link>
  );
}
