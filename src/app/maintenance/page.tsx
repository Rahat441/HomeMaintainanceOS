import { CalendarCheck, Plus } from "lucide-react";
import Link from "next/link";

import { TaskForm } from "@/components/forms";
import { SlideOver } from "@/components/slide-over";
import { TaskList } from "@/components/task-row";
import { buttonStyles, Card, cx, EmptyState, PageHeader } from "@/components/ui";
import { daysUntil } from "@/lib/format";
import { getAssetOptions, getTasks, type TaskWithAsset } from "@/lib/queries";

export const metadata = { title: "Maintenance" };

const views = {
  overdue: { label: "Overdue", test: (d: number) => d < 0 },
  week: { label: "This week", test: (d: number) => d >= 0 && d <= 7 },
  upcoming: { label: "Upcoming", test: (d: number) => d > 7 },
  all: { label: "All", test: () => true },
} satisfies Record<string, { label: string; test: (days: number) => boolean }>;

type View = keyof typeof views;

export default async function MaintenancePage({ searchParams }: Readonly<{ searchParams: Promise<{ view?: string; new?: string }> }>) {
  const params = await searchParams;
  const [tasks, assetOptions] = await Promise.all([getTasks(), getAssetOptions()]);

  const counts = Object.fromEntries(
    (Object.keys(views) as View[]).map((key) => [key, tasks.filter((t) => views[key].test(daysUntil(t.nextDueAt))).length]),
  ) as Record<View, number>;

  // Default to the most urgent non-empty view.
  const requested = params.view as View | undefined;
  const view: View = requested && requested in views ? requested : counts.overdue ? "overdue" : counts.week ? "week" : "all";
  const visible: TaskWithAsset[] = tasks.filter((t) => views[view].test(daysUntil(t.nextDueAt)));

  return (
    <>
      <PageHeader
        title="Maintenance"
        description="Every recurring task across your equipment and house components."
        actions={
          <SlideOver
            title="New maintenance task"
            description="Recurring care for a piece of equipment or part of the house."
            defaultOpen={params.new === "1"}
            triggerClassName={buttonStyles.primary}
            trigger={<><Plus className="size-4" /> New task</>}
          >
            <TaskForm assetOptions={assetOptions} />
          </SlideOver>
        }
      />

      <div className="mb-4 flex gap-1 overflow-x-auto border-b border-line">
        {(Object.keys(views) as View[]).map((key) => (
          <Link
            key={key}
            href={`/maintenance?view=${key}`}
            className={cx(
              "-mb-px flex items-center gap-2 border-b-2 px-3 py-2.5 text-sm whitespace-nowrap transition-colors",
              view === key ? "border-accent text-fg" : "border-transparent text-muted hover:text-fg",
            )}
          >
            {views[key].label}
            <span
              className={cx(
                "rounded-full px-1.5 text-[11px] tabular-nums",
                key === "overdue" && counts.overdue ? "bg-danger/15 text-danger" : "bg-surface-3 text-fg-soft",
              )}
            >
              {counts[key]}
            </span>
          </Link>
        ))}
      </div>

      <Card>
        {visible.length ? (
          <TaskList tasks={visible} />
        ) : (
          <EmptyState
            compact
            icon={CalendarCheck}
            title={tasks.length ? `Nothing ${views[view].label.toLowerCase()}` : "No maintenance tasks yet"}
            description={tasks.length ? "Check another tab, or add a new task." : "Create a recurring task to start tracking upkeep."}
          />
        )}
      </Card>
    </>
  );
}
