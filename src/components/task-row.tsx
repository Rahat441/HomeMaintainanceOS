import { Pencil } from "lucide-react";
import Link from "next/link";

import { CompleteTaskButton } from "@/components/complete-task-button";
import { TaskForm } from "@/components/forms";
import { SlideOver } from "@/components/slide-over";
import { DueBadge } from "@/components/ui";
import { formatDate, formatMoney } from "@/lib/format";
import type { TaskWithAsset } from "@/lib/queries";

export function taskAsset(task: TaskWithAsset) {
  if (task.equipment) return { name: task.equipment.name, href: `/equipment/${task.equipment.id}`, houseId: task.equipment.houseId };
  if (task.houseComponent) return { name: task.houseComponent.name, href: `/house-components/${task.houseComponent.id}`, houseId: task.houseComponent.houseId };
  return null;
}

/** One maintenance task: complete button, details, due state, and an edit drawer. */
export function TaskRow({ task, showAsset = true }: Readonly<{ task: TaskWithAsset; showAsset?: boolean }>) {
  const asset = taskAsset(task);
  const houseId = task.houseId ?? asset?.houseId;
  const meta = [
    `Every ${task.recurrenceDays} days`,
    task.estimatedDurationMinutes ? `~${task.estimatedDurationMinutes} min` : null,
    formatMoney(task.estimatedCost),
  ].filter(Boolean);

  return (
    <li className="group flex items-start gap-3 px-5 py-3.5 transition-colors hover:bg-surface-2/60">
      <div className="pt-0.5">
        <CompleteTaskButton taskId={task.id} taskName={task.name} recurrenceDays={task.recurrenceDays} />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-sm font-medium text-fg">{task.name}</span>
          {showAsset && asset && (
            <Link href={asset.href} className="text-sm text-muted transition-colors hover:text-accent">
              · {asset.name}
            </Link>
          )}
        </div>
        <p className="mt-0.5 text-xs text-muted">
          {meta.join(" · ")}
          {task.lastCompletedAt && <> · Last done {formatDate(task.lastCompletedAt)}</>}
        </p>
        {task.instructions && <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-fg-soft">{task.instructions}</p>}
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <DueBadge date={task.nextDueAt} />
        {houseId && (
          <SlideOver
            title="Edit task"
            description={asset?.name}
            trigger={<Pencil className="size-3.5" />}
            triggerLabel={`Edit ${task.name}`}
            triggerClassName="rounded-md p-1.5 text-muted opacity-100 transition hover:bg-surface-3 hover:text-fg sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100"
          >
            <TaskForm
              task={task}
              target={{ houseId, equipmentId: task.equipmentId, houseComponentId: task.houseComponentId }}
            />
          </SlideOver>
        )}
      </div>
    </li>
  );
}

export function TaskList({ tasks, showAsset = true }: Readonly<{ tasks: TaskWithAsset[]; showAsset?: boolean }>) {
  return (
    <ul className="divide-y divide-line">
      {tasks.map((task) => <TaskRow key={task.id} task={task} showAsset={showAsset} />)}
    </ul>
  );
}
