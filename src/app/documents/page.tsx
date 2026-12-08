import { DocumentType, type Prisma } from "@prisma/client";
import { ExternalLink, FileImage, FileText, Pencil, Plus, Receipt, ShieldCheck, type LucideIcon } from "lucide-react";
import Link from "next/link";

import { FilterBar } from "@/components/filter-bar";
import { DocumentForm } from "@/components/forms";
import { SlideOver } from "@/components/slide-over";
import { Badge, buttonStyles, Card, EmptyState, PageHeader } from "@/components/ui";
import { documentTypeLabels, formatDate } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { getAssetOptions, ownerInclude, ownerOf } from "@/lib/queries";

export const metadata = { title: "Documents" };

const documentIcons: Record<DocumentType, LucideIcon> = {
  MANUAL: FileText,
  WARRANTY: ShieldCheck,
  INVOICE: Receipt,
  INSPECTION_REPORT: FileText,
  PHOTO: FileImage,
  OTHER: FileText,
};

type Params = { q?: string; type?: string; new?: string };

export default async function DocumentsPage({ searchParams }: Readonly<{ searchParams: Promise<Params> }>) {
  const params = await searchParams;
  const q = params.q?.trim();
  const type = Object.values(DocumentType).includes(params.type as DocumentType) ? (params.type as DocumentType) : undefined;

  const where: Prisma.DocumentWhereInput = {
    deletedAt: null,
    ...(type && { type }),
    ...(q && { OR: [{ name: { contains: q, mode: "insensitive" } }, { notes: { contains: q, mode: "insensitive" } }] }),
  };

  const [documents, total, assetOptions] = await Promise.all([
    prisma.document.findMany({ where, include: ownerInclude, orderBy: [{ uploadedAt: "desc" }, { name: "asc" }] }),
    prisma.document.count({ where: { deletedAt: null } }),
    getAssetOptions(),
  ]);

  const addButton = (
    <SlideOver
      title="Add document"
      description="Link a manual, warranty, invoice or report."
      defaultOpen={params.new === "1"}
      triggerClassName={buttonStyles.primary}
      trigger={<><Plus className="size-4" /> Add document</>}
    >
      <DocumentForm assetOptions={assetOptions} />
    </SlideOver>
  );

  return (
    <>
      <PageHeader title="Documents" description="Manuals, warranties, invoices and reports, linked to the things they belong to." actions={total ? addButton : undefined} />

      {total === 0 ? (
        <EmptyState icon={FileText} title="No documents yet" description="Keep links to manuals, warranties and receipts so they're there when you need them." action={addButton} />
      ) : (
        <>
          <FilterBar
            path="/documents"
            q={q}
            searchPlaceholder="Search documents…"
            selects={[{ name: "type", value: type, placeholder: "All types", options: Object.values(DocumentType).map((t) => ({ value: t, label: documentTypeLabels[t] })) }]}
          />
          <Card>
            {documents.length ? (
              <ul className="divide-y divide-line">
                {documents.map((doc) => {
                  const Icon = documentIcons[doc.type];
                  const owner = ownerOf(doc);
                  return (
                    <li key={doc.id} className="group flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-surface-2/60">
                      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-surface-3 text-fg-soft">
                        <Icon className="size-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        {doc.url ? (
                          <a href={doc.url} target="_blank" rel="noreferrer" className="inline-flex max-w-full items-center gap-1.5 text-sm font-medium text-fg hover:text-accent">
                            <span className="truncate">{doc.name}</span>
                            <ExternalLink className="size-3 shrink-0 text-muted" />
                          </a>
                        ) : (
                          <span className="block truncate text-sm font-medium text-fg">{doc.name}</span>
                        )}
                        <p className="truncate text-xs text-muted">
                          {owner.href ? <Link href={owner.href} className="hover:text-fg">{owner.name}</Link> : owner.name} · Added {formatDate(doc.uploadedAt)}
                        </p>
                      </div>
                      <span className="hidden sm:block"><Badge>{documentTypeLabels[doc.type]}</Badge></span>
                      <SlideOver
                        title="Edit document"
                        description={doc.name}
                        trigger={<Pencil className="size-3.5" />}
                        triggerLabel={`Edit ${doc.name}`}
                        triggerClassName="rounded-md p-1.5 text-muted transition hover:bg-surface-3 hover:text-fg sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100"
                      >
                        <DocumentForm document={doc} assetOptions={assetOptions} />
                      </SlideOver>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <EmptyState compact icon={FileText} title="No matches" description="Try a different search or clear the filters." />
            )}
          </Card>
        </>
      )}
    </>
  );
}
