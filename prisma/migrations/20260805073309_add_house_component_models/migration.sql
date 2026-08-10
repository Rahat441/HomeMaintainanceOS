/*
  Warnings:

  - A unique constraint covering the columns `[house_component_id,name]` on the table `maintenance_tasks` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[house_id,name]` on the table `maintenance_tasks` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "HouseComponentType" AS ENUM ('ROOF', 'LANDSCAPE', 'DRIVEWAY', 'FENCE', 'POOL', 'SIDING', 'DECK', 'SYSTEM', 'OTHER');

-- CreateEnum
CREATE TYPE "RepairStatus" AS ENUM ('REPORTED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "DocumentType" AS ENUM ('MANUAL', 'WARRANTY', 'INVOICE', 'INSPECTION_REPORT', 'PHOTO', 'OTHER');

-- CreateEnum
CREATE TYPE "ServiceProviderType" AS ENUM ('CONTRACTOR', 'INSPECTOR', 'VENDOR', 'SERVICE', 'OTHER');

-- DropForeignKey
ALTER TABLE "maintenance_history" DROP CONSTRAINT "maintenance_history_equipment_id_fkey";

-- DropForeignKey
ALTER TABLE "maintenance_tasks" DROP CONSTRAINT "maintenance_tasks_equipment_id_fkey";

-- AlterTable
ALTER TABLE "maintenance_history" ADD COLUMN     "house_component_id" UUID,
ALTER COLUMN "equipment_id" DROP NOT NULL;

-- AlterTable
ALTER TABLE "maintenance_tasks" ADD COLUMN     "house_component_id" UUID,
ADD COLUMN     "house_id" UUID,
ALTER COLUMN "equipment_id" DROP NOT NULL;

-- CreateTable
CREATE TABLE "house_components" (
    "id" UUID NOT NULL,
    "house_id" UUID NOT NULL,
    "type" "HouseComponentType" NOT NULL DEFAULT 'OTHER',
    "name" TEXT NOT NULL,
    "location" TEXT,
    "material" TEXT,
    "installed_at" DATE,
    "expected_lifespan_months" INTEGER,
    "condition" "EquipmentCondition" NOT NULL DEFAULT 'GOOD',
    "last_inspection_at" DATE,
    "next_maintenance_at" DATE,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "house_components_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "service_providers" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "type" "ServiceProviderType" NOT NULL DEFAULT 'CONTRACTOR',
    "phone" TEXT,
    "email" TEXT,
    "address" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "service_providers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "repairs" (
    "id" UUID NOT NULL,
    "house_id" UUID NOT NULL,
    "equipment_id" UUID,
    "house_component_id" UUID,
    "service_provider_id" UUID,
    "name" TEXT NOT NULL,
    "status" "RepairStatus" NOT NULL DEFAULT 'REPORTED',
    "reported_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "started_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "cost" DECIMAL(12,2),
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "repairs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "documents" (
    "id" UUID NOT NULL,
    "house_id" UUID NOT NULL,
    "equipment_id" UUID,
    "house_component_id" UUID,
    "name" TEXT NOT NULL,
    "type" "DocumentType" NOT NULL DEFAULT 'OTHER',
    "url" TEXT,
    "uploaded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "documents_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "house_components_house_id_idx" ON "house_components"("house_id");

-- CreateIndex
CREATE INDEX "house_components_next_maintenance_at_idx" ON "house_components"("next_maintenance_at");

-- CreateIndex
CREATE UNIQUE INDEX "house_components_house_id_name_key" ON "house_components"("house_id", "name");

-- CreateIndex
CREATE INDEX "repairs_house_id_idx" ON "repairs"("house_id");

-- CreateIndex
CREATE INDEX "repairs_equipment_id_idx" ON "repairs"("equipment_id");

-- CreateIndex
CREATE INDEX "repairs_house_component_id_idx" ON "repairs"("house_component_id");

-- CreateIndex
CREATE UNIQUE INDEX "repairs_house_id_name_key" ON "repairs"("house_id", "name");

-- CreateIndex
CREATE INDEX "documents_house_id_idx" ON "documents"("house_id");

-- CreateIndex
CREATE INDEX "documents_equipment_id_idx" ON "documents"("equipment_id");

-- CreateIndex
CREATE INDEX "documents_house_component_id_idx" ON "documents"("house_component_id");

-- CreateIndex
CREATE UNIQUE INDEX "documents_house_id_name_key" ON "documents"("house_id", "name");

-- CreateIndex
CREATE INDEX "maintenance_history_house_component_id_idx" ON "maintenance_history"("house_component_id");

-- CreateIndex
CREATE INDEX "maintenance_tasks_house_id_idx" ON "maintenance_tasks"("house_id");

-- CreateIndex
CREATE INDEX "maintenance_tasks_house_component_id_idx" ON "maintenance_tasks"("house_component_id");

-- CreateIndex
CREATE UNIQUE INDEX "maintenance_tasks_house_component_id_name_key" ON "maintenance_tasks"("house_component_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "maintenance_tasks_house_id_name_key" ON "maintenance_tasks"("house_id", "name");

-- AddForeignKey
ALTER TABLE "house_components" ADD CONSTRAINT "house_components_house_id_fkey" FOREIGN KEY ("house_id") REFERENCES "houses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "repairs" ADD CONSTRAINT "repairs_house_id_fkey" FOREIGN KEY ("house_id") REFERENCES "houses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "repairs" ADD CONSTRAINT "repairs_equipment_id_fkey" FOREIGN KEY ("equipment_id") REFERENCES "equipment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "repairs" ADD CONSTRAINT "repairs_house_component_id_fkey" FOREIGN KEY ("house_component_id") REFERENCES "house_components"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "repairs" ADD CONSTRAINT "repairs_service_provider_id_fkey" FOREIGN KEY ("service_provider_id") REFERENCES "service_providers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "documents" ADD CONSTRAINT "documents_house_id_fkey" FOREIGN KEY ("house_id") REFERENCES "houses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "documents" ADD CONSTRAINT "documents_equipment_id_fkey" FOREIGN KEY ("equipment_id") REFERENCES "equipment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "documents" ADD CONSTRAINT "documents_house_component_id_fkey" FOREIGN KEY ("house_component_id") REFERENCES "house_components"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "maintenance_tasks" ADD CONSTRAINT "maintenance_tasks_equipment_id_fkey" FOREIGN KEY ("equipment_id") REFERENCES "equipment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "maintenance_tasks" ADD CONSTRAINT "maintenance_tasks_house_component_id_fkey" FOREIGN KEY ("house_component_id") REFERENCES "house_components"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "maintenance_tasks" ADD CONSTRAINT "maintenance_tasks_house_id_fkey" FOREIGN KEY ("house_id") REFERENCES "houses"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "maintenance_history" ADD CONSTRAINT "maintenance_history_equipment_id_fkey" FOREIGN KEY ("equipment_id") REFERENCES "equipment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "maintenance_history" ADD CONSTRAINT "maintenance_history_house_component_id_fkey" FOREIGN KEY ("house_component_id") REFERENCES "house_components"("id") ON DELETE SET NULL ON UPDATE CASCADE;
