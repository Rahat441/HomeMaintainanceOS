import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";

export const taskInclude = {
  equipment: { select: { id: true, name: true, houseId: true } },
  houseComponent: { select: { id: true, name: true, houseId: true } },
  history: {
    where: { deletedAt: null },
    orderBy: { completedAt: "desc" },
    take: 3,
    select: { id: true, completedAt: true },
  },
} satisfies Prisma.MaintenanceTaskInclude;

export type TaskWithAsset = Prisma.MaintenanceTaskGetPayload<{ include: typeof taskInclude }>;

export function getTasks(where: Prisma.MaintenanceTaskWhereInput = {}) {
  return prisma.maintenanceTask.findMany({
    where: { deletedAt: null, ...where },
    include: taskInclude,
    orderBy: [{ nextDueAt: "asc" }, { name: "asc" }],
  });
}

/** Lookup lists needed by the equipment & component forms. */
export async function getFormOptions() {
  const [houses, categories, rooms] = await Promise.all([
    prisma.house.findMany({ where: { deletedAt: null }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.equipmentCategory.findMany({ where: { deletedAt: null }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.room.findMany({ where: { deletedAt: null }, select: { id: true, name: true, houseId: true }, orderBy: { name: "asc" } }),
  ]);

  return { houses, categories, rooms };
}

export type FormOptions = Awaited<ReturnType<typeof getFormOptions>>;

/** Every asset a maintenance task can be attached to. */
export async function getAssetOptions() {
  const [houses, equipment, components] = await Promise.all([
    prisma.house.findMany({ where: { deletedAt: null }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.equipment.findMany({ where: { deletedAt: null }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.houseComponent.findMany({ where: { deletedAt: null }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);

  return { houses, equipment, components };
}

export type AssetOptions = Awaited<ReturnType<typeof getAssetOptions>>;

export function getProviderOptions() {
  return prisma.serviceProvider.findMany({ where: { deletedAt: null }, select: { id: true, name: true }, orderBy: { name: "asc" } });
}

/** Display info for whatever a repair/document/task is attached to. Deleted assets are shown but not linked. */
export function ownerOf(record: {
  equipment: { id: string; name: string; deletedAt: Date | null } | null;
  houseComponent: { id: string; name: string; deletedAt: Date | null } | null;
}) {
  const asset = record.equipment
    ? { ...record.equipment, href: `/equipment/${record.equipment.id}` }
    : record.houseComponent
      ? { ...record.houseComponent, href: `/house-components/${record.houseComponent.id}` }
      : null;

  if (!asset) return { name: "Whole house", href: null };
  if (asset.deletedAt) return { name: `${asset.name.replace(/ \[deleted \w+\]$/, "")} (removed)`, href: null };
  return { name: asset.name, href: asset.href };
}

export const ownerInclude = {
  equipment: { select: { id: true, name: true, deletedAt: true } },
  houseComponent: { select: { id: true, name: true, deletedAt: true } },
} as const;
