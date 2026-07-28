import { EquipmentCondition, PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const house = await prisma.house.upsert({
    where: { id: "00000000-0000-4000-8000-000000000001" },
    update: {},
    create: {
      id: "00000000-0000-4000-8000-000000000001",
      name: "Sample Home",
      city: "Your City",
      state: "Your State",
    },
  });

  const [basement, kitchen] = await Promise.all([
    prisma.room.upsert({
      where: { houseId_name: { houseId: house.id, name: "Basement" } },
      update: {},
      create: { houseId: house.id, name: "Basement" },
    }),
    prisma.room.upsert({
      where: { houseId_name: { houseId: house.id, name: "Kitchen" } },
      update: {},
      create: { houseId: house.id, name: "Kitchen" },
    }),
  ]);

  const [hvac, appliances] = await Promise.all([
    prisma.equipmentCategory.upsert({
      where: { name: "Heating & Cooling" },
      update: {},
      create: { name: "Heating & Cooling", description: "HVAC, furnaces, boilers, and air conditioners" },
    }),
    prisma.equipmentCategory.upsert({
      where: { name: "Appliances" },
      update: {},
      create: { name: "Appliances", description: "Major household appliances" },
    }),
  ]);

  await Promise.all([
    prisma.equipment.upsert({
      where: { houseId_name: { houseId: house.id, name: "Sample Furnace" } },
      update: {},
      create: {
        houseId: house.id,
        roomId: basement.id,
        categoryId: hvac.id,
        name: "Sample Furnace",
        manufacturer: "Example HVAC",
        expectedLifespanMonths: 180,
        condition: EquipmentCondition.GOOD,
        nextMaintenanceAt: new Date("2026-10-01"),
      },
    }),
    prisma.equipment.upsert({
      where: { houseId_name: { houseId: house.id, name: "Sample Refrigerator" } },
      update: {},
      create: {
        houseId: house.id,
        roomId: kitchen.id,
        categoryId: appliances.id,
        name: "Sample Refrigerator",
        expectedLifespanMonths: 156,
        condition: EquipmentCondition.GOOD,
      },
    }),
  ]);

  const furnace = await prisma.equipment.findUniqueOrThrow({
    where: { houseId_name: { houseId: house.id, name: "Sample Furnace" } },
  });

  await prisma.maintenanceTask.upsert({
    where: { equipmentId_name: { equipmentId: furnace.id, name: "Replace HVAC filter" } },
    update: {},
    create: {
      equipmentId: furnace.id,
      name: "Replace HVAC filter",
      recurrenceDays: 90,
      estimatedDurationMinutes: 15,
      instructions: "Turn off the system, replace the filter, and note the filter size.",
      nextDueAt: new Date("2026-10-01"),
    },
  });
}

main()
  .then(() => console.info("Seeded the sample HomeOS house."))
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
