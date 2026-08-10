import Link from "next/link";
import { EquipmentCondition } from "@prisma/client";

import { createEquipment, updateEquipment } from "@/app/equipment/actions";
import { createMaintenanceTask, markMaintenanceComplete, updateMaintenanceTask } from "@/app/maintenance/actions";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const conditionLabels: Record<EquipmentCondition, string> = {
  EXCELLENT: "Excellent",
  GOOD: "Good",
  FAIR: "Fair",
  NEEDS_ATTENTION: "Needs attention",
  RETIRED: "Retired",
};

const conditionClasses: Record<EquipmentCondition, string> = {
  EXCELLENT: "bg-emerald-400/15 text-emerald-300 ring-emerald-300/20",
  GOOD: "bg-cyan-400/15 text-cyan-300 ring-cyan-300/20",
  FAIR: "bg-amber-400/15 text-amber-300 ring-amber-300/20",
  NEEDS_ATTENTION: "bg-rose-400/15 text-rose-300 ring-rose-300/20",
  RETIRED: "bg-slate-400/15 text-slate-300 ring-slate-300/20",
};

function dateValue(date: Date | null) {
  return date ? date.toISOString().slice(0, 10) : "";
}

function displayDate(date: Date | null) {
  return date
    ? new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(date)
    : "Not set";
}

function Field({ children, label }: Readonly<{ children: React.ReactNode; label: string }>) {
  return (
    <label className="grid gap-1.5 text-sm font-medium text-slate-700">
      {label}
      {children}
    </label>
  );
}

function MaintenanceFields({
  equipmentId,
  houseId,
  task,
}: Readonly<{
  equipmentId: string;
  houseId: string;
  task?: {
    estimatedCost: { toString(): string } | null;
    estimatedDurationMinutes: number | null;
    instructions: string | null;
    name: string;
    nextDueAt: Date;
    recurrenceDays: number;
  };
}>) {
  const inputClass = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-500 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20";

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <input name="equipmentId" type="hidden" value={equipmentId} />
      <input name="houseId" type="hidden" value={houseId} />
      <Field label="Task name *">
        <input className={inputClass} defaultValue={task?.name} name="name" placeholder="e.g. Replace HVAC filter" required />
      </Field>
      <Field label="Repeat every (days) *">
        <input className={inputClass} defaultValue={task?.recurrenceDays ?? 90} min="1" name="recurrenceDays" required type="number" />
      </Field>
      <Field label="Next due date">
        <input className={inputClass} defaultValue={task ? dateValue(task.nextDueAt) : ""} name="nextDueAt" type="date" />
      </Field>
      <Field label="Estimated duration (minutes)">
        <input className={inputClass} defaultValue={task?.estimatedDurationMinutes ?? ""} min="0" name="estimatedDurationMinutes" type="number" />
      </Field>
      <Field label="Estimated cost">
        <input className={inputClass} defaultValue={task?.estimatedCost?.toString() ?? ""} min="0" name="estimatedCost" step="0.01" type="number" />
      </Field>
      <Field label="Instructions">
        <textarea className={`${inputClass} min-h-10 resize-y`} defaultValue={task?.instructions ?? ""} name="instructions" placeholder="What should be checked or replaced?" />
      </Field>
    </div>
  );
}

