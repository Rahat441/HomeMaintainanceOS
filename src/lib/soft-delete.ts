/**
 * Soft-deleted rows still count toward the (houseId, name) unique indexes,
 * so we rename them on delete to free the name for reuse.
 */
export function deletedFields(record: { id: string; name: string }) {
  return {
    deletedAt: new Date(),
    name: `${record.name} [deleted ${record.id.slice(0, 8)}]`,
  };
}
