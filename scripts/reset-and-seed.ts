import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

async function counts() {
  return {
    maintenanceHistory: await prisma.maintenanceHistory.count(),
    maintenanceTask: await prisma.maintenanceTask.count(),
    documents: await prisma.document.count(),
    repairs: await prisma.repair.count(),
    equipment: await prisma.equipment.count(),
    houseComponents: await prisma.houseComponent.count(),
    equipmentCategories: await prisma.equipmentCategory.count(),
    rooms: await prisma.room.count(),
    serviceProviders: await prisma.serviceProvider.count(),
    houses: await prisma.house.count(),
  };
}

async function dryRun() {
  const c = await counts();
  console.log("Current row counts:", c);
  console.log("Run with '--yes' to delete all rows and then re-run the seed.");
}

async function resetAndSeed() {
  console.log("Deleting rows in safe dependency order...");

  await prisma.maintenanceHistory.deleteMany();
  await prisma.maintenanceTask.deleteMany();
  await prisma.document.deleteMany();
  await prisma.repair.deleteMany();
  await prisma.equipment.deleteMany();
  await prisma.houseComponent.deleteMany();
  await prisma.equipmentCategory.deleteMany();
  await prisma.room.deleteMany();
  await prisma.serviceProvider.deleteMany();
  await prisma.house.deleteMany();

  console.log("All data deleted. Running seed...");

  // Importing the seed module will execute its top-level main() as the seed file currently calls main().
  await import("../prisma/seed");

  console.log("Seed completed.");
}

(async function main() {
  try {
    const argYes = process.argv.includes("--yes");

    if (!argYes) {
      await dryRun();
      process.exit(0);
    }

    await resetAndSeed();
  } catch (err) {
    console.error(err);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
})();
