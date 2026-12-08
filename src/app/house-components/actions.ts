"use server";

import { EquipmentCondition, HouseComponentType } from "@prisma/client";

import { runAction } from "@/lib/action-result";
import {
  enumValue,
  optionalDate,
  optionalNonNegativeInteger,
  optionalString,
  requiredString,
} from "@/lib/form-data";
import { prisma } from "@/lib/prisma";
import { deletedFields } from "@/lib/soft-delete";

function houseComponentValues(formData: FormData) {
  return {
    houseId: requiredString(formData, "houseId"),
    type: enumValue(formData, "type", HouseComponentType),
    name: requiredString(formData, "name"),
    condition: enumValue(formData, "condition", EquipmentCondition),
    location: optionalString(formData, "location"),
    material: optionalString(formData, "material"),
    installedAt: optionalDate(formData, "installedAt"),
    expectedLifespanMonths: optionalNonNegativeInteger(formData, "expectedLifespanMonths"),
    lastInspectionAt: optionalDate(formData, "lastInspectionAt"),
    nextMaintenanceAt: optionalDate(formData, "nextMaintenanceAt"),
    notes: optionalString(formData, "notes"),
  };
}

export async function createHouseComponent(formData: FormData) {
  return runAction(() => prisma.houseComponent.create({ data: houseComponentValues(formData) }));
}

export async function updateHouseComponent(formData: FormData) {
  return runAction(() =>
    prisma.houseComponent.update({
      where: { id: requiredString(formData, "id") },
      data: houseComponentValues(formData),
    }),
  );
}

/** Soft-deletes the component and its maintenance tasks. Repairs and documents are kept. */
export async function deleteHouseComponent(id: string) {
  return runAction(() =>
    prisma.$transaction(async (tx) => {
      const item = await tx.houseComponent.findUniqueOrThrow({ where: { id }, select: { id: true, name: true } });
      const tasks = await tx.maintenanceTask.findMany({ where: { houseComponentId: id, deletedAt: null }, select: { id: true, name: true } });
      for (const task of tasks) {
        await tx.maintenanceTask.update({ where: { id: task.id }, data: deletedFields(task) });
      }
      await tx.houseComponent.update({ where: { id }, data: deletedFields(item) });
    }),
  );
}
