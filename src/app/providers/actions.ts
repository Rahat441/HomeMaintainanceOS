"use server";

import { ServiceProviderType } from "@prisma/client";

import { runAction } from "@/lib/action-result";
import { enumValue, optionalString, requiredString } from "@/lib/form-data";
import { prisma } from "@/lib/prisma";

function optionalEmail(formData: FormData) {
  const value = optionalString(formData, "email");
  if (value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    throw new Error("Email doesn't look valid.");
  }
  return value;
}

function providerValues(formData: FormData) {
  return {
    name: requiredString(formData, "name"),
    type: enumValue(formData, "type", ServiceProviderType),
    phone: optionalString(formData, "phone"),
    email: optionalEmail(formData),
    address: optionalString(formData, "address"),
    notes: optionalString(formData, "notes"),
  };
}

export async function createProvider(formData: FormData) {
  return runAction(() => prisma.serviceProvider.create({ data: providerValues(formData) }));
}

export async function updateProvider(formData: FormData) {
  return runAction(() =>
    prisma.serviceProvider.update({
      where: { id: requiredString(formData, "id") },
      data: providerValues(formData),
    }),
  );
}

/** Soft delete; past repairs keep showing who did the work. */
export async function deleteProvider(id: string) {
  return runAction(() => prisma.serviceProvider.update({ where: { id }, data: { deletedAt: new Date() } }));
}
