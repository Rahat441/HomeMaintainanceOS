import type { DocumentType, EquipmentCondition, HouseComponentType, RepairStatus, ServiceProviderType } from "@prisma/client";

export const repairStatusLabels: Record<RepairStatus, string> = {
  REPORTED: "Reported",
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

export const documentTypeLabels: Record<DocumentType, string> = {
  MANUAL: "Manual",
  WARRANTY: "Warranty",
  INVOICE: "Invoice",
  INSPECTION_REPORT: "Inspection report",
  PHOTO: "Photo",
  OTHER: "Other",
};

export const providerTypeLabels: Record<ServiceProviderType, string> = {
  CONTRACTOR: "Contractor",
  INSPECTOR: "Inspector",
  VENDOR: "Vendor",
  SERVICE: "Service",
  OTHER: "Other",
};

export const conditionLabels: Record<EquipmentCondition, string> = {
  EXCELLENT: "Excellent",
  GOOD: "Good",
  FAIR: "Fair",
  NEEDS_ATTENTION: "Needs attention",
  RETIRED: "Retired",
};

export const componentTypeLabels: Record<HouseComponentType, string> = {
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

const DAY_MS = 86_400_000;

export function startOfTodayUTC() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

export function addDays(date: Date, days: number) {
  return new Date(date.getTime() + days * DAY_MS);
}

/** Whole days from today until `date` (negative when in the past). */
export function daysUntil(date: Date) {
  return Math.round((date.getTime() - startOfTodayUTC().getTime()) / DAY_MS);
}

/** yyyy-mm-dd for <input type="date"> */
export function dateValue(date: Date | null | undefined) {
  return date ? date.toISOString().slice(0, 10) : "";
}

export function formatDate(date: Date | null | undefined, fallback = "Not set") {
  return date
    ? new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(date)
    : fallback;
}

export function formatMoney(value: { toString(): string } | null | undefined) {
  if (value == null) return null;
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(Number(value.toString()));
}

export function relativeDue(date: Date) {
  const days = daysUntil(date);
  if (days < -1) return `${-days} days overdue`;
  if (days === -1) return "1 day overdue";
  if (days === 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  if (days < 30) return `Due in ${days} days`;
  return `Due ${formatDate(date)}`;
}

export type DueState = "overdue" | "soon" | "later" | "none";

export function dueState(date: Date | null | undefined, soonWithinDays = 7): DueState {
  if (!date) return "none";
  const days = daysUntil(date);
  if (days < 0) return "overdue";
  if (days <= soonWithinDays) return "soon";
  return "later";
}

/** Share of expected lifespan already used (0–1+), or null if unknown. */
export function lifespanUsed(start: Date | null | undefined, lifespanMonths: number | null | undefined) {
  if (!start || !lifespanMonths) return null;
  const monthsElapsed = (Date.now() - start.getTime()) / (DAY_MS * 30.44);
  return Math.max(0, monthsElapsed / lifespanMonths);
}

export function formatAge(start: Date | null | undefined) {
  if (!start) return null;
  const months = Math.floor((Date.now() - start.getTime()) / (DAY_MS * 30.44));
  if (months < 12) return `${months} mo`;
  const years = Math.floor(months / 12);
  const rest = months % 12;
  return rest ? `${years} yr ${rest} mo` : `${years} yr`;
}
