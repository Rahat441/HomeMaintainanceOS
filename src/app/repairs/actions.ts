"use server";

import { RepairStatus } from "@prisma/client";

import { runAction } from "@/lib/action-result";
import { assetTarget } from "@/lib/asset-target";
import { enumValue, optionalDate, optionalNonNegativeAmount, optionalString, requiredString } from "@/lib/form-data";
import { startOfTodayUTC } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { deletedFields } from "@/lib/soft-delete";

async function repairValues(formData: FormData) {
  const status = enumValue(formData, "status", RepairStatus);
  const today = startOfTodayUTC();
  let startedAt = optionalDate(formData, "startedAt");
  let completedAt = optionalDate(formData, "completedAt");

  // Fill in the obvious dates so the timeline stays consistent.
  if (status === RepairStatus.IN_PROGRESS || status === RepairStatus.COMPLETED) startedAt ??= today;
  if (status === RepairStatus.COMPLETED) completedAt ??= today;

  return {
    ...(await assetTarget(formData)),
    serviceProviderId: optionalString(formData, "serviceProviderId"),
    name: requiredString(formData, "name"),
    status,
    reportedAt: optionalDate(formData, "reportedAt") ?? today,
    startedAt,
    completedAt,
    cost: optionalNonNegativeAmount(formData, "cost"),
    notes: optionalString(formData, "notes"),
  };
}

export async function createRepair(formData: FormData) {
  return runAction(async () => prisma.repair.create({ data: await repairValues(formData) }));
}

export async function updateRepair(formData: FormData) {
  return runAction(async () =>
    prisma.repair.update({
      where: { id: requiredString(formData, "id") },
      data: await repairValues(formData),
    }),
  );
}

/** Quick status change from the repairs board. */
export async function setRepairStatus(id: string, status: RepairStatus) {
  return runAction(async () => {
    if (!Object.values(RepairStatus).includes(status)) throw new Error("status is invalid.");

    const repair = await prisma.repair.findUniqueOrThrow({ where: { id }, select: { startedAt: true, completedAt: true } });
    const today = startOfTodayUTC();

    await prisma.repair.update({
      where: { id },
      data: {
        status,
        startedAt: status === RepairStatus.REPORTED ? null : (repair.startedAt ?? today),
        completedAt: status === RepairStatus.COMPLETED ? (repair.completedAt ?? today) : null,
      },
    });
  });
}

export async function deleteRepair(id: string) {
  return runAction(async () => {
    const repair = await prisma.repair.findUniqueOrThrow({ where: { id }, select: { id: true, name: true } });
    await prisma.repair.update({ where: { id }, data: deletedFields(repair) });
  });
}
