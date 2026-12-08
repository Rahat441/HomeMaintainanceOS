"use client";

import type { RepairStatus } from "@prisma/client";
import { useTransition } from "react";

import { setRepairStatus } from "@/app/repairs/actions";
import { useToast } from "@/components/toast";
import { repairStatusLabels } from "@/lib/format";

const order: RepairStatus[] = ["REPORTED", "IN_PROGRESS", "COMPLETED", "CANCELLED"];

/** Compact select that moves a repair between board columns. */
export function RepairStatusSelect({ id, status }: Readonly<{ id: string; status: RepairStatus }>) {
  const [pending, startTransition] = useTransition();
  const toast = useToast();

  return (
    <select
      aria-label="Repair status"
      value={status}
      disabled={pending}
      onChange={(event) => {
        const next = event.target.value as RepairStatus;
        startTransition(async () => {
          const result = await setRepairStatus(id, next).catch(() => ({ ok: false as const, error: "Couldn't reach the server." }));
          toast(result.ok ? `Moved to ${repairStatusLabels[next]}` : result.error, result.ok ? "ok" : "error");
        });
      }}
      className="rounded-md border border-line bg-surface-2 px-2 py-1 text-xs text-fg-soft outline-none transition hover:border-line-strong focus:border-accent/60 disabled:opacity-50"
    >
      {order.map((s) => <option key={s} value={s}>{repairStatusLabels[s]}</option>)}
    </select>
  );
}
