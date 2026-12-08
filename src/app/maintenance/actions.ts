"use server";

import { runAction } from "@/lib/action-result";
import { assetTarget } from "@/lib/asset-target";
import {
  optionalDate,
  optionalNonNegativeAmount,
  optionalNonNegativeInteger,
  optionalString,
  positiveInteger,
  requiredString,
} from "@/lib/form-data";
import { completeMaintenanceTask } from "@/lib/maintenance";
import { prisma } from "@/lib/prisma";
import { deletedFields } from "@/lib/soft-delete";

async function taskValues(formData: FormData) {
  const recurrenceDays = positiveInteger(formData, "recurrenceDays");
  const nextDueAt = optionalDate(formData, "nextDueAt") ?? new Date(Date.now() + recurrenceDays * 86_400_000);

  return {
    ...(await assetTarget(formData)),
    name: requiredString(formData, "name"),
    recurrenceDays,
    estimatedCost: optionalNonNegativeAmount(formData, "estimatedCost"),
    estimatedDurationMinutes: optionalNonNegativeInteger(formData, "estimatedDurationMinutes"),
    instructions: optionalString(formData, "instructions"),
    nextDueAt,
  };
}

export async function createMaintenanceTask(formData: FormData) {
  return runAction(async () => prisma.maintenanceTask.create({ data: await taskValues(formData) }));
}

export async function updateMaintenanceTask(formData: FormData) {
  return runAction(async () =>
    prisma.maintenanceTask.update({
      where: { id: requiredString(formData, "id") },
      data: await taskValues(formData),
    }),
  );
}

export async function markMaintenanceComplete(id: string) {
  return runAction(() => completeMaintenanceTask(id));
}

export async function deleteMaintenanceTask(id: string) {
  return runAction(async () => {
    const task = await prisma.maintenanceTask.findUniqueOrThrow({ where: { id }, select: { id: true, name: true } });
    await prisma.maintenanceTask.update({ where: { id }, data: deletedFields(task) });
  });
}
