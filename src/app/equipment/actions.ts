"use server";

import { EquipmentCondition } from "@prisma/client";

import { runAction } from "@/lib/action-result";
import {
  enumValue,
  optionalDate,
  optionalNonNegativeAmount,
  optionalNonNegativeInteger,
  optionalString,
  requiredString,
} from "@/lib/form-data";
import { prisma } from "@/lib/prisma";
import { deletedFields } from "@/lib/soft-delete";

function equipmentValues(formData: FormData) {
  return {
    houseId: requiredString(formData, "houseId"),
    roomId: optionalString(formData, "roomId"),
    categoryId: requiredString(formData, "categoryId"),
    name: requiredString(formData, "name"),
    manufacturer: optionalString(formData, "manufacturer"),
    modelNumber: optionalString(formData, "modelNumber"),
    serialNumber: optionalString(formData, "serialNumber"),
    installationDate: optionalDate(formData, "installationDate"),
    purchaseDate: optionalDate(formData, "purchaseDate"),
    purchasePrice: optionalNonNegativeAmount(formData, "purchasePrice"),
    expectedLifespanMonths: optionalNonNegativeInteger(formData, "expectedLifespanMonths"),
    warrantyExpiration: optionalDate(formData, "warrantyExpiration"),
    condition: enumValue(formData, "condition", EquipmentCondition),
    lastMaintenanceAt: optionalDate(formData, "lastMaintenanceAt"),
    nextMaintenanceAt: optionalDate(formData, "nextMaintenanceAt"),
    notes: optionalString(formData, "notes"),
  };
}

export async function createEquipment(formData: FormData) {
  return runAction(() => prisma.equipment.create({ data: equipmentValues(formData) }));
}

export async function updateEquipment(formData: FormData) {
  return runAction(() =>
    prisma.equipment.update({
      where: { id: requiredString(formData, "id") },
      data: equipmentValues(formData),
    }),
  );
}

/** Soft-deletes the equipment and its maintenance tasks. Repairs and documents are kept. */
export async function deleteEquipment(id: string) {
  return runAction(() =>
    prisma.$transaction(async (tx) => {
      const item = await tx.equipment.findUniqueOrThrow({ where: { id }, select: { id: true, name: true } });
      const tasks = await tx.maintenanceTask.findMany({ where: { equipmentId: id, deletedAt: null }, select: { id: true, name: true } });
      for (const task of tasks) {
        await tx.maintenanceTask.update({ where: { id: task.id }, data: deletedFields(task) });
      }
      await tx.equipment.update({ where: { id }, data: deletedFields(item) });
    }),
  );
}
