import { DocumentType, EquipmentCondition, HouseComponentType, RepairStatus, ServiceProviderType } from "@prisma/client";

import { createDocument, deleteDocument, updateDocument } from "@/app/documents/actions";
import { createEquipment, deleteEquipment, updateEquipment } from "@/app/equipment/actions";
import { createHouseComponent, deleteHouseComponent, updateHouseComponent } from "@/app/house-components/actions";
import { createMaintenanceTask, deleteMaintenanceTask, updateMaintenanceTask } from "@/app/maintenance/actions";
import { createProvider, deleteProvider, updateProvider } from "@/app/providers/actions";
import { createRepair, deleteRepair, updateRepair } from "@/app/repairs/actions";
import { ActionForm, DeleteButton, FormFooter, SubmitButton } from "@/components/slide-over";
import { buttonStyles, Field, FieldGroup, inputClass } from "@/components/ui";
import { assetValue } from "@/lib/asset-target";
import {
  componentTypeLabels,
  conditionLabels,
  dateValue,
  documentTypeLabels,
  providerTypeLabels,
  repairStatusLabels,
} from "@/lib/format";
import type { AssetOptions, FormOptions } from "@/lib/queries";

type DecimalLike = { toString(): string } | null;
type Owner = { houseId: string | null; equipmentId: string | null; houseComponentId: string | null };

function Notice({ children }: Readonly<{ children: React.ReactNode }>) {
  return <p className="rounded-lg border border-warn/30 bg-warn/10 p-4 text-sm text-warn">{children}</p>;
}

/** Hidden owner fields, used when the asset is fixed by the page. */
function OwnerFields({ target }: Readonly<{ target: { houseId: string; equipmentId?: string | null; houseComponentId?: string | null } }>) {
  return (
    <>
      <input type="hidden" name="houseId" value={target.houseId} />
      <input type="hidden" name="equipmentId" value={target.equipmentId ?? ""} />
      <input type="hidden" name="houseComponentId" value={target.houseComponentId ?? ""} />
    </>
  );
}

/** Select for "which asset is this about?". Values are decoded by lib/asset-target.ts. */
function AssetSelect({
  options,
  defaultValue,
  allowHouse,
  label = "For *",
}: Readonly<{ options: AssetOptions; defaultValue?: string; allowHouse?: boolean; label?: string }>) {
  return (
    <Field label={label} className="sm:col-span-2">
      <select className={inputClass} name="asset" required defaultValue={defaultValue ?? (allowHouse && options.houses[0] ? `house:${options.houses[0].id}` : "")}>
        {!allowHouse && <option value="" disabled>Choose equipment or a component…</option>}
        {allowHouse && (
          <optgroup label="Whole house">
            {options.houses.map((h) => <option key={h.id} value={`house:${h.id}`}>{h.name} (general)</option>)}
          </optgroup>
        )}
        {options.equipment.length > 0 && (
          <optgroup label="Equipment">
            {options.equipment.map((e) => <option key={e.id} value={`equipment:${e.id}`}>{e.name}</option>)}
          </optgroup>
        )}
        {options.components.length > 0 && (
          <optgroup label="House components">
            {options.components.map((c) => <option key={c.id} value={`component:${c.id}`}>{c.name}</option>)}
          </optgroup>
        )}
      </select>
    </Field>
  );
}

/* ---------- Equipment ---------- */

