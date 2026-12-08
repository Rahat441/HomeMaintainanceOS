"use client";

import { Loader2, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState, useTransition } from "react";
import { useFormStatus } from "react-dom";

import { useToast } from "@/components/toast";
import type { ActionResult } from "@/lib/action-result";

const SlideOverContext = createContext<(() => void) | null>(null);

/**
 * A right-hand drawer built on the native <dialog> element.
 * Renders its own trigger button; children are only mounted while open.
 */
export function SlideOver({
  trigger,
  triggerClassName,
  triggerLabel,
  title,
  description,
  children,
  defaultOpen = false,
}: Readonly<{
  trigger: React.ReactNode;
  triggerClassName?: string;
  /** Accessible name when the trigger is icon-only. */
  triggerLabel?: string;
  title: string;
  description?: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}>) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  const show = useCallback(() => {
    setOpen(true);
    dialogRef.current?.showModal();
  }, []);

  const close = useCallback(() => {
    dialogRef.current?.close();
  }, []);

  useEffect(() => {
    if (defaultOpen) show();
  }, [defaultOpen, show]);

  return (
    <>
      <button type="button" className={triggerClassName} onClick={show} aria-label={triggerLabel}>
        {trigger}
      </button>
      <dialog
        ref={dialogRef}
        onClose={() => {
          setOpen(false);
          // Opened via "?new=1" from the New menu: drop the flag so a refresh doesn't reopen it.
          if (defaultOpen) {
            const url = new URL(window.location.href);
            if (url.searchParams.has("new")) {
              url.searchParams.delete("new");
              window.history.replaceState(null, "", url);
            }
          }
        }}
        onClick={(event) => {
          if (event.target === dialogRef.current) close();
        }}
        className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-xl border-l border-line bg-surface p-0 text-fg shadow-2xl shadow-black/60"
      >
        {open && (
          <SlideOverContext.Provider value={close}>
            <div className="flex h-full flex-col">
              <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-5">
                <div>
                  <h2 className="text-base font-semibold text-fg">{title}</h2>
                  {description && <p className="mt-1 text-sm text-muted">{description}</p>}
                </div>
                <button
                  type="button"
                  onClick={close}
                  className="rounded-md p-1.5 text-muted transition-colors hover:bg-surface-2 hover:text-fg"
                  aria-label="Close"
                >
                  <X className="size-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto px-6 py-6">{children}</div>
            </div>
          </SlideOverContext.Provider>
        )}
      </dialog>
    </>
  );
}

/**
 * Form wrapper for server actions: shows errors inline, toasts on success,
 * and closes the surrounding SlideOver (if any).
 */
export function ActionForm({
  action,
  children,
  className,
  successMessage = "Saved",
}: Readonly<{
  action: (formData: FormData) => Promise<ActionResult>;
  children: React.ReactNode;
  className?: string;
  successMessage?: string;
}>) {
  const close = useContext(SlideOverContext);
  const toast = useToast();
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      className={className}
      action={async (formData) => {
        setError(null);
        const result = await action(formData).catch(() => ({ ok: false as const, error: "Couldn't reach the server. Try again." }));
        if (result.ok) {
          toast(successMessage);
          close?.();
        } else {
          setError(result.error);
        }
      }}
    >
      {error && <p className="mb-6 rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}
      {children}
    </form>
  );
}

export function SubmitButton({
  children,
  pendingLabel = "Saving…",
  className,
}: Readonly<{ children: React.ReactNode; pendingLabel?: string; className?: string }>) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={className}>
      {pending ? pendingLabel : children}
    </button>
  );
}

/** Sticky footer for forms inside a SlideOver. `start` sits on the left (e.g. a delete button). */
export function FormFooter({ children, start }: Readonly<{ children: React.ReactNode; start?: React.ReactNode }>) {
  const close = useContext(SlideOverContext);
  return (
    <div className="sticky -bottom-6 -mx-6 mt-8 flex items-center gap-2 border-t border-line bg-surface px-6 py-4">
      <div className="mr-auto">{start}</div>
      {close && (
        <button
          type="button"
          onClick={close}
          className="rounded-lg px-3.5 py-2 text-sm font-medium text-fg-soft transition-colors hover:bg-surface-2 hover:text-fg"
        >
          Cancel
        </button>
      )}
      {children}
    </div>
  );
}

/** Asks for confirmation, runs a delete action, then closes the drawer and optionally navigates away. */
export function DeleteButton({
  action,
  id,
  label,
  redirectTo,
}: Readonly<{
  action: (id: string) => Promise<ActionResult>;
  id: string;
  /** What is being deleted, e.g. "Main furnace". */
  label: string;
  redirectTo?: string;
}>) {
  const close = useContext(SlideOverContext);
  const toast = useToast();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (!window.confirm(`Delete “${label}”? This can't be undone from the app.`)) return;
        startTransition(async () => {
          const result = await action(id).catch(() => ({ ok: false as const, error: "Couldn't reach the server." }));
          if (!result.ok) {
            toast(result.error, "error");
            return;
          }
          toast(`Deleted “${label}”`);
          close?.();
          if (redirectTo) router.push(redirectTo);
        });
      }}
      className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-medium text-danger/90 transition-colors hover:bg-danger/10 hover:text-danger disabled:opacity-50"
    >
      {pending ? <Loader2 className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5" />}
      Delete
    </button>
  );
}
