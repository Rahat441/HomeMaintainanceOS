import { EquipmentCondition, HouseComponentType, type Prisma } from "@prisma/client";
import { House, Plus } from "lucide-react";

import { AssetCard } from "@/components/asset-card";
import { FilterBar } from "@/components/filter-bar";
import { ComponentForm } from "@/components/forms";
import { SlideOver } from "@/components/slide-over";
import { buttonStyles, EmptyState, PageHeader } from "@/components/ui";
import { componentTypeLabels, conditionLabels } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "House components" };

type Params = { q?: string; type?: string; condition?: string; new?: string };

export default async function HouseComponentsPage({ searchParams }: Readonly<{ searchParams: Promise<Params> }>) {
  const params = await searchParams;
  const q = params.q?.trim();
  const type = Object.values(HouseComponentType).includes(params.type as HouseComponentType) ? (params.type as HouseComponentType) : undefined;
  const condition = Object.values(EquipmentCondition).includes(params.condition as EquipmentCondition)
    ? (params.condition as EquipmentCondition)
    : undefined;

  const where: Prisma.HouseComponentWhereInput = {
    deletedAt: null,
    ...(type && { type }),
    ...(condition && { condition }),
    ...(q && {
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { material: { contains: q, mode: "insensitive" } },
        { location: { contains: q, mode: "insensitive" } },
      ],
    }),
  };

  const [houses, components, total] = await Promise.all([
    prisma.house.findMany({ where: { deletedAt: null }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.houseComponent.findMany({
      where,
      include: { _count: { select: { maintenanceTasks: { where: { deletedAt: null } } } } },
      orderBy: [{ type: "asc" }, { name: "asc" }],
    }),
    prisma.houseComponent.count({ where: { deletedAt: null } }),
  ]);

  const addButton = (
    <SlideOver
      title="Add house component"
      description="Roof, siding, deck, driveway: the structure of your home."
      defaultOpen={params.new === "1"}
      triggerClassName={buttonStyles.primary}
      trigger={<><Plus className="size-4" /> Add component</>}
    >
      <ComponentForm houses={houses} />
    </SlideOver>
  );

  return (
    <>
      <PageHeader
        title="House components"
        description="The structure and grounds of your property, from roof to driveway."
        actions={total > 0 ? addButton : undefined}
      />

      {total === 0 ? (
        <EmptyState icon={House} title="No components yet" description="Track your roof, siding, deck and more, with lifespan and inspections." action={addButton} />
      ) : (
        <>
          <FilterBar
            path="/house-components"
            q={q}
            searchPlaceholder="Search by name, material or location…"
            selects={[
              { name: "type", value: type, placeholder: "All types", options: Object.values(HouseComponentType).map((t) => ({ value: t, label: componentTypeLabels[t] })) },
              { name: "condition", value: condition, placeholder: "Any condition", options: Object.values(EquipmentCondition).map((c) => ({ value: c, label: conditionLabels[c] })) },
            ]}
          />

          {components.length ? (
            <>
              <p className="mb-3 text-xs text-muted">
                {components.length === total ? `${total} components` : `${components.length} of ${total} components`}
              </p>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {components.map((c) => (
                  <AssetCard
                    key={c.id}
                    href={`/house-components/${c.id}`}
                    name={c.name}
                    subtitle={[componentTypeLabels[c.type], c.location].filter(Boolean).join(" · ")}
                    detail={c.material}
                    condition={c.condition}
                    nextDue={c.nextMaintenanceAt}
                    lifespanStart={c.installedAt}
                    lifespanMonths={c.expectedLifespanMonths}
                    taskCount={c._count.maintenanceTasks}
                  />
                ))}
              </div>
            </>
          ) : (
            <EmptyState icon={House} title="No matches" description="Try a different search or clear the filters." />
          )}
        </>
      )}
    </>
  );
}
