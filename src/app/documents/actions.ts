"use server";

import { DocumentType } from "@prisma/client";

import { runAction } from "@/lib/action-result";
import { assetTarget } from "@/lib/asset-target";
import { enumValue, optionalString, requiredString } from "@/lib/form-data";
import { prisma } from "@/lib/prisma";
import { deletedFields } from "@/lib/soft-delete";

function optionalUrl(formData: FormData) {
  const value = optionalString(formData, "url");
  if (!value) return null;

  const withScheme = /^[a-z]+:\/\//i.test(value) ? value : `https://${value}`;
  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    throw new Error("Link must be a valid web address.");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error("Link must start with http:// or https://.");
  }
  return url.toString();
}

async function documentValues(formData: FormData) {
  return {
    ...(await assetTarget(formData)),
    name: requiredString(formData, "name"),
    type: enumValue(formData, "type", DocumentType),
    url: optionalUrl(formData),
    notes: optionalString(formData, "notes"),
  };
}

export async function createDocument(formData: FormData) {
  return runAction(async () => prisma.document.create({ data: await documentValues(formData) }));
}

export async function updateDocument(formData: FormData) {
  return runAction(async () =>
    prisma.document.update({
      where: { id: requiredString(formData, "id") },
      data: await documentValues(formData),
    }),
  );
}

export async function deleteDocument(id: string) {
  return runAction(async () => {
    const doc = await prisma.document.findUniqueOrThrow({ where: { id }, select: { id: true, name: true } });
    await prisma.document.update({ where: { id }, data: deletedFields(doc) });
  });
}
