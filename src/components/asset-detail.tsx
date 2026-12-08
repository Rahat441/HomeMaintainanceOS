import type { DocumentType, RepairStatus } from "@prisma/client";
import { CalendarCheck, CheckCircle2, ExternalLink, FileText, Hammer, History, Pencil, Plus } from "lucide-react";

import { DocumentForm, RepairForm, TaskForm } from "@/components/forms";
import { SlideOver } from "@/components/slide-over";
import { TaskList } from "@/components/task-row";
import { Badge, buttonStyles, Card, EmptyState, LifespanBar, RepairStatusBadge } from "@/components/ui";
import { daysUntil, documentTypeLabels, formatAge, formatDate, formatMoney } from "@/lib/format";
import type { TaskWithAsset } from "@/lib/queries";

type Target = { houseId: string; equipmentId?: string; houseComponentId?: string };
type DecimalLike = { toString(): string } | null;

const rowEditTrigger =
  "rounded-md p-1.5 text-muted transition hover:bg-surface-3 hover:text-fg sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100";

export function MaintenanceSection({ tasks, target, assetName }: Readonly<{ tasks: TaskWithAsset[]; target: Target; assetName: string }>) {
  return (
    <Card
      title="Maintenance schedule"
      description="Recurring care. Check a task off to log it and roll the due date forward."
      action={
        <SlideOver title="New maintenance task" description={assetName} triggerClassName={buttonStyles.ghost} trigger={<><Plus className="size-3.5" /> Add task</>}>
          <TaskForm target={target} />
        </SlideOver>
      }
    >
      {tasks.length ? (
        <TaskList tasks={tasks} showAsset={false} />
      ) : (
        <EmptyState compact icon={CalendarCheck} title="No tasks yet" description="Add a recurring task like “Replace filter every 90 days”." />
      )}
    </Card>
  );
}

