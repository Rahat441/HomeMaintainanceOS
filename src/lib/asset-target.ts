import { optionalString, requiredString } from "@/lib/form-data";
import { prisma } from "@/lib/prisma";

export type AssetTarget = { houseId: string; equipmentId: string | null; houseComponentId: string | null };

/**
 * Resolves which house/asset a task, repair or document belongs to.
 * Forms either send explicit hidden houseId/equipmentId/houseComponentId
 * fields, or a single "asset" select value: "equipment:<id>",
 * "component:<id>" or "house:<id>" (whole house, no specific asset).
 */
export async function assetTarget(formData: FormData): Promise<AssetTarget> {
  const asset = optionalString(formData, "asset");

  if (!asset) {
    return {
      houseId: requiredString(formData, "houseId"),
      equipmentId: optionalString(formData, "equipmentId"),
      houseComponentId: optionalString(formData, "houseComponentId"),
    };
  }

  const [kind, id] = asset.split(":");

  if (kind === "equipment" && id) {
    const item = await prisma.equipment.findFirstOrThrow({ where: { id, deletedAt: null }, select: { houseId: true } });
    return { houseId: item.houseId, equipmentId: id, houseComponentId: null };
  }

  if (kind === "component" && id) {
    const item = await prisma.houseComponent.findFirstOrThrow({ where: { id, deletedAt: null }, select: { houseId: true } });
    return { houseId: item.houseId, equipmentId: null, houseComponentId: id };
  }

  if (kind === "house" && id) {
    return { houseId: id, equipmentId: null, houseComponentId: null };
  }

  throw new Error("asset is invalid.");
}

/** Value for the asset <select> that matches a record's current owner. */
export function assetValue(record: { houseId: string | null; equipmentId: string | null; houseComponentId: string | null }) {
  if (record.equipmentId) return `equipment:${record.equipmentId}`;
  if (record.houseComponentId) return `component:${record.houseComponentId}`;
  return record.houseId ? `house:${record.houseId}` : "";
}
