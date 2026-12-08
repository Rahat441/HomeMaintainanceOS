import { RepairStatus } from "@prisma/client";
import { CircleDollarSign, Hammer, Pencil, Plus, Wrench } from "lucide-react";
import Link from "next/link";

import { RepairForm } from "@/components/forms";
import { RepairStatusSelect } from "@/components/repair-status-select";
import { SlideOver } from "@/components/slide-over";
import { buttonStyles, cx, EmptyState, PageHeader, repairStatusTone, StatCard } from "@/components/ui";
import { formatDate, formatMoney, repairStatusLabels } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { getAssetOptions, getProviderOptions, ownerInclude, ownerOf } from "@/lib/queries";

export const metadata = { title: "Repairs" };

const columns: RepairStatus[] = ["REPORTED", "IN_PROGRESS", "COMPLETED"];

const columnDot: Record<string, string> = {
  warn: "bg-warn",
  accent: "bg-accent",
  ok: "bg-ok",
  neutral: "bg-muted",
  danger: "bg-danger",
};

type Repair = Awaited<ReturnType<typeof loadRepairs>>[number];

function loadRepairs() {
  return prisma.repair.findMany({
    where: { deletedAt: null },
    include: { ...ownerInclude, serviceProvider: { select: { id: true, name: true } } },
    orderBy: [{ reportedAt: "desc" }, { createdAt: "desc" }],
  });
}

export default async function RepairsPage({ searchParams }: Readonly<{ searchParams: Promise<{ new?: string }> }>) {
  const params = await searchParams;
  const [repairs, assetOptions, providers] = await Promise.all([loadRepairs(), getAssetOptions(), getProviderOptions()]);

  const yearStart = new Date(Date.UTC(new Date().getUTCFullYear(), 0, 1));
  const open = repairs.filter((r) => r.status === "REPORTED" || r.status === "IN_PROGRESS");
  const spentThisYear = repairs
    .filter((r) => r.status === "COMPLETED" && r.cost && (r.completedAt ?? r.reportedAt) >= yearStart)
    .reduce((sum, r) => sum + Number(r.cost!.toString()), 0);
  const cancelled = repairs.filter((r) => r.status === "CANCELLED");

  const addButton = (
    <SlideOver
      title="Log a repair"
      description="Something broke, or a pro is coming out to fix it."
      defaultOpen={params.new === "1"}
      triggerClassName={buttonStyles.primary}
      trigger={<><Plus className="size-4" /> Log repair</>}
    >
      <RepairForm assetOptions={assetOptions} providers={providers} />
    </SlideOver>
  );

  return (
    <>
      <PageHeader title="Repairs" description="Track fixes from first report to done, with who did it and what it cost." actions={repairs.length ? addButton : undefined} />

      {repairs.length === 0 ? (
        <EmptyState icon={Hammer} title="No repairs logged" description="Log repairs to build a history of what broke, who fixed it, and what it cost." action={addButton} />
      ) : (
        <>
          <div className="mb-6 grid grid-cols-2 gap-3 sm:max-w-md">
            <StatCard label="Open repairs" value={open.length} icon={Wrench} tone={open.length ? "warn" : "neutral"} />
            <StatCard label={`Spent in ${yearStart.getUTCFullYear()}`} value={formatMoney(spentThisYear) ?? "$0"} icon={CircleDollarSign} tone="accent" />
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            {columns.map((status) => {
              const items = repairs.filter((r) => r.status === status);
              const shown = status === "COMPLETED" ? items.slice(0, 12) : items;
              return (
                <section key={status} className="flex min-w-0 flex-col rounded-xl border border-line bg-surface/60">
                  <header className="flex items-center gap-2 border-b border-line px-4 py-3">
                    <span className={cx("size-2 rounded-full", columnDot[repairStatusTone[status]])} />
                    <h2 className="text-sm font-semibold text-fg">{repairStatusLabels[status]}</h2>
                    <span className="ml-auto rounded-full bg-surface-3 px-1.5 text-[11px] tabular-nums text-fg-soft">{items.length}</span>
                  </header>
                  <div className="grid content-start gap-2 p-2">
                    {shown.length ? (
                      shown.map((repair) => <RepairCard key={repair.id} repair={repair} assetOptions={assetOptions} providers={providers} />)
                    ) : (
                      <p className="px-2 py-6 text-center text-xs text-muted">Nothing here</p>
                    )}
                    {items.length > shown.length && <p className="px-2 py-1 text-center text-xs text-muted">+ {items.length - shown.length} older</p>}
                  </div>
                </section>
              );
            })}
          </div>

          {cancelled.length > 0 && (
            <details className="mt-6 rounded-xl border border-line bg-surface/60">
              <summary className="cursor-pointer px-4 py-3 text-sm text-muted hover:text-fg">Cancelled ({cancelled.length})</summary>
              <div className="grid gap-2 p-2 sm:grid-cols-2 lg:grid-cols-3">
                {cancelled.map((repair) => <RepairCard key={repair.id} repair={repair} assetOptions={assetOptions} providers={providers} />)}
              </div>
            </details>
          )}
        </>
      )}
    </>
  );
}

function RepairCard({
  repair,
  assetOptions,
  providers,
}: Readonly<{
  repair: Repair;
  assetOptions: Awaited<ReturnType<typeof getAssetOptions>>;
  providers: { id: string; name: string }[];
}>) {
  const owner = ownerOf(repair);
  const dateLine =
    repair.status === "COMPLETED" && repair.completedAt
      ? `Done ${formatDate(repair.completedAt)}`
      : repair.status === "IN_PROGRESS" && repair.startedAt
        ? `Started ${formatDate(repair.startedAt)}`
        : `Reported ${formatDate(repair.reportedAt)}`;

  return (
    <article className="group rounded-lg border border-line bg-surface p-3.5 transition-colors hover:border-line-strong">
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-sm font-medium text-fg">{repair.name}</h3>
        <SlideOver
          title="Edit repair"
          description={repair.name}
          trigger={<Pencil className="size-3.5" />}
          triggerLabel={`Edit ${repair.name}`}
          triggerClassName="-mt-1 -mr-1 rounded-md p-1.5 text-muted transition hover:bg-surface-3 hover:text-fg sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100"
        >
          <RepairForm repair={repair} assetOptions={assetOptions} providers={providers} />
        </SlideOver>
      </div>
      <p className="mt-0.5 text-xs text-muted">
        {owner.href ? <Link href={owner.href} className="hover:text-accent">{owner.name}</Link> : owner.name}
        {repair.serviceProvider && (
          <>
            {" · "}
            <Link href="/providers" className="hover:text-accent">{repair.serviceProvider.name}</Link>
          </>
        )}
      </p>
      {repair.notes && <p className="mt-2 line-clamp-2 text-xs leading-5 text-fg-soft">{repair.notes}</p>}
      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="text-xs text-muted">
          {dateLine}
          {repair.cost && <> · <span className="text-fg-soft">{formatMoney(repair.cost)}</span></>}
        </span>
        <RepairStatusSelect id={repair.id} status={repair.status} />
      </div>
    </article>
  );
}