function EquipmentFields({
  categories,
  equipment,
  houses,
  rooms,
}: Readonly<{
  categories: { id: string; name: string }[];
  equipment?: {
    categoryId: string;
    condition: EquipmentCondition;
    expectedLifespanMonths: number | null;
    houseId: string;
    installationDate: Date | null;
    lastMaintenanceAt: Date | null;
    manufacturer: string | null;
    modelNumber: string | null;
    name: string;
    nextMaintenanceAt: Date | null;
    notes: string | null;
    purchaseDate: Date | null;
    purchasePrice: { toString(): string } | null;
    roomId: string | null;
    serialNumber: string | null;
    warrantyExpiration: Date | null;
  };
  houses: { id: string; name: string }[];
  rooms: { id: string; houseId: string; name: string }[];
}>) {
  const inputClass = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-500 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20";

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Equipment name *">
        <input className={inputClass} defaultValue={equipment?.name} name="name" placeholder="e.g. Main furnace" required />
      </Field>
      <Field label="House *">
        <select className={inputClass} defaultValue={equipment?.houseId ?? houses[0]?.id} name="houseId" required>
          {houses.map((house) => <option key={house.id} value={house.id}>{house.name}</option>)}
        </select>
      </Field>
      <Field label="Category *">
        <select className={inputClass} defaultValue={equipment?.categoryId ?? categories[0]?.id} name="categoryId" required>
          {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
        </select>
      </Field>
      <Field label="Room">
        <select className={inputClass} defaultValue={equipment?.roomId ?? ""} name="roomId">
          <option value="">No room assigned</option>
          {rooms.map((room) => <option key={room.id} value={room.id}>{room.name}</option>)}
        </select>
      </Field>
      <Field label="Condition *">
        <select className={inputClass} defaultValue={equipment?.condition ?? EquipmentCondition.GOOD} name="condition" required>
          {Object.values(EquipmentCondition).map((condition) => <option key={condition} value={condition}>{conditionLabels[condition]}</option>)}
        </select>
      </Field>
      <Field label="Manufacturer">
        <input className={inputClass} defaultValue={equipment?.manufacturer ?? ""} name="manufacturer" placeholder="e.g. Carrier" />
      </Field>
      <Field label="Model number">
        <input className={inputClass} defaultValue={equipment?.modelNumber ?? ""} name="modelNumber" />
      </Field>
      <Field label="Serial number">
        <input className={inputClass} defaultValue={equipment?.serialNumber ?? ""} name="serialNumber" />
      </Field>
      <Field label="Installation date">
        <input className={inputClass} defaultValue={dateValue(equipment?.installationDate ?? null)} name="installationDate" type="date" />
      </Field>
      <Field label="Purchase date">
        <input className={inputClass} defaultValue={dateValue(equipment?.purchaseDate ?? null)} name="purchaseDate" type="date" />
      </Field>
      <Field label="Purchase price">
        <input className={inputClass} defaultValue={equipment?.purchasePrice?.toString() ?? ""} min="0" name="purchasePrice" step="0.01" type="number" />
      </Field>
      <Field label="Expected lifespan (months)">
        <input className={inputClass} defaultValue={equipment?.expectedLifespanMonths ?? ""} min="0" name="expectedLifespanMonths" type="number" />
      </Field>
      <Field label="Warranty expiration">
        <input className={inputClass} defaultValue={dateValue(equipment?.warrantyExpiration ?? null)} name="warrantyExpiration" type="date" />
      </Field>
      <Field label="Last maintenance">
        <input className={inputClass} defaultValue={dateValue(equipment?.lastMaintenanceAt ?? null)} name="lastMaintenanceAt" type="date" />
      </Field>
      <Field label="Next maintenance">
        <input className={inputClass} defaultValue={dateValue(equipment?.nextMaintenanceAt ?? null)} name="nextMaintenanceAt" type="date" />
      </Field>
      <Field label="Notes">
        <textarea className={`${inputClass} min-h-10 resize-y`} defaultValue={equipment?.notes ?? ""} name="notes" />
      </Field>
    </div>
  );
}

