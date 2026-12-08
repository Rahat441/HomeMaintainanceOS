import { Pencil } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { DocumentsSection, HistoryTimeline, LifespanCard, MaintenanceSection, RepairsSection } from "@/components/asset-detail";
import { EquipmentForm } from "@/components/forms";
import { SlideOver } from "@/components/slide-over";
import { buttonStyles, Card, ConditionBadge, DetailList, DueBadge, PageHeader } from "@/components/ui";
import { formatDate, formatMoney } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { getFormOptions, getProviderOptions, getTasks } from "@/lib/queries";

type Props = { params: Promise<{ id: string }> };

const isUuid = (id: string) => /^[0-9a-f-]{36}$/i.test(id);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  if (!isUuid(id)) return {};
  const item = await prisma.equipment.findFirst({ where: { id, deletedAt: null }, select: { name: true } });
  return { title: item?.name ?? "Equipment" };
}

export default async function EquipmentDetailPage({ params }: Readonly<Props>) {
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const [item, tasks, options, providers] = await Promise.all([
    prisma.equipment.findFirst({
      where: { id, deletedAt: null },
      include: {
        category: { select: { name: true } },
        room: { select: { name: true } },
        house: { select: { name: true } },
        maintenanceHistory: {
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
    getTasks({ equipmentId: id }),
    getFormOptions(),
    getProviderOptions(),
  ]);

  if (!item) notFound();
  const target = { houseId: item.houseId, equipmentId: item.id };

  return (
    <>
      <PageHeader
        back={{ href: "/equipment", label: "Equipment" }}
        eyebrow={[item.category.name, item.room?.name, item.house.name].filter(Boolean).join(" · ")}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {item.name}
            <ConditionBadge condition={item.condition} />
          </span>
        }
        description={[item.manufacturer, item.modelNumber].filter(Boolean).join(" · ") || undefined}
        actions={
          <SlideOver title="Edit equipment" description={item.name} triggerClassName={buttonStyles.secondary} trigger={<><Pencil className="size-3.5" /> Edit</>}>
            <EquipmentForm options={options} equipment={item} />
          </SlideOver>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="grid content-start gap-6 lg:col-span-2">
          <MaintenanceSection tasks={tasks} target={target} assetName={item.name} />
          <RepairsSection repairs={item.repairs} target={target} assetName={item.name} providers={providers} />
          <HistoryTimeline entries={item.maintenanceHistory} />
        </div>

        <div className="grid content-start gap-6">
          <Card title="Details">
            <DetailList
              items={[
                { label: "Next maintenance", value: <DueBadge date={item.nextMaintenanceAt} /> },
                { label: "Last maintenance", value: item.lastMaintenanceAt && formatDate(item.lastMaintenanceAt) },
                { label: "Manufacturer", value: item.manufacturer },
                { label: "Model", value: item.modelNumber },
                { label: "Serial", value: item.serialNumber && <span className="font-mono text-xs">{item.serialNumber}</span> },
                { label: "Purchased", value: item.purchaseDate && formatDate(item.purchaseDate) },
                { label: "Installed", value: item.installationDate && formatDate(item.installationDate) },
                { label: "Price", value: formatMoney(item.purchasePrice) },
              ]}
            />
          </Card>
          <LifespanCard
            start={item.installationDate ?? item.purchaseDate}
            lifespanMonths={item.expectedLifespanMonths}
            warrantyExpiration={item.warrantyExpiration}
          />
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
