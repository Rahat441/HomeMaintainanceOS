import { EquipmentCondition, type Prisma } from "@prisma/client";
import { Boxes, Plus } from "lucide-react";

import { AssetCard } from "@/components/asset-card";
import { FilterBar } from "@/components/filter-bar";
import { EquipmentForm } from "@/components/forms";
import { SlideOver } from "@/components/slide-over";
import { buttonStyles, EmptyState, PageHeader } from "@/components/ui";
import { conditionLabels } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { getFormOptions } from "@/lib/queries";

export const metadata = { title: "Equipment" };

type Params = { q?: string; category?: string; condition?: string; new?: string };

export default async function EquipmentPage({ searchParams }: Readonly<{ searchParams: Promise<Params> }>) {
  const params = await searchParams;
  const q = params.q?.trim();
  const condition = Object.values(EquipmentCondition).includes(params.condition as EquipmentCondition)
    ? (params.condition as EquipmentCondition)
    : undefined;

  const where: Prisma.EquipmentWhereInput = {
    deletedAt: null,
    ...(params.category && { categoryId: params.category }),
    ...(condition && { condition }),
    ...(q && {
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { manufacturer: { contains: q, mode: "insensitive" } },
        { modelNumber: { contains: q, mode: "insensitive" } },
      ],
    }),
  };

  const [options, equipment, total] = await Promise.all([
    getFormOptions(),
    prisma.equipment.findMany({
      where,
      include: {
        category: { select: { name: true } },
        room: { select: { name: true } },
        _count: { select: { maintenanceTasks: { where: { deletedAt: null } } } },
      },
      orderBy: [{ name: "asc" }],
    }),
    prisma.equipment.count({ where: { deletedAt: null } }),
  ]);

  const addButton = (
    <SlideOver
      title="Add equipment"
      description="Start with the basics. You can fill in the rest later."
      defaultOpen={params.new === "1"}
      triggerClassName={buttonStyles.primary}
      trigger={<><Plus className="size-4" /> Add equipment</>}
    >
      <EquipmentForm options={options} />
    </SlideOver>
  );

  return (
    <>
      <PageHeader
        title="Equipment"
        description="Systems and appliances that keep your home running."
        actions={total > 0 ? addButton : undefined}
      />

      {total === 0 ? (
        <EmptyState
          icon={Boxes}
          title="No equipment yet"
          description="Add your furnace, water heater, appliances and more to track warranties and maintenance."
          action={addButton}
        />
      ) : (
        <>
          <FilterBar
            path="/equipment"
            q={q}
            searchPlaceholder="Search by name, brand or model…"
            selects={[
              { name: "category", value: params.category, placeholder: "All categories", options: options.categories.map((c) => ({ value: c.id, label: c.name })) },
              { name: "condition", value: condition, placeholder: "Any condition", options: Object.values(EquipmentCondition).map((c) => ({ value: c, label: conditionLabels[c] })) },
            ]}
          />

          {equipment.length ? (
            <>
              <p className="mb-3 text-xs text-muted">
                {equipment.length === total ? `${total} items` : `${equipment.length} of ${total} items`}
              </p>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {equipment.map((item) => (
                  <AssetCard
                    key={item.id}
                    href={`/equipment/${item.id}`}
                    name={item.name}
                    subtitle={[item.category.name, item.room?.name].filter(Boolean).join(" · ")}
                    detail={[item.manufacturer, item.modelNumber].filter(Boolean).join(" · ")}
                    condition={item.condition}
                    nextDue={item.nextMaintenanceAt}
                    lifespanStart={item.installationDate ?? item.purchaseDate}
                    lifespanMonths={item.expectedLifespanMonths}
                    taskCount={item._count.maintenanceTasks}
                  />
                ))}
              </div>
            </>
          ) : (
            <EmptyState icon={Boxes} title="No matches" description="Try a different search or clear the filters." />
          )}
        </>
      )}
    </>
  );
}
