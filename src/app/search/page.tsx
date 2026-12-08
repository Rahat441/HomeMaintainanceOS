import { Boxes, ExternalLink, FileText, Hammer, House, Search, Users, type LucideIcon } from "lucide-react";
import Link from "next/link";

import { TaskList } from "@/components/task-row";
import { Badge, Card, ConditionBadge, EmptyState, PageHeader, RepairStatusBadge } from "@/components/ui";
import { componentTypeLabels, documentTypeLabels, providerTypeLabels } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { getTasks, ownerInclude, ownerOf } from "@/lib/queries";

export const metadata = { title: "Search" };

function ResultRow({
  href,
  external,
  icon: Icon,
  title,
  meta,
  badge,
}: Readonly<{ href: string; external?: boolean; icon: LucideIcon; title: string; meta?: string; badge?: React.ReactNode }>) {
  const content = (
    <>
      <span className="flex min-w-0 items-center gap-3">
        <Icon className="size-4 shrink-0 text-muted" />
        <span className="truncate text-fg">{title}</span>
        {external && <ExternalLink className="size-3 shrink-0 text-muted" />}
        {meta && <span className="hidden truncate text-muted sm:inline">{meta}</span>}
      </span>
      {badge}
    </>
  );
  const className = "flex items-center justify-between gap-3 px-5 py-3 text-sm hover:bg-surface-2/60";
  return (
    <li>
      {external ? (
        <a href={href} target="_blank" rel="noreferrer" className={className}>{content}</a>
      ) : (
        <Link href={href} className={className}>{content}</Link>
      )}
    </li>
  );
}

export default async function SearchPage({ searchParams }: Readonly<{ searchParams: Promise<{ q?: string }> }>) {
  const q = (await searchParams).q?.trim() ?? "";

  if (!q) {
    return (
      <>
        <PageHeader title="Search" />
        <EmptyState icon={Search} title="Search your home" description="Use the search bar above (press / to focus it)." />
      </>
    );
  }

  const contains = { contains: q, mode: "insensitive" as const };
  const [equipment, components, tasks, repairs, documents, providers] = await Promise.all([
    prisma.equipment.findMany({
      where: { deletedAt: null, OR: [{ name: contains }, { manufacturer: contains }, { modelNumber: contains }, { serialNumber: contains }, { notes: contains }] },
      select: { id: true, name: true, condition: true, category: { select: { name: true } } },
      orderBy: { name: "asc" },
      take: 20,
    }),
    prisma.houseComponent.findMany({
      where: { deletedAt: null, OR: [{ name: contains }, { material: contains }, { location: contains }, { notes: contains }] },
      select: { id: true, name: true, condition: true, type: true },
      orderBy: { name: "asc" },
      take: 20,
    }),
    getTasks({ OR: [{ name: contains }, { instructions: contains }] }),
    prisma.repair.findMany({
      where: { deletedAt: null, OR: [{ name: contains }, { notes: contains }] },
      include: ownerInclude,
      orderBy: { reportedAt: "desc" },
      take: 20,
    }),
    prisma.document.findMany({
      where: { deletedAt: null, OR: [{ name: contains }, { notes: contains }] },
      include: ownerInclude,
      orderBy: { name: "asc" },
      take: 20,
    }),
    prisma.serviceProvider.findMany({
      where: { deletedAt: null, OR: [{ name: contains }, { notes: contains }, { email: contains }, { phone: contains }] },
      orderBy: { name: "asc" },
      take: 20,
    }),
  ]);

  const total = equipment.length + components.length + tasks.length + repairs.length + documents.length + providers.length;

  return (
    <>
      <PageHeader title={<>Results for “{q}”</>} description={`${total} ${total === 1 ? "match" : "matches"}`} />

      {total === 0 ? (
        <EmptyState icon={Search} title="No matches" description="Try a name, brand, model number, material, provider or task." />
      ) : (
        <div className="grid gap-6">
          {equipment.length > 0 && (
            <Card title="Equipment">
              <ul className="divide-y divide-line">
                {equipment.map((e) => (
                  <ResultRow key={e.id} href={`/equipment/${e.id}`} icon={Boxes} title={e.name} meta={e.category.name} badge={<ConditionBadge condition={e.condition} />} />
                ))}
              </ul>
            </Card>
          )}
          {components.length > 0 && (
            <Card title="House components">
              <ul className="divide-y divide-line">
                {components.map((c) => (
                  <ResultRow key={c.id} href={`/house-components/${c.id}`} icon={House} title={c.name} meta={componentTypeLabels[c.type]} badge={<ConditionBadge condition={c.condition} />} />
                ))}
              </ul>
            </Card>
          )}
          {tasks.length > 0 && (
            <Card title="Maintenance tasks">
              <TaskList tasks={tasks} />
            </Card>
          )}
          {repairs.length > 0 && (
            <Card title="Repairs">
              <ul className="divide-y divide-line">
                {repairs.map((r) => (
                  <ResultRow key={r.id} href="/repairs" icon={Hammer} title={r.name} meta={ownerOf(r).name} badge={<RepairStatusBadge status={r.status} />} />
                ))}
              </ul>
            </Card>
          )}
          {documents.length > 0 && (
            <Card title="Documents">
              <ul className="divide-y divide-line">
                {documents.map((d) => (
                  <ResultRow
                    key={d.id}
                    href={d.url ?? "/documents"}
                    external={Boolean(d.url)}
                    icon={FileText}
                    title={d.name}
                    meta={ownerOf(d).name}
                    badge={<Badge>{documentTypeLabels[d.type]}</Badge>}
                  />
                ))}
              </ul>
            </Card>
          )}
          {providers.length > 0 && (
            <Card title="Providers">
              <ul className="divide-y divide-line">
                {providers.map((p) => (
                  <ResultRow key={p.id} href="/providers" icon={Users} title={p.name} meta={p.phone ?? p.email ?? undefined} badge={<Badge>{providerTypeLabels[p.type]}</Badge>} />
                ))}
              </ul>
            </Card>
          )}
        </div>
      )}
    </>
  );
}
