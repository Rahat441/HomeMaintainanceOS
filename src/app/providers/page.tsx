import { Mail, MapPin, Pencil, Phone, Plus, Users } from "lucide-react";

import { ProviderForm } from "@/components/forms";
import { SlideOver } from "@/components/slide-over";
import { Badge, buttonStyles, EmptyState, PageHeader } from "@/components/ui";
import { formatDate, formatMoney, providerTypeLabels } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Providers" };

export default async function ProvidersPage({ searchParams }: Readonly<{ searchParams: Promise<{ new?: string }> }>) {
  const params = await searchParams;
  const providers = await prisma.serviceProvider.findMany({
    where: { deletedAt: null },
    include: {
      repairs: {
        where: { deletedAt: null },
        select: { id: true, name: true, cost: true, status: true, reportedAt: true, completedAt: true },
        orderBy: { reportedAt: "desc" },
      },
    },
    orderBy: { name: "asc" },
  });

  const addButton = (
    <SlideOver
      title="Add provider"
      description="Contractors, inspectors and services you work with."
      defaultOpen={params.new === "1"}
      triggerClassName={buttonStyles.primary}
      trigger={<><Plus className="size-4" /> Add provider</>}
    >
      <ProviderForm />
    </SlideOver>
  );

  return (
    <>
      <PageHeader title="Providers" description="The people you call when something needs fixing." actions={providers.length ? addButton : undefined} />

      {providers.length === 0 ? (
        <EmptyState icon={Users} title="No providers yet" description="Save your plumber, electrician, HVAC tech and inspectors in one place." action={addButton} />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {providers.map((p) => {
            const spent = p.repairs.reduce((sum, r) => sum + (r.cost && r.status !== "CANCELLED" ? Number(r.cost.toString()) : 0), 0);
            const last = p.repairs[0];
            return (
              <article key={p.id} className="group flex flex-col rounded-xl border border-line bg-surface p-4 transition-colors hover:border-line-strong">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent/12 text-sm font-semibold text-accent">
                      {p.name.replace(/[^A-Za-z0-9 ]/g, "").split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-fg">{p.name}</h3>
                      <Badge>{providerTypeLabels[p.type]}</Badge>
                    </div>
                  </div>
                  <SlideOver
                    title="Edit provider"
                    description={p.name}
                    trigger={<Pencil className="size-3.5" />}
                    triggerLabel={`Edit ${p.name}`}
                    triggerClassName="-mt-1 -mr-1 rounded-md p-1.5 text-muted transition hover:bg-surface-3 hover:text-fg sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100"
                  >
                    <ProviderForm provider={p} />
                  </SlideOver>
                </div>

                <ul className="mt-4 space-y-1.5 text-sm">
                  {p.phone && (
                    <li><a href={`tel:${p.phone.replace(/[^+\d]/g, "")}`} className="flex items-center gap-2 text-fg-soft hover:text-accent"><Phone className="size-3.5 text-muted" />{p.phone}</a></li>
                  )}
                  {p.email && (
                    <li><a href={`mailto:${p.email}`} className="flex min-w-0 items-center gap-2 text-fg-soft hover:text-accent"><Mail className="size-3.5 shrink-0 text-muted" /><span className="truncate">{p.email}</span></a></li>
                  )}
                  {p.address && (
                    <li className="flex items-center gap-2 text-fg-soft"><MapPin className="size-3.5 shrink-0 text-muted" /><span className="truncate">{p.address}</span></li>
                  )}
                  {!p.phone && !p.email && !p.address && <li className="text-xs text-muted">No contact details yet</li>}
                </ul>

                {p.notes && <p className="mt-3 line-clamp-2 text-xs leading-5 text-muted">{p.notes}</p>}

                <div className="mt-auto pt-4">
                <div className="grid grid-cols-2 gap-3 border-t border-line pt-3 text-xs">
                  <div>
                    <p className="text-muted">Jobs</p>
                    <p className="mt-0.5 text-fg">{p.repairs.length}{spent > 0 && <span className="text-muted"> · {formatMoney(spent)}</span>}</p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-muted">Last job</p>
                    <p className="mt-0.5 truncate text-fg" title={last?.name}>{last ? formatDate(last.completedAt ?? last.reportedAt) : "—"}</p>
                  </div>
                </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
