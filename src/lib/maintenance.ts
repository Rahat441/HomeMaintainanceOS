import { prisma } from "@/lib/prisma";

function startOfToday() {
  const today = new Date();
  return new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
}

function addDays(date: Date, days: number) {
  const nextDate = new Date(date);
  nextDate.setUTCDate(nextDate.getUTCDate() + days);
  return nextDate;
}

export async function completeMaintenanceTask(taskId: string) {
  const completedAt = startOfToday();

  return prisma.$transaction(async (tx) => {
    const task = await tx.maintenanceTask.findFirst({
      where: { id: taskId, deletedAt: null },
      select: { equipmentId: true, houseComponentId: true, recurrenceDays: true },
    });

    if (!task) {
      throw new Error("Maintenance task not found.");
    }

    const nextDueAt = addDays(completedAt, task.recurrenceDays);

    const history = await tx.maintenanceHistory.create({
      data: {
        maintenanceTaskId: taskId,
        equipmentId: task.equipmentId ?? undefined,
        houseComponentId: task.houseComponentId ?? undefined,
        completedAt,
      },
    });

    await tx.maintenanceTask.update({
      where: { id: taskId },
      data: { lastCompletedAt: completedAt, nextDueAt },
    });

    if (task.equipmentId) {
      await tx.equipment.update({
        where: { id: task.equipmentId },
        data: { lastMaintenanceAt: completedAt, nextMaintenanceAt: nextDueAt },
      });
    }

    if (task.houseComponentId) {
      await tx.houseComponent.update({
        where: { id: task.houseComponentId },
        data: { lastInspectionAt: completedAt, nextMaintenanceAt: nextDueAt },
      });
    }

    return history;
  });
}
