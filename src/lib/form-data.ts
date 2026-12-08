// Shared FormData parsing for server actions.

export function requiredString(formData: FormData, field: string) {
  const value = formData.get(field);

  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${field} is required.`);
  }

  return value.trim();
}

export function optionalString(formData: FormData, field: string) {
  const value = formData.get(field);
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

export function optionalDate(formData: FormData, field: string) {
  const value = optionalString(formData, field);
  if (!value) return null;

  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) {
    throw new Error(`${field} must be a valid date.`);
  }

  return date;
}

export function positiveInteger(formData: FormData, field: string) {
  const value = Number(requiredString(formData, field));

  if (!Number.isInteger(value) || value < 1) {
    throw new Error(`${field} must be a positive whole number.`);
  }

  return value;
}

export function optionalNonNegativeInteger(formData: FormData, field: string) {
  const value = optionalString(formData, field);
  if (!value) return null;

  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 0) {
    throw new Error(`${field} must be a non-negative whole number.`);
  }

  return parsed;
}

/** Returned as a string so Prisma stores it as an exact Decimal. */
export function optionalNonNegativeAmount(formData: FormData, field: string) {
  const value = optionalString(formData, field);
  if (!value) return null;

  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new Error(`${field} must be a non-negative amount.`);
  }

  return value;
}

export function enumValue<T extends string>(formData: FormData, field: string, allowed: Record<string, T>) {
  const value = requiredString(formData, field);

  if (!Object.values(allowed).includes(value as T)) {
    throw new Error(`${field} is invalid.`);
  }

  return value as T;
}
