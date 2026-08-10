import "dotenv/config";
import { EquipmentCondition, HouseComponentType, ServiceProviderType, RepairStatus, DocumentType, PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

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

  const [roofComponent, provider] = await Promise.all([
    prisma.houseComponent.upsert({
      where: { houseId_name: { houseId: house.id, name: "Main roof" } },
      update: {},
      create: {
        houseId: house.id,
        type: HouseComponentType.ROOF,
        name: "Main roof",
        location: "Full house",
        material: "Asphalt shingle",
        installedAt: new Date("2020-05-01"),
        expectedLifespanMonths: 240,
        condition: EquipmentCondition.GOOD,
        nextMaintenanceAt: new Date("2026-10-01"),
      },
    }),
    prisma.serviceProvider.upsert({
      where: { id: "00000000-0000-4000-8000-000000000003" },
      update: {},
      create: {
        id: "00000000-0000-4000-8000-000000000003",
        name: "Example Roofing Co.",
        type: ServiceProviderType.CONTRACTOR,
        phone: "555-123-4567",
        email: "roof@example.com",
      },
    }),
  ]);

  const [furnace, refrigerator] = await Promise.all([
    prisma.equipment.findUniqueOrThrow({
      where: { houseId_name: { houseId: house.id, name: "Sample Furnace" } },
    }),
    prisma.equipment.findUniqueOrThrow({
      where: { houseId_name: { houseId: house.id, name: "Sample Refrigerator" } },
    }),
  ]);

  await Promise.all([
    prisma.maintenanceTask.upsert({
      where: { equipmentId_name: { equipmentId: furnace.id, name: "Replace HVAC filter" } },
      update: {},
      create: {
        equipmentId: furnace.id,
        houseId: house.id,
        name: "Replace HVAC filter",
        recurrenceDays: 90,
        estimatedDurationMinutes: 15,
        instructions: "Turn off the system, replace the filter, and note the filter size.",
        nextDueAt: new Date("2026-10-01"),
      },
    }),
    prisma.repair.upsert({
      where: { houseId_name: { houseId: house.id, name: "Roof repair" } },
      update: {},
      create: {
        houseId: house.id,
        houseComponentId: roofComponent.id,
        serviceProviderId: provider.id,
        name: "Roof repair",
        status: RepairStatus.COMPLETED,
        reportedAt: new Date("2026-06-01"),
        startedAt: new Date("2026-06-05"),
        completedAt: new Date("2026-06-06"),
        cost: 1200.0,
        notes: "Replaced damaged shingles and sealed flashing.",
      },
    }),
    prisma.document.upsert({
      where: { houseId_name: { houseId: house.id, name: "Furnace manual" } },
      update: {},
      create: {
        houseId: house.id,
        equipmentId: furnace.id,
        name: "Furnace manual",
        type: DocumentType.MANUAL,
        url: "https://example.com/furnace-manual.pdf",
        notes: "Manufacturer installation and maintenance guide.",
      },
    }),
  ]);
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
