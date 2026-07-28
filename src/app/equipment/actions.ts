"use server";

import { EquipmentCondition } from "@prisma/client";
import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";

function requiredString(formData: FormData, field: string) {
  const value = formData.get(field);

  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${field} is required.`);
  }

  return value.trim();
}

function optionalString(formData: FormData, field: string) {
  const value = formData.get(field);
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function optionalDate(formData: FormData, field: string) {
  const value = optionalString(formData, field);

  if (!value) {
    return null;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  if (Number.isNaN(date.getTime())) {
    throw new Error(`${field} must be a valid date.`);
  }

  return date;
}

function optionalNonNegativeInteger(formData: FormData, field: string) {
  const value = optionalString(formData, field);

  if (!value) {
    return null;
  }

  const parsed = Number(value);

  if (!Number.isInteger(parsed) || parsed < 0) {
    throw new Error(`${field} must be a non-negative whole number.`);
  }

  return parsed;
}

function optionalNonNegativeAmount(formData: FormData, field: string) {
  const value = optionalString(formData, field);

  if (!value) {
    return null;
  }

  const parsed = Number(value);

  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new Error(`${field} must be a non-negative amount.`);
  }

  return value;
}

function conditionFrom(formData: FormData) {
  const value = requiredString(formData, "condition");

  if (!Object.values(EquipmentCondition).includes(value as EquipmentCondition)) {
    throw new Error("condition is invalid.");
  }

  return value as EquipmentCondition;
}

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
    condition: conditionFrom(formData),
    lastMaintenanceAt: optionalDate(formData, "lastMaintenanceAt"),
    nextMaintenanceAt: optionalDate(formData, "nextMaintenanceAt"),
    notes: optionalString(formData, "notes"),
  };
}

export async function createEquipment(formData: FormData) {
  await prisma.equipment.create({ data: equipmentValues(formData) });
  revalidatePath("/");
}

export async function updateEquipment(formData: FormData) {
  const id = requiredString(formData, "id");

  await prisma.equipment.update({
    where: { id },
    data: equipmentValues(formData),
  });

  revalidatePath("/");
}
