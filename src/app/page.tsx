import { AlertTriangle, Boxes, CalendarClock, CheckCircle2, History, Hourglass, ShieldCheck } from "lucide-react";
import Link from "next/link";

import { TaskList } from "@/components/task-row";
import { Badge, Card, ConditionBadge, EmptyState, LifespanBar, PageHeader, RepairStatusBadge, StatCard } from "@/components/ui";
import { daysUntil, formatAge, formatDate, lifespanUsed } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { getTasks, ownerInclude, ownerOf } from "@/lib/queries";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const [tasks, equipment, components, recent, openRepairs] = await Promise.all([
    getTasks(),
    prisma.equipment.findMany({
      where: { deletedAt: null },
      select: {
        id: true,
        name: true,
        condition: true,
        installationDate: true,
        purchaseDate: true,
        expectedLifespanMonths: true,
        warrantyExpiration: true,
        category: { select: { name: true } },
      },
    }),
    prisma.houseComponent.findMany({
      where: { deletedAt: null },
      select: { id: true, name: true, condition: true, installedAt: true, expectedLifespanMonths: true, type: true },
    }),
    prisma.maintenanceHistory.findMany({
      where: { deletedAt: null },
      orderBy: [{ completedAt: "desc" }, { createdAt: "desc" }],
      take: 6,
      include: {
        maintenanceTask: { select: { name: true } },
        equipment: { select: { id: true, name: true } },
        houseComponent: { select: { id: true, name: true } },
      },
    }),
    prisma.repair.findMany({
      where: { deletedAt: null, status: { in: ["REPORTED", "IN_PROGRESS"] } },
      include: { ...ownerInclude, serviceProvider: { select: { name: true } } },
      orderBy: { reportedAt: "asc" },
      take: 5,
    }),
  ]);

  const overdue = tasks.filter((t) => daysUntil(t.nextDueAt) < 0);
  const thisWeek = tasks.filter((t) => {
    const d = daysUntil(t.nextDueAt);
    return d >= 0 && d <= 7;
  });
  const upcoming = tasks.filter((t) => {
    const d = daysUntil(t.nextDueAt);
    return d > 7 && d <= 30;
  });

  const assets = [
    ...equipment.map((e) => ({
      id: e.id,
      name: e.name,
      href: `/equipment/${e.id}`,
      condition: e.condition,
      start: e.installationDate ?? e.purchaseDate,
      lifespan: e.expectedLifespanMonths,
    })),
    ...components.map((c) => ({
      id: c.id,
      name: c.name,
      href: `/house-components/${c.id}`,
      condition: c.condition,
      start: c.installedAt,
      lifespan: c.expectedLifespanMonths,
    })),
  ];

  const flagged = assets.filter((a) => a.condition === "NEEDS_ATTENTION");
  const aging = assets
    .map((a) => ({ ...a, used: lifespanUsed(a.start, a.lifespan) }))
    .filter((a) => a.used !== null && a.used >= 0.6)
    .sort((a, b) => (b.used ?? 0) - (a.used ?? 0))
    .slice(0, 5);
  const warranties = equipment
    .filter((e) => e.warrantyExpiration && daysUntil(e.warrantyExpiration) >= 0 && daysUntil(e.warrantyExpiration) <= 90)
    .sort((a, b) => a.warrantyExpiration!.getTime() - b.warrantyExpiration!.getTime());

  const attentionTasks = [...overdue, ...thisWeek];
  const summary =
    overdue.length || thisWeek.length
      ? [overdue.length && `${overdue.length} overdue`, thisWeek.length && `${thisWeek.length} due this week`].filter(Boolean).join(", ") + "."
      : "Everything is on track. Nice work.";

  const today = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric" }).format(new Date());

  return (
    <>
      <PageHeader eyebrow={today} title="Overview" description={summary} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Overdue" value={overdue.length} icon={AlertTriangle} tone={overdue.length ? "danger" : "neutral"} href="/maintenance?view=overdue" />
        <StatCard label="Due this week" value={thisWeek.length} icon={CalendarClock} tone={thisWeek.length ? "warn" : "neutral"} href="/maintenance?view=week" />
        <StatCard label="Assets tracked" value={assets.length} icon={Boxes} tone="accent" href="/equipment" hint={`${equipment.length} equipment · ${components.length} components`} />
        <StatCard label="Warranties ending" value={warranties.length} icon={ShieldCheck} tone={warranties.length ? "warn" : "neutral"} hint="Next 90 days" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="grid content-start gap-6 lg:col-span-2">
          <Card
            title="Needs attention"
            description="Overdue and due in the next 7 days"
            action={<Link href="/maintenance" className="text-xs text-muted hover:text-fg">View all →</Link>}
          >
            {attentionTasks.length || flagged.length ? (
              <>
                {attentionTasks.length > 0 && <TaskList tasks={attentionTasks} />}
                {flagged.length > 0 && (
                  <ul className="divide-y divide-line border-t border-line">
                    {flagged.map((a) => (
                      <li key={a.id}>
                        <Link href={a.href} className="flex items-center justify-between gap-3 px-5 py-3 text-sm transition-colors hover:bg-surface-2/60">
                          <span className="flex items-center gap-3">
                            <AlertTriangle className="size-4 text-danger" />
                            <span className="text-fg">{a.name}</span>
                          </span>
                          <ConditionBadge condition={a.condition} />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            ) : (
              <EmptyState compact icon={CheckCircle2} title="You're all caught up" description="Nothing overdue or due this week." />
            )}
          </Card>

          <Card title="Coming up" description="Due in 8–30 days">
            {upcoming.length ? (
              <TaskList tasks={upcoming} />
            ) : (
              <EmptyState compact icon={CalendarClock} title="Nothing scheduled" description="No tasks in the next month after this week." />
            )}
          </Card>
        </div>

        <div className="grid content-start gap-6">
          {openRepairs.length > 0 && (
            <Card title="Open repairs" action={<Link href="/repairs" className="text-xs text-muted hover:text-fg">Board →</Link>}>
              <ul className="divide-y divide-line">
                {openRepairs.map((r) => (
                  <li key={r.id}>
                    <Link href="/repairs" className="flex items-start justify-between gap-3 px-5 py-3 text-sm hover:bg-surface-2/60">
                      <span className="min-w-0">
                        <span className="block truncate text-fg">{r.name}</span>
                        <span className="block truncate text-xs text-muted">
                          {[ownerOf(r).name, r.serviceProvider?.name, `since ${formatDate(r.reportedAt)}`].filter(Boolean).join(" · ")}
                        </span>
                      </span>
                      <RepairStatusBadge status={r.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <Card title="Recent activity">
            {recent.length ? (
              <ol className="space-y-4 px-5 py-4">
                {recent.map((entry) => {
                  const asset = entry.equipment
                    ? { name: entry.equipment.name, href: `/equipment/${entry.equipment.id}` }
                    : entry.houseComponent
                      ? { name: entry.houseComponent.name, href: `/house-components/${entry.houseComponent.id}` }
                      : null;
                  return (
                    <li key={entry.id} className="flex gap-3">
                      <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-ok/12 text-ok">
                        <CheckCircle2 className="size-3" />
                      </span>
                      <div className="min-w-0 text-sm">
                        <p className="text-fg">{entry.maintenanceTask.name}</p>
                        <p className="text-xs text-muted">
                          {asset && (
                            <>
                              <Link href={asset.href} className="hover:text-fg">{asset.name}</Link> ·{" "}
                            </>
                          )}
                          {formatDate(entry.completedAt)}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <EmptyState compact icon={History} title="No activity yet" description="Completed tasks will show up here." />
            )}
          </Card>

          <Card title="Aging assets" description="60%+ of expected lifespan used">
            {aging.length ? (
              <ul className="space-y-4 px-5 py-4">
                {aging.map((a) => (
                  <li key={a.id}>
                    <Link href={a.href} className="group block">
                      <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
                        <span className="truncate text-fg group-hover:text-accent">{a.name}</span>
                        <span className="shrink-0 text-xs text-muted">{formatAge(a.start)} old</span>
                      </div>
                      <LifespanBar start={a.start} lifespanMonths={a.lifespan} showLabel={false} />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState compact icon={Hourglass} title="No aging assets" description="Add install dates and lifespans to track this." />
            )}
          </Card>

          {warranties.length > 0 && (
            <Card title="Warranties ending soon">
              <ul className="divide-y divide-line">
                {warranties.map((e) => (
                  <li key={e.id}>
                    <Link href={`/equipment/${e.id}`} className="flex items-center justify-between gap-3 px-5 py-3 text-sm hover:bg-surface-2/60">
                      <span className="truncate text-fg">{e.name}</span>
                      <Badge tone="warn">{formatDate(e.warrantyExpiration)}</Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
