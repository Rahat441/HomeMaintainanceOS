import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";

/**
 * What every form-facing server action returns. Errors are returned instead of
 * thrown, because Next.js hides thrown error messages in production builds.
 */
export type ActionResult = { ok: true } | { ok: false; error: string };

const fieldLabels: Record<string, string> = {
  recurrenceDays: "Repeat interval",
  houseId: "House",
  categoryId: "Category",
  nextDueAt: "Next due date",
  asset: "Asset",
};

function friendlyMessage(error: unknown) {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") return "That name is already used. Pick a different one.";
    if (error.code === "P2025") return "That record no longer exists. Refresh the page.";
  }

  if (error instanceof Error) {
    // Validation messages from form-data.ts start with the raw field name.
    return error.message.replace(/^([a-z]\w*)(?= (is|must))/, (field) => fieldLabels[field] ?? field.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase()));
  }

  return "Something went wrong. Please try again.";
}

/** Runs a mutation, revalidates every page, and converts failures into an ActionResult. */
export async function runAction(mutation: () => Promise<unknown>): Promise<ActionResult> {
  try {
    await mutation();
  } catch (error) {
    console.error(error);
    return { ok: false, error: friendlyMessage(error) };
  }

  revalidatePath("/", "layout");
  return { ok: true };
}
