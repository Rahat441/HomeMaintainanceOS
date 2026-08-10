import Link from "next/link";
import { EquipmentCondition, HouseComponentType } from "@prisma/client";

import { createHouseComponent, updateHouseComponent } from "@/app/house-components/actions";
import { prisma } from "@/lib/prisma";

const typeLabels: Record<HouseComponentType, string> = {
  ROOF: "Roof",
  LANDSCAPE: "Landscape",
  DRIVEWAY: "Driveway",
  FENCE: "Fence",
  POOL: "Pool",
  SIDING: "Siding",
  DECK: "Deck",
  SYSTEM: "System",
  OTHER: "Other",
};

const conditionLabels: Record<EquipmentCondition, string> = {
  EXCELLENT: "Excellent",
  GOOD: "Good",
  FAIR: "Fair",
  NEEDS_ATTENTION: "Needs attention",
  RETIRED: "Retired",
};

function dateValue(date: Date | null) {
  return date ? date.toISOString().slice(0, 10) : "";
}

function displayDate(date: Date | null) {
  return date ? new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(date) : "Not set";
}

function Field({ children, label }: Readonly<{ children: React.ReactNode; label: string }>) {
  return (
    <label className="grid gap-1.5 text-sm font-medium text-slate-700">
      {label}
      {children}
    </label>
  );
}

function ComponentFields({ component, houses }: Readonly<{ component?: {
  id: string;
  houseId: string;
  type: HouseComponentType;
  name: string;
  location: string | null;
  material: string | null;
  installedAt: Date | null;
  expectedLifespanMonths: number | null;
  condition: EquipmentCondition;
  nextMaintenanceAt: Date | null;
  notes: string | null;
}; houses: { id: string; name: string }[]; }>) {
  const inputClass = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-500 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20";

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Component name *">
        <input className={inputClass} defaultValue={component?.name} name="name" placeholder="e.g. Main roof" required />
      </Field>
      <Field label="House *">
        <select className={inputClass} defaultValue={component?.houseId ?? houses[0]?.id} name="houseId" required>
          {houses.map((house) => <option key={house.id} value={house.id}>{house.name}</option>)}
        </select>
      </Field>
      <Field label="Component type *">
        <select className={inputClass} defaultValue={component?.type ?? HouseComponentType.OTHER} name="type" required>
          {Object.values(HouseComponentType).map((type) => <option key={type} value={type}>{typeLabels[type]}</option>)}
        </select>
      </Field>
      <Field label="Condition *">
        <select className={inputClass} defaultValue={component?.condition ?? EquipmentCondition.GOOD} name="condition" required>
          {Object.values(EquipmentCondition).map((condition) => <option key={condition} value={condition}>{conditionLabels[condition]}</option>)}
        </select>
      </Field>
      <Field label="Location">
        <input className={inputClass} defaultValue={component?.location ?? ""} name="location" />
      </Field>
      <Field label="Material">
        <input className={inputClass} defaultValue={component?.material ?? ""} name="material" />
      </Field>
      <Field label="Installed at">
        <input className={inputClass} defaultValue={dateValue(component?.installedAt ?? null)} name="installedAt" type="date" />
      </Field>
      <Field label="Expected lifespan (months)">
        <input className={inputClass} defaultValue={component?.expectedLifespanMonths ?? ""} min="0" name="expectedLifespanMonths" type="number" />
      </Field>
      <Field label="Next maintenance">
        <input className={inputClass} defaultValue={dateValue(component?.nextMaintenanceAt ?? null)} name="nextMaintenanceAt" type="date" />
      </Field>
      <Field label="Notes">
        <textarea className={`${inputClass} min-h-10 resize-y`} defaultValue={component?.notes ?? ""} name="notes" />
      </Field>
    </div>
  );
}

export default async function HouseComponentsPage() {
  const [houses, components] = await Promise.all([
    prisma.house.findMany({
      where: { deletedAt: null },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.houseComponent.findMany({
      where: { deletedAt: null },
      include: { house: { select: { name: true } } },
      orderBy: [{ type: "asc" }, { name: "asc" }],
    }),
  ]);

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-5 py-10 sm:px-8 lg:px-10 text-slate-900">
      <header className="flex flex-col gap-4 border-b border-slate-200 pb-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.25em] text-cyan-700">HomeOS</p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">House components</h1>
            <p className="mt-2 max-w-2xl text-slate-600">Track roof, landscape, siding and other property components with recurring maintenance.</p>
          </div>
          <Link href="/" className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-900 transition hover:bg-slate-50">Back to equipment</Link>
        </div>
      </header>

      <section className="mt-8 rounded-3xl border border-slate-200 bg-slate-50 p-6 shadow-sm shadow-slate-200/50">
        <details className="group rounded-3xl border border-slate-200 bg-white p-6" open>
          <summary className="flex cursor-pointer items-center justify-between gap-4 text-xl font-semibold text-slate-900 transition group-open:text-cyan-700">
            <span>Add component</span>
            <span className="text-sm text-slate-500">Create a new house asset and keep it on a recurring maintenance schedule.</span>
          </summary>
          <form action={createHouseComponent} className="mt-6 space-y-6">
            <ComponentFields houses={houses} />
            <button className="inline-flex items-center justify-center rounded-2xl bg-cyan-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-600" type="submit">Create component</button>
          </form>
        </details>
      </section>

      <section className="mt-8 space-y-4">
        {components.length ? components.map((component) => (
          <details key={component.id} className="group rounded-3xl border border-slate-200 bg-white p-6 shadow-sm shadow-slate-200/40" open>
            <summary className="flex cursor-pointer items-center justify-between gap-4 text-lg font-semibold text-slate-900 transition group-open:text-cyan-700">
              <div>
                <div>{component.name}</div>
                <p className="mt-1 text-sm text-slate-500">{typeLabels[component.type]} · {component.house.name}</p>
              </div>
              <p className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.15em] text-slate-700">{component.nextMaintenanceAt ? displayDate(component.nextMaintenanceAt) : "No schedule"}</p>
            </summary>
            <div className="mt-6 space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-sm text-slate-600">Material</p>
                  <p className="mt-1 font-medium text-slate-900">{component.material ?? "Not set"}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-600">Location</p>
                  <p className="mt-1 font-medium text-slate-900">{component.location ?? "Not set"}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-600">Condition</p>
                  <p className="mt-1 font-medium text-slate-900">{conditionLabels[component.condition]}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-600">Installed</p>
                  <p className="mt-1 font-medium text-slate-900">{component.installedAt ? displayDate(component.installedAt) : "Not set"}</p>
                </div>
              </div>
              <form action={updateHouseComponent} className="space-y-6">
                <input name="id" type="hidden" value={component.id} />
                <ComponentFields component={component} houses={houses} />
                <button className="inline-flex items-center justify-center rounded-2xl border border-slate-300 bg-slate-100 px-5 py-2.5 text-sm font-semibold text-slate-900 transition hover:bg-slate-200" type="submit">Save changes</button>
              </form>
            </div>
          </details>
        )) : (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">No house components yet. Add one above to begin tracking maintenance.</div>
        )}
      </section>
    </main>
  );
}
