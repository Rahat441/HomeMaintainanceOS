import { Pencil } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { DocumentsSection, HistoryTimeline, LifespanCard, MaintenanceSection, RepairsSection } from "@/components/asset-detail";
import { ComponentForm } from "@/components/forms";
import { SlideOver } from "@/components/slide-over";
import { buttonStyles, Card, ConditionBadge, DetailList, DueBadge, PageHeader } from "@/components/ui";
import { componentTypeLabels, formatDate } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { getProviderOptions, getTasks } from "@/lib/queries";

type Props = { params: Promise<{ id: string }> };

const isUuid = (id: string) => /^[0-9a-f-]{36}$/i.test(id);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  if (!isUuid(id)) return {};
  const item = await prisma.houseComponent.findFirst({ where: { id, deletedAt: null }, select: { name: true } });
  return { title: item?.name ?? "House component" };
}

export default async function HouseComponentDetailPage({ params }: Readonly<Props>) {
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const [item, tasks, houses, providers] = await Promise.all([
    prisma.houseComponent.findFirst({
      where: { id, deletedAt: null },
      include: {
        house: { select: { name: true } },
        maintenanceHistories: {
          where: { deletedAt: null },
          orderBy: { completedAt: "desc" },
          take: 20,
          include: { maintenanceTask: { select: { name: true } } },
        },
        repairs: {
          where: { deletedAt: null },
          orderBy: { reportedAt: "desc" },
          include: { serviceProvider: { select: { name: true } } },
        },
        documents: { where: { deletedAt: null }, orderBy: { name: "asc" } },
      },
    }),
    getTasks({ houseComponentId: id }),
    prisma.house.findMany({ where: { deletedAt: null }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    getProviderOptions(),
  ]);

  if (!item) notFound();
  const target = { houseId: item.houseId, houseComponentId: item.id };

  return (
    <>
      <PageHeader
        back={{ href: "/house-components", label: "House components" }}
        eyebrow={[componentTypeLabels[item.type], item.location, item.house.name].filter(Boolean).join(" · ")}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {item.name}
            <ConditionBadge condition={item.condition} />
          </span>
        }
        description={item.material ?? undefined}
        actions={
          <SlideOver title="Edit component" description={item.name} triggerClassName={buttonStyles.secondary} trigger={<><Pencil className="size-3.5" /> Edit</>}>
            <ComponentForm houses={houses} component={item} />
          </SlideOver>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="grid content-start gap-6 lg:col-span-2">
          <MaintenanceSection tasks={tasks} target={target} assetName={item.name} />
          <RepairsSection repairs={item.repairs} target={target} assetName={item.name} providers={providers} />
          <HistoryTimeline entries={item.maintenanceHistories} />
        </div>

        <div className="grid content-start gap-6">
          <Card title="Details">
            <DetailList
              items={[
                { label: "Next maintenance", value: <DueBadge date={item.nextMaintenanceAt} /> },
                { label: "Last inspection", value: item.lastInspectionAt && formatDate(item.lastInspectionAt) },
                { label: "Type", value: componentTypeLabels[item.type] },
                { label: "Material", value: item.material },
                { label: "Location", value: item.location },
                { label: "Installed", value: item.installedAt && formatDate(item.installedAt) },
              ]}
            />
          </Card>
          <LifespanCard start={item.installedAt} lifespanMonths={item.expectedLifespanMonths} />
          {item.notes && (
            <Card title="Notes">
              <p className="px-5 py-4 text-sm leading-6 whitespace-pre-wrap text-fg-soft">{item.notes}</p>
            </Card>
          )}
          <DocumentsSection documents={item.documents} target={target} assetName={item.name} />
        </div>
      </div>
    </>
  );
}
