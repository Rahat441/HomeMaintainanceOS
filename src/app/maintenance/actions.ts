"use server";

import { revalidatePath } from "next/cache";

import { completeMaintenanceTask } from "@/lib/maintenance";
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

function positiveInteger(formData: FormData, field: string) {
  const value = Number(requiredString(formData, field));

  if (!Number.isInteger(value) || value < 1) {
    throw new Error(`${field} must be a positive whole number.`);
  }

  return value;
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

  if (!Number.isFinite(Number(value)) || Number(value) < 0) {
    throw new Error(`${field} must be a non-negative amount.`);
  }

  return value;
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

function taskValues(formData: FormData) {
  const recurrenceDays = positiveInteger(formData, "recurrenceDays");
  const nextDueAt = optionalDate(formData, "nextDueAt") ?? new Date(Date.now() + recurrenceDays * 86_400_000);

  return {
    houseId: requiredString(formData, "houseId"),
    equipmentId: optionalString(formData, "equipmentId"),
    name: requiredString(formData, "name"),
    recurrenceDays,
    estimatedCost: optionalNonNegativeAmount(formData, "estimatedCost"),
    estimatedDurationMinutes: optionalNonNegativeInteger(formData, "estimatedDurationMinutes"),
    instructions: optionalString(formData, "instructions"),
    nextDueAt,
  };
}

export async function createMaintenanceTask(formData: FormData) {
  await prisma.maintenanceTask.create({ data: taskValues(formData) });
  revalidatePath("/");
}

export async function updateMaintenanceTask(formData: FormData) {
  const id = requiredString(formData, "id");

  await prisma.maintenanceTask.update({
    where: { id },
    data: taskValues(formData),
  });

  revalidatePath("/");
}

export async function markMaintenanceComplete(formData: FormData) {
  await completeMaintenanceTask(requiredString(formData, "id"));
  revalidatePath("/");
}
