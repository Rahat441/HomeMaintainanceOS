"use client";

import { Check, Loader2 } from "lucide-react";
import { useTransition } from "react";

import { markMaintenanceComplete } from "@/app/maintenance/actions";
import { useToast } from "@/components/toast";

/** Round checkbox-style button that marks a maintenance task complete. */
export function CompleteTaskButton({ taskId, taskName, recurrenceDays }: Readonly<{ taskId: string; taskName: string; recurrenceDays: number }>) {
  const [pending, startTransition] = useTransition();
  const toast = useToast();

  return (
    <button
      type="button"
      disabled={pending}
      title={`Mark “${taskName}” complete`}
      aria-label={`Mark ${taskName} complete`}
      onClick={() => {
        startTransition(async () => {
          const result = await markMaintenanceComplete(taskId).catch(() => ({ ok: false as const, error: "Couldn't reach the server." }));
          if (result.ok) {
            toast(`“${taskName}” done. Next due in ${recurrenceDays} days`);
          } else {
            toast(result.error, "error");
          }
        });
      }}
      className="grid size-5 shrink-0 place-items-center rounded-full border border-line-strong text-transparent transition-colors hover:border-ok hover:text-ok disabled:border-ok"
    >
      {pending ? <Loader2 className="size-3 animate-spin text-ok" /> : <Check className="size-3" strokeWidth={3} />}
    </button>
  );
}
