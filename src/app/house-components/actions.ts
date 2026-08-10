"use server";

import { revalidatePath } from "next/cache";
import { EquipmentCondition, HouseComponentType } from "@prisma/client";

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

function houseComponentValues(formData: FormData) {
  return {
    houseId: requiredString(formData, "houseId"),
    type: typeFrom(formData),
    name: requiredString(formData, "name"),
    condition: requiredString(formData, "condition") as EquipmentCondition,
    location: optionalString(formData, "location"),
    material: optionalString(formData, "material"),
    installedAt: optionalDate(formData, "installedAt"),
    expectedLifespanMonths: optionalNonNegativeInteger(formData, "expectedLifespanMonths"),
    nextMaintenanceAt: optionalDate(formData, "nextMaintenanceAt"),
    notes: optionalString(formData, "notes"),
  };
}

function typeFrom(formData: FormData) {
  const value = requiredString(formData, "type");

  if (!Object.values(HouseComponentType).includes(value as HouseComponentType)) {
    throw new Error("type is invalid.");
  }

  return value as HouseComponentType;
}

export async function createHouseComponent(formData: FormData) {
  await prisma.houseComponent.create({ data: houseComponentValues(formData) });
  revalidatePath("/");
}

export async function updateHouseComponent(formData: FormData) {
  const id = requiredString(formData, "id");

  await prisma.houseComponent.update({
    where: { id },
    data: houseComponentValues(formData),
  });

  revalidatePath("/");
}