export function EquipmentForm({
  options,
  equipment,
}: Readonly<{
  options: FormOptions;
  equipment?: {
    id: string;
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
    purchasePrice: DecimalLike;
    roomId: string | null;
    serialNumber: string | null;
    warrantyExpiration: Date | null;
  };
}>) {
  const { houses, categories, rooms } = options;

  if (!houses.length || !categories.length) {
    return <Notice>Create at least one house and equipment category first (run <code>npm run db:seed</code> or use Prisma Studio).</Notice>;
  }

  return (
    <ActionForm action={equipment ? updateEquipment : createEquipment} successMessage={equipment ? "Equipment saved" : "Equipment added"} className="grid gap-8">
      {equipment && <input type="hidden" name="id" value={equipment.id} />}

      <FieldGroup title="Basics">
        <Field label="Name *" className="sm:col-span-2">
          <input className={inputClass} defaultValue={equipment?.name} name="name" placeholder="e.g. Main furnace" required autoFocus />
        </Field>
        <Field label="Category *">
          <select className={inputClass} defaultValue={equipment?.categoryId ?? categories[0]?.id} name="categoryId" required>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <Field label="Condition *">
          <select className={inputClass} defaultValue={equipment?.condition ?? EquipmentCondition.GOOD} name="condition" required>
            {Object.values(EquipmentCondition).map((c) => <option key={c} value={c}>{conditionLabels[c]}</option>)}
          </select>
        </Field>
        <Field label="House *">
          <select className={inputClass} defaultValue={equipment?.houseId ?? houses[0]?.id} name="houseId" required>
            {houses.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
          </select>
        </Field>
        <Field label="Room">
          <select className={inputClass} defaultValue={equipment?.roomId ?? ""} name="roomId">
            <option value="">No room</option>
            {houses.map((h) => (
              <optgroup key={h.id} label={h.name}>
                {rooms.filter((r) => r.houseId === h.id).map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </optgroup>
            ))}
          </select>
        </Field>
      </FieldGroup>

      <FieldGroup title="Identity">
        <Field label="Manufacturer">
          <input className={inputClass} defaultValue={equipment?.manufacturer ?? ""} name="manufacturer" placeholder="e.g. Carrier" />
        </Field>
        <Field label="Model number">
          <input className={inputClass} defaultValue={equipment?.modelNumber ?? ""} name="modelNumber" />
        </Field>
        <Field label="Serial number" className="sm:col-span-2">
          <input className={inputClass} defaultValue={equipment?.serialNumber ?? ""} name="serialNumber" />
        </Field>
      </FieldGroup>

      <FieldGroup title="Purchase & lifespan">
        <Field label="Purchase date">
          <input className={inputClass} defaultValue={dateValue(equipment?.purchaseDate)} name="purchaseDate" type="date" />
        </Field>
        <Field label="Installation date">
          <input className={inputClass} defaultValue={dateValue(equipment?.installationDate)} name="installationDate" type="date" />
        </Field>
        <Field label="Purchase price ($)">
          <input className={inputClass} defaultValue={equipment?.purchasePrice?.toString() ?? ""} min="0" name="purchasePrice" step="0.01" type="number" />
        </Field>
        <Field label="Expected lifespan (months)">
          <input className={inputClass} defaultValue={equipment?.expectedLifespanMonths ?? ""} min="0" name="expectedLifespanMonths" type="number" />
        </Field>
        <Field label="Warranty expires">
          <input className={inputClass} defaultValue={dateValue(equipment?.warrantyExpiration)} name="warrantyExpiration" type="date" />
        </Field>
      </FieldGroup>

      <FieldGroup title="Maintenance">
        <Field label="Last maintenance">
          <input className={inputClass} defaultValue={dateValue(equipment?.lastMaintenanceAt)} name="lastMaintenanceAt" type="date" />
        </Field>
        <Field label="Next maintenance">
          <input className={inputClass} defaultValue={dateValue(equipment?.nextMaintenanceAt)} name="nextMaintenanceAt" type="date" />
        </Field>
        <Field label="Notes" className="sm:col-span-2">
          <textarea className={`${inputClass} min-h-20 resize-y`} defaultValue={equipment?.notes ?? ""} name="notes" />
        </Field>
      </FieldGroup>

      <FormFooter start={equipment && <DeleteButton action={deleteEquipment} id={equipment.id} label={equipment.name} redirectTo="/equipment" />}>
        <SubmitButton className={buttonStyles.primary}>{equipment ? "Save changes" : "Add equipment"}</SubmitButton>
      </FormFooter>
    </ActionForm>
  );
}

/* ---------- House components ---------- */

export function ComponentForm({
  houses,
  component,
}: Readonly<{
  houses: { id: string; name: string }[];
  component?: {
    id: string;
    houseId: string;
    type: HouseComponentType;
    name: string;
    location: string | null;
    material: string | null;
    installedAt: Date | null;
    expectedLifespanMonths: number | null;
    condition: EquipmentCondition;
    lastInspectionAt: Date | null;
    nextMaintenanceAt: Date | null;
    notes: string | null;
  };
}>) {
  if (!houses.length) return <Notice>Create a house first.</Notice>;

  return (
    <ActionForm action={component ? updateHouseComponent : createHouseComponent} successMessage={component ? "Component saved" : "Component added"} className="grid gap-8">
      {component && <input type="hidden" name="id" value={component.id} />}

      <FieldGroup title="Basics">
        <Field label="Name *" className="sm:col-span-2">
          <input className={inputClass} defaultValue={component?.name} name="name" placeholder="e.g. Main roof" required autoFocus />
        </Field>
        <Field label="Type *">
          <select className={inputClass} defaultValue={component?.type ?? HouseComponentType.OTHER} name="type" required>
            {Object.values(HouseComponentType).map((t) => <option key={t} value={t}>{componentTypeLabels[t]}</option>)}
          </select>
        </Field>
        <Field label="Condition *">
          <select className={inputClass} defaultValue={component?.condition ?? EquipmentCondition.GOOD} name="condition" required>
            {Object.values(EquipmentCondition).map((c) => <option key={c} value={c}>{conditionLabels[c]}</option>)}
          </select>
        </Field>
        <Field label="House *">
          <select className={inputClass} defaultValue={component?.houseId ?? houses[0]?.id} name="houseId" required>
            {houses.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
          </select>
        </Field>
        <Field label="Location">
          <input className={inputClass} defaultValue={component?.location ?? ""} name="location" placeholder="e.g. Backyard" />
        </Field>
        <Field label="Material" className="sm:col-span-2">
          <input className={inputClass} defaultValue={component?.material ?? ""} name="material" placeholder="e.g. Asphalt shingle" />
        </Field>
      </FieldGroup>

      <FieldGroup title="Lifespan & inspection">
        <Field label="Installed">
          <input className={inputClass} defaultValue={dateValue(component?.installedAt)} name="installedAt" type="date" />
        </Field>
        <Field label="Expected lifespan (months)">
          <input className={inputClass} defaultValue={component?.expectedLifespanMonths ?? ""} min="0" name="expectedLifespanMonths" type="number" />
        </Field>
        <Field label="Last inspection">
          <input className={inputClass} defaultValue={dateValue(component?.lastInspectionAt)} name="lastInspectionAt" type="date" />
        </Field>
        <Field label="Next maintenance">
          <input className={inputClass} defaultValue={dateValue(component?.nextMaintenanceAt)} name="nextMaintenanceAt" type="date" />
        </Field>
        <Field label="Notes" className="sm:col-span-2">
          <textarea className={`${inputClass} min-h-20 resize-y`} defaultValue={component?.notes ?? ""} name="notes" />
        </Field>
      </FieldGroup>

      <FormFooter start={component && <DeleteButton action={deleteHouseComponent} id={component.id} label={component.name} redirectTo="/house-components" />}>
        <SubmitButton className={buttonStyles.primary}>{component ? "Save changes" : "Add component"}</SubmitButton>
      </FormFooter>
    </ActionForm>
  );
}

/* ---------- Maintenance tasks ---------- */

export function TaskForm({
  task,
  target,
  assetOptions,
}: Readonly<{
  task?: {
    id: string;
    name: string;
    recurrenceDays: number;
    nextDueAt: Date;
    estimatedCost: DecimalLike;
    estimatedDurationMinutes: number | null;
    instructions: string | null;
  };
  /** Fixed owner of the task (used on asset detail pages and when editing). */
  target?: { houseId: string; equipmentId?: string | null; houseComponentId?: string | null };
  /** When given instead of `target`, the user picks the asset. */
  assetOptions?: AssetOptions;
}>) {
  if (assetOptions && !assetOptions.equipment.length && !assetOptions.components.length) {
    return <Notice>Add some equipment or a house component first.</Notice>;
  }

  return (
    <ActionForm action={task ? updateMaintenanceTask : createMaintenanceTask} successMessage={task ? "Task saved" : "Task added"} className="grid gap-8">
      {task && <input type="hidden" name="id" value={task.id} />}
      {target && <OwnerFields target={target} />}

      <FieldGroup title="Task">
        <Field label="Task name *" className="sm:col-span-2">
          <input className={inputClass} defaultValue={task?.name} name="name" placeholder="e.g. Replace HVAC filter" required autoFocus />
        </Field>
        {assetOptions && !target && <AssetSelect options={assetOptions} />}
        <Field label="Repeat every (days) *">
          <input className={inputClass} defaultValue={task?.recurrenceDays ?? 90} min="1" name="recurrenceDays" required type="number" />
        </Field>
        <Field label="Next due" hint={task ? undefined : "Defaults to one interval from today"}>
          <input className={inputClass} defaultValue={dateValue(task?.nextDueAt)} name="nextDueAt" type="date" />
        </Field>
        <Field label="Estimated duration (min)">
          <input className={inputClass} defaultValue={task?.estimatedDurationMinutes ?? ""} min="0" name="estimatedDurationMinutes" type="number" />
        </Field>
        <Field label="Estimated cost ($)">
          <input className={inputClass} defaultValue={task?.estimatedCost?.toString() ?? ""} min="0" name="estimatedCost" step="0.01" type="number" />
        </Field>
        <Field label="Instructions" className="sm:col-span-2">
          <textarea className={`${inputClass} min-h-24 resize-y`} defaultValue={task?.instructions ?? ""} name="instructions" placeholder="What should be checked or replaced?" />
        </Field>
      </FieldGroup>

      <FormFooter start={task && <DeleteButton action={deleteMaintenanceTask} id={task.id} label={task.name} />}>
        <SubmitButton className={buttonStyles.primary}>{task ? "Save task" : "Add task"}</SubmitButton>
      </FormFooter>
    </ActionForm>
  );
}

/* ---------- Repairs ---------- */

export function RepairForm({
  repair,
  target,
  assetOptions,
  providers,
}: Readonly<{
  repair?: Owner & {
    id: string;
    name: string;
    status: RepairStatus;
    serviceProviderId: string | null;
    reportedAt: Date;
    startedAt: Date | null;
    completedAt: Date | null;
    cost: DecimalLike;
    notes: string | null;
  };
  target?: { houseId: string; equipmentId?: string | null; houseComponentId?: string | null };
  assetOptions?: AssetOptions;
  providers: { id: string; name: string }[];
}>) {
  return (
    <ActionForm action={repair ? updateRepair : createRepair} successMessage={repair ? "Repair saved" : "Repair logged"} className="grid gap-8">
      {repair && <input type="hidden" name="id" value={repair.id} />}
      {target && <OwnerFields target={target} />}

      <FieldGroup title="What happened">
        <Field label="Title *" className="sm:col-span-2">
          <input className={inputClass} defaultValue={repair?.name} name="name" placeholder="e.g. Furnace igniter replaced" required autoFocus />
        </Field>
        {assetOptions && !target && <AssetSelect options={assetOptions} allowHouse defaultValue={repair ? assetValue(repair) : undefined} />}
        <Field label="Status *">
          <select className={inputClass} name="status" defaultValue={repair?.status ?? RepairStatus.REPORTED} required>
            {Object.values(RepairStatus).map((s) => <option key={s} value={s}>{repairStatusLabels[s]}</option>)}
          </select>
        </Field>
        <Field label="Provider">
          <select className={inputClass} name="serviceProviderId" defaultValue={repair?.serviceProviderId ?? ""}>
            <option value="">DIY / not set</option>
            {providers.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </Field>
      </FieldGroup>

      <FieldGroup title="Dates & cost">
        <Field label="Reported" hint={repair ? undefined : "Defaults to today"}>
          <input className={inputClass} type="date" name="reportedAt" defaultValue={dateValue(repair?.reportedAt)} />
        </Field>
        <Field label="Cost ($)">
          <input className={inputClass} type="number" min="0" step="0.01" name="cost" defaultValue={repair?.cost?.toString() ?? ""} />
        </Field>
        <Field label="Started">
          <input className={inputClass} type="date" name="startedAt" defaultValue={dateValue(repair?.startedAt)} />
        </Field>
        <Field label="Completed">
          <input className={inputClass} type="date" name="completedAt" defaultValue={dateValue(repair?.completedAt)} />
        </Field>
        <Field label="Notes" className="sm:col-span-2">
          <textarea className={`${inputClass} min-h-24 resize-y`} name="notes" defaultValue={repair?.notes ?? ""} placeholder="Symptoms, what was done, part numbers…" />
        </Field>
      </FieldGroup>

      <FormFooter start={repair && <DeleteButton action={deleteRepair} id={repair.id} label={repair.name} />}>
        <SubmitButton className={buttonStyles.primary}>{repair ? "Save repair" : "Log repair"}</SubmitButton>
      </FormFooter>
    </ActionForm>
  );
}

/* ---------- Documents ---------- */

export function DocumentForm({
  document,
  target,
  assetOptions,
}: Readonly<{
  document?: Owner & { id: string; name: string; type: DocumentType; url: string | null; notes: string | null };
  target?: { houseId: string; equipmentId?: string | null; houseComponentId?: string | null };
  assetOptions?: AssetOptions;
}>) {
  return (
    <ActionForm action={document ? updateDocument : createDocument} successMessage={document ? "Document saved" : "Document added"} className="grid gap-8">
      {document && <input type="hidden" name="id" value={document.id} />}
      {target && <OwnerFields target={target} />}

      <FieldGroup title="Document">
        <Field label="Name *" className="sm:col-span-2">
          <input className={inputClass} defaultValue={document?.name} name="name" placeholder="e.g. Furnace owner's manual" required autoFocus />
        </Field>
        {assetOptions && !target && <AssetSelect options={assetOptions} allowHouse label="Belongs to *" defaultValue={document ? assetValue(document) : undefined} />}
        <Field label="Type *">
          <select className={inputClass} name="type" defaultValue={document?.type ?? DocumentType.MANUAL} required>
            {Object.values(DocumentType).map((t) => <option key={t} value={t}>{documentTypeLabels[t]}</option>)}
          </select>
        </Field>
        <Field label="Link" hint="Google Drive, Dropbox, manufacturer site…">
          <input className={inputClass} name="url" defaultValue={document?.url ?? ""} placeholder="https://…" inputMode="url" />
        </Field>
        <Field label="Notes" className="sm:col-span-2">
          <textarea className={`${inputClass} min-h-20 resize-y`} name="notes" defaultValue={document?.notes ?? ""} />
        </Field>
      </FieldGroup>

      <FormFooter start={document && <DeleteButton action={deleteDocument} id={document.id} label={document.name} />}>
        <SubmitButton className={buttonStyles.primary}>{document ? "Save document" : "Add document"}</SubmitButton>
      </FormFooter>
    </ActionForm>
  );
}

/* ---------- Service providers ---------- */

export function ProviderForm({
  provider,
}: Readonly<{
  provider?: {
    id: string;
    name: string;
    type: ServiceProviderType;
    phone: string | null;
    email: string | null;
    address: string | null;
    notes: string | null;
  };
}>) {
  return (
    <ActionForm action={provider ? updateProvider : createProvider} successMessage={provider ? "Provider saved" : "Provider added"} className="grid gap-8">
      {provider && <input type="hidden" name="id" value={provider.id} />}

      <FieldGroup title="Provider">
        <Field label="Name *" className="sm:col-span-2">
          <input className={inputClass} defaultValue={provider?.name} name="name" placeholder="e.g. Reliable Heating & Air" required autoFocus />
        </Field>
        <Field label="Type *">
          <select className={inputClass} name="type" defaultValue={provider?.type ?? ServiceProviderType.CONTRACTOR} required>
            {Object.values(ServiceProviderType).map((t) => <option key={t} value={t}>{providerTypeLabels[t]}</option>)}
          </select>
        </Field>
        <Field label="Phone">
          <input className={inputClass} type="tel" name="phone" defaultValue={provider?.phone ?? ""} />
        </Field>
        <Field label="Email" className="sm:col-span-2">
          <input className={inputClass} type="email" name="email" defaultValue={provider?.email ?? ""} />
        </Field>
        <Field label="Address" className="sm:col-span-2">
          <input className={inputClass} name="address" defaultValue={provider?.address ?? ""} />
        </Field>
        <Field label="Notes" className="sm:col-span-2">
          <textarea className={`${inputClass} min-h-20 resize-y`} name="notes" defaultValue={provider?.notes ?? ""} placeholder="Specialties, rates, who to ask for…" />
        </Field>
      </FieldGroup>

      <FormFooter start={provider && <DeleteButton action={deleteProvider} id={provider.id} label={provider.name} />}>
        <SubmitButton className={buttonStyles.primary}>{provider ? "Save provider" : "Add provider"}</SubmitButton>
      </FormFooter>
    </ActionForm>
  );
}
