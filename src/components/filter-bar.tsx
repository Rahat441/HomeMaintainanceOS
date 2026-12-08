"use client";

import { Search, X } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";

import { cx } from "@/components/ui";

type FilterSelect = {
  name: string;
  value?: string;
  placeholder: string;
  options: { value: string; label: string }[];
};

/** GET form that filters a list page through URL search params. Selects apply instantly. */
export function FilterBar({
  path,
  q,
  searchPlaceholder,
  selects,
}: Readonly<{ path: string; q?: string; searchPlaceholder: string; selects: FilterSelect[] }>) {
  const formRef = useRef<HTMLFormElement>(null);
  const active = Boolean(q) || selects.some((s) => s.value);
  const control = "rounded-lg border border-line bg-surface py-2 text-sm text-fg outline-none transition focus:border-line-strong focus:bg-surface-2";

  return (
    <form ref={formRef} action={path} className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
        <input name="q" defaultValue={q} placeholder={searchPlaceholder} className={cx(control, "w-full pr-3 pl-9 placeholder:text-muted")} />
      </div>
      <div className="flex gap-2">
        {selects.map((select) => (
          <select
            key={select.name}
            name={select.name}
            defaultValue={select.value ?? ""}
            onChange={() => formRef.current?.requestSubmit()}
            className={cx(control, "min-w-0 flex-1 px-3 sm:flex-none", select.value ? "text-fg" : "text-muted")}
          >
            <option value="">{select.placeholder}</option>
            {select.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        ))}
        {active && (
          <Link href={path} className="inline-flex items-center gap-1 rounded-lg px-2.5 text-sm text-muted transition-colors hover:bg-surface-2 hover:text-fg">
            <X className="size-3.5" /> Clear
          </Link>
        )}
      </div>
    </form>
  );
}