export default async function Home() {
  const [houses, categories, rooms, equipment] = await Promise.all([
    prisma.house.findMany({
      where: { deletedAt: null },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.equipmentCategory.findMany({
      where: { deletedAt: null },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.room.findMany({
      where: { deletedAt: null },
      select: { id: true, name: true, houseId: true },
      orderBy: { name: "asc" },
    }),
    prisma.equipment.findMany({
      where: { deletedAt: null },
      include: {
        category: { select: { name: true } },
        room: { select: { name: true } },
        house: { select: { name: true } },
        maintenanceTasks: {
          where: { deletedAt: null },
          orderBy: { nextDueAt: "asc" },
          include: {
            history: {
              where: { deletedAt: null },
              orderBy: { completedAt: "desc" },
              take: 3,
            },
          },
        },
      },
      orderBy: [{ nextMaintenanceAt: "asc" }, { name: "asc" }],
    }),
  ]);

  const today = new Date();
  const dueSoon = equipment.flatMap((item) => item.maintenanceTasks).filter((task) => task.nextDueAt <= today).length;

  return (
    <main className="mx-auto min-h-screen max-w-7xl px-5 py-10 sm:px-8 lg:px-10">
      <header className="flex flex-col gap-5 border-b border-slate-200 pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-cyan-700">HOMEOS</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">Equipment Registry</h1>
          <p className="mt-2 max-w-2xl text-slate-600">Track the systems and appliances that keep your home running.</p>
        </div>
        <div className="grid grid-cols-1 gap-3 text-center sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4 shadow-sm"><p className="text-2xl font-semibold text-slate-900">{equipment.length}</p><p className="text-xs text-slate-500">Assets tracked</p></div>
          <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4 shadow-sm"><p className="text-2xl font-semibold text-cyan-700">{dueSoon}</p><p className="text-xs text-slate-500">Maintenance due</p></div>
        </div>
      </header>

      <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <details className="group" open>
          <summary className="flex cursor-pointer items-center justify-between gap-4 text-lg font-semibold text-slate-900 transition group-open:text-cyan-700">
            <span>Add equipment</span>
            <span className="text-sm text-slate-500">Start with the basics; you can update the rest later.</span>
          </summary>
          <div className="mt-6">
            {houses.length && categories.length ? (
              <form action={createEquipment} className="space-y-6">
                <EquipmentFields categories={categories} houses={houses} rooms={rooms} />
                <button className="rounded-2xl bg-cyan-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-cyan-600" type="submit">Add equipment</button>
              </form>
            ) : (
              <p className="rounded-2xl border border-amber-200 bg-amber-100 p-4 text-sm text-amber-700">Create at least one house and equipment category in Prisma Studio before adding equipment.</p>
            )}
          </div>
        </details>
      </section>

      <section className="mt-10">
        <details className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <summary className="flex cursor-pointer items-center justify-between gap-4 text-xl font-semibold text-slate-900 transition group-open:text-cyan-700">
            <div>
              <div>Your equipment</div>
              <p className="mt-1 text-sm text-slate-500">Every record can hold its identity, condition, warranty, and maintenance dates.</p>
            </div>
            <Link href="/house-components" className="rounded-full border border-cyan-700 bg-cyan-50 px-4 py-2 text-sm font-semibold text-cyan-700 transition hover:bg-cyan-100">House components</Link>
          </summary>
          </details>
          <div className="mt-6 grid gap-4">
            {equipment.map((item) => (
              <article className="rounded-2xl border border-slate-200 bg-slate-50 p-5 shadow-sm" key={item.id}>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2"><h3 className="text-lg font-semibold text-white">{item.name}</h3><span className={`rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${conditionClasses[item.condition]}`}>{conditionLabels[item.condition]}</span></div>
                  <p className="mt-1 text-sm text-slate-400">{item.category.name} · {item.room?.name ?? "No room assigned"} · {item.house.name}</p>
                  {(item.manufacturer || item.modelNumber) && <p className="mt-2 text-sm text-slate-300">{[item.manufacturer, item.modelNumber].filter(Boolean).join(" · ")}</p>}
                </div>
                <div className="text-sm sm:text-right"><p className="text-slate-500">Next maintenance</p><p className="mt-1 font-medium text-slate-200">{displayDate(item.nextMaintenanceAt)}</p></div>
              </div>
              <section className="mt-5 border-t border-slate-800 pt-5">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div><h4 className="font-semibold text-slate-100">Maintenance schedule</h4><p className="mt-1 text-sm text-slate-400">Recurring care for this equipment.</p></div>
                  <span className="rounded-full bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-300">{item.maintenanceTasks.length} tasks</span>
                </div>
                <div className="mt-4 grid gap-3">
                  {item.maintenanceTasks.map((task) => {
                    const isDue = task.nextDueAt <= today;

                    return (
                      <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-4" key={task.id}>
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div>
                            <div className="flex flex-wrap items-center gap-2"><h5 className="font-medium text-white">{task.name}</h5><span className={`rounded-full px-2 py-0.5 text-xs font-medium ${isDue ? "bg-rose-400/15 text-rose-300" : "bg-emerald-400/15 text-emerald-300"}`}>{isDue ? "Due now" : `Due ${displayDate(task.nextDueAt)}`}</span></div>
                            <p className="mt-1 text-sm text-slate-400">Every {task.recurrenceDays} days{task.estimatedDurationMinutes ? ` · about ${task.estimatedDurationMinutes} min` : ""}</p>
                          </div>
                          <form action={markMaintenanceComplete}>
                            <input name="id" type="hidden" value={task.id} />
                            <button className="rounded-lg bg-emerald-300 px-3 py-2 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-200" type="submit">Mark complete</button>
                          </form>
                        </div>
                        {task.instructions && <p className="mt-3 text-sm leading-6 text-slate-300">{task.instructions}</p>}
                        {task.history.length > 0 && <p className="mt-3 text-xs text-slate-500">Recent completions: {task.history.map((entry) => displayDate(entry.completedAt)).join(", ")}</p>}
                        <details className="mt-4 border-t border-slate-800 pt-3">
                          <summary className="cursor-pointer text-sm font-medium text-cyan-300">Edit schedule</summary>
                          <form action={updateMaintenanceTask} className="mt-4">
                            <input name="id" type="hidden" value={task.id} />
                            <MaintenanceFields equipmentId={item.id} houseId={item.houseId} task={task} />
                            <button className="mt-4 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm font-semibold text-white transition hover:border-cyan-400 hover:text-cyan-200" type="submit">Save schedule</button>
                          </form>
                        </details>
                      </div>
                    );
                  })}
                  {!item.maintenanceTasks.length && <p className="rounded-xl border border-dashed border-slate-700 px-4 py-5 text-sm text-slate-400">No maintenance tasks yet.</p>}
                </div>
                <details className="mt-4">
                  <summary className="cursor-pointer text-sm font-medium text-cyan-300">Add maintenance task</summary>
                  <form action={createMaintenanceTask} className="mt-4 rounded-xl border border-slate-800 bg-slate-950/40 p-4">
                    <MaintenanceFields equipmentId={item.id} houseId={item.houseId} />
                    <button className="mt-4 rounded-lg bg-cyan-300 px-3 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-200" type="submit">Add schedule</button>
                  </form>
                </details>
              </section>
              <details className="mt-5 border-t border-slate-800 pt-4">
                <summary className="cursor-pointer text-sm font-medium text-cyan-300">Edit equipment</summary>
                <form action={updateEquipment} className="mt-5">
                  <input name="id" type="hidden" value={item.id} />
                  <EquipmentFields categories={categories} equipment={item} houses={houses} rooms={rooms} />
                  <button className="mt-5 rounded-lg border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-semibold text-white transition hover:border-cyan-400 hover:text-cyan-200" type="submit">Save changes</button>
                </form>
              </details>
            </article>
          ))}
          {!equipment.length && <div className="rounded-2xl border border-dashed border-slate-700 px-6 py-12 text-center text-slate-400">No equipment yet. Add your first system or appliance above.</div>}
        </div>
      </section>
    </main>
  );
}
