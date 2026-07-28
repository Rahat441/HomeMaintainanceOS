-- CreateTable
CREATE TABLE "maintenance_tasks" (
    "id" UUID NOT NULL,
    "equipment_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "recurrence_days" INTEGER NOT NULL,
    "estimated_cost" DECIMAL(12,2),
    "estimated_duration_minutes" INTEGER,
    "instructions" TEXT,
    "last_completed_at" DATE,
    "next_due_at" DATE NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "maintenance_tasks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "maintenance_history" (
    "id" UUID NOT NULL,
    "maintenance_task_id" UUID NOT NULL,
    "equipment_id" UUID NOT NULL,
    "completed_at" DATE NOT NULL,
    "cost" DECIMAL(12,2),
    "duration_minutes" INTEGER,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "maintenance_history_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "maintenance_tasks_equipment_id_idx" ON "maintenance_tasks"("equipment_id");

-- CreateIndex
CREATE INDEX "maintenance_tasks_next_due_at_idx" ON "maintenance_tasks"("next_due_at");

-- CreateIndex
CREATE UNIQUE INDEX "maintenance_tasks_equipment_id_name_key" ON "maintenance_tasks"("equipment_id", "name");

-- CreateIndex
CREATE INDEX "maintenance_history_maintenance_task_id_idx" ON "maintenance_history"("maintenance_task_id");

-- CreateIndex
CREATE INDEX "maintenance_history_equipment_id_idx" ON "maintenance_history"("equipment_id");

-- CreateIndex
CREATE INDEX "maintenance_history_completed_at_idx" ON "maintenance_history"("completed_at");

-- AddForeignKey
ALTER TABLE "maintenance_tasks" ADD CONSTRAINT "maintenance_tasks_equipment_id_fkey" FOREIGN KEY ("equipment_id") REFERENCES "equipment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "maintenance_history" ADD CONSTRAINT "maintenance_history_maintenance_task_id_fkey" FOREIGN KEY ("maintenance_task_id") REFERENCES "maintenance_tasks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "maintenance_history" ADD CONSTRAINT "maintenance_history_equipment_id_fkey" FOREIGN KEY ("equipment_id") REFERENCES "equipment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