export function HistoryTimeline({
  entries,
}: Readonly<{
  entries: { id: string; completedAt: Date; notes: string | null; cost: DecimalLike; maintenanceTask: { name: string } }[];
}>) {
  return (
    <Card title="History">
      {entries.length ? (
        <ol className="relative px-5 py-4">
          <span className="absolute top-6 bottom-6 left-[29px] w-px bg-line" aria-hidden />
          {entries.map((entry) => (
            <li key={entry.id} className="relative flex gap-3 pb-4 last:pb-0">
              <span className="relative z-10 mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-surface ring-4 ring-surface">
                <CheckCircle2 className="size-4 text-ok" />
              </span>
              <div className="min-w-0 text-sm">
                <p className="text-fg">{entry.maintenanceTask.name}</p>
                <p className="text-xs text-muted">
                  {formatDate(entry.completedAt)}
                  {entry.cost && <> · {formatMoney(entry.cost)}</>}
                </p>
                {entry.notes && <p className="mt-1 text-xs text-fg-soft">{entry.notes}</p>}
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <EmptyState compact icon={History} title="No history yet" description="Completed maintenance will appear here." />
      )}
    </Card>
  );
}

type RepairRow = {
  id: string;
  name: string;
  status: RepairStatus;
  houseId: string;
  equipmentId: string | null;
  houseComponentId: string | null;
  serviceProviderId: string | null;
  reportedAt: Date;
  startedAt: Date | null;
  completedAt: Date | null;
  cost: DecimalLike;
  notes: string | null;
  serviceProvider: { name: string } | null;
};

export function RepairsSection({
  repairs,
  target,
  assetName,
  providers,
}: Readonly<{ repairs: RepairRow[]; target: Target; assetName: string; providers: { id: string; name: string }[] }>) {
  return (
    <Card
      title="Repairs"
      action={
        <SlideOver title="Log a repair" description={assetName} triggerClassName={buttonStyles.ghost} trigger={<><Plus className="size-3.5" /> Log repair</>}>
          <RepairForm target={target} providers={providers} />
        </SlideOver>
      }
    >
      {repairs.length ? (
        <ul className="divide-y divide-line">
          {repairs.map((r) => (
            <li key={r.id} className="group flex items-start justify-between gap-3 px-5 py-3 text-sm">
              <div className="flex min-w-0 gap-3">
                <Hammer className="mt-0.5 size-4 shrink-0 text-muted" />
                <div className="min-w-0">
                  <p className="truncate text-fg">{r.name}</p>
                  <p className="text-xs text-muted">
                    {[formatDate(r.completedAt ?? r.reportedAt), r.serviceProvider?.name, formatMoney(r.cost)].filter(Boolean).join(" · ")}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <RepairStatusBadge status={r.status} />
                <SlideOver title="Edit repair" description={r.name} trigger={<Pencil className="size-3.5" />} triggerLabel={`Edit ${r.name}`} triggerClassName={rowEditTrigger}>
                  <RepairForm repair={r} target={target} providers={providers} />
                </SlideOver>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState compact icon={Hammer} title="No repairs" description="Nothing has needed fixing. Long may it last." />
      )}
    </Card>
  );
}

type DocumentRow = {
  id: string;
  name: string;
  type: DocumentType;
  url: string | null;
  notes: string | null;
  houseId: string;
  equipmentId: string | null;
  houseComponentId: string | null;
};

export function DocumentsSection({ documents, target, assetName }: Readonly<{ documents: DocumentRow[]; target: Target; assetName: string }>) {
  return (
    <Card
      title="Documents"
      action={
        <SlideOver title="Add document" description={assetName} triggerClassName={buttonStyles.ghost} trigger={<><Plus className="size-3.5" /> Add</>}>
          <DocumentForm target={target} />
        </SlideOver>
      }
    >
      {documents.length ? (
        <ul className="divide-y divide-line">
          {documents.map((d) => (
            <li key={d.id} className="group flex items-center justify-between gap-2 px-5 py-2.5 text-sm">
              {d.url ? (
                <a href={d.url} target="_blank" rel="noreferrer" className="flex min-w-0 items-center gap-3 hover:text-accent">
                  <FileText className="size-4 shrink-0 text-muted" />
                  <span className="truncate">{d.name}</span>
                  <ExternalLink className="size-3 shrink-0 text-muted" />
                </a>
              ) : (
                <span className="flex min-w-0 items-center gap-3">
                  <FileText className="size-4 shrink-0 text-muted" />
                  <span className="truncate">{d.name}</span>
                </span>
              )}
              <span className="flex shrink-0 items-center gap-1">
                <Badge>{documentTypeLabels[d.type]}</Badge>
                <SlideOver title="Edit document" description={d.name} trigger={<Pencil className="size-3.5" />} triggerLabel={`Edit ${d.name}`} triggerClassName={rowEditTrigger}>
                  <DocumentForm document={d} target={target} />
                </SlideOver>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState compact icon={FileText} title="No documents" description="Link the manual, warranty or receipt." />
      )}
    </Card>
  );
}

export function LifespanCard({
  start,
  lifespanMonths,
  warrantyExpiration,
}: Readonly<{ start: Date | null; lifespanMonths: number | null; warrantyExpiration?: Date | null }>) {
  const warrantyDays = warrantyExpiration ? daysUntil(warrantyExpiration) : null;

  return (
    <Card title="Lifespan">
      <div className="space-y-4 px-5 py-4">
        <LifespanBar start={start} lifespanMonths={lifespanMonths} />
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <p className="text-xs text-muted">Age</p>
            <p className="mt-0.5 text-fg">{formatAge(start) ?? "—"}</p>
          </div>
          <div>
            <p className="text-xs text-muted">Expected life</p>
            <p className="mt-0.5 text-fg">
              {lifespanMonths ? (lifespanMonths % 12 === 0 ? `${lifespanMonths / 12} yr` : `${lifespanMonths} mo`) : "—"}
            </p>
          </div>
        </div>
        {warrantyExpiration !== undefined && (
          <div className="flex items-center justify-between border-t border-line pt-3 text-sm">
            <span className="text-muted">Warranty</span>
            {warrantyExpiration && warrantyDays !== null ? (
              <Badge tone={warrantyDays < 0 ? "neutral" : warrantyDays <= 90 ? "warn" : "ok"}>
                {warrantyDays < 0 ? "Expired " : "Until "}
                {formatDate(warrantyExpiration)}
              </Badge>
            ) : (
              <span className="text-muted">—</span>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}
