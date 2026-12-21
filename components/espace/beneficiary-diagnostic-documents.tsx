"use client";

import { useState } from "react";
import { jsPDF } from "jspdf";
import { AlertCircle, Download, FileText, LoaderCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { DiagnosticApplicationDraft, DiagnosticCompanionState } from "@/lib/diagnostic-documents";
import { beneficiaryDiagnosticOrganizationContext } from "@/lib/beneficiary-diagnostic-context";

export function BeneficiaryDiagnosticDocuments({
  state,
  loading,
  error,
  disabled,
  onPrepare,
}: {
  state: DiagnosticCompanionState | null;
  loading: boolean;
  error: string;
  disabled: boolean;
  onPrepare: () => void;
}) {
  const [exportError, setExportError] = useState("");
  const draft = state?.applicationDraft;
  const referenceChecklists =
    draft?.referenceChecklists.length
      ? draft.referenceChecklists
      : beneficiaryDiagnosticOrganizationContext.referenceChecklists.map(
          (checklist) => ({
            ...checklist,
            items: checklist.items.map((label) => ({
              label,
              status: "to_prepare" as const,
            })),
          }),
        );

  return (
    <section className="space-y-4 rounded-lg border border-[#b8d7c1] bg-[#f2f8f3] p-4">
      <div className="space-y-1">
        <h2 className="text-base font-semibold text-[#22372a]">
          Préparer mon dossier numérique
        </h2>
        <p className="text-sm leading-5 text-[#59645b]">
          Après quelques échanges en chat ou en visio, Suzanne peut préparer
          des documents personnalisés à partir des informations déjà partagées.
          Tu peux ensuite les télécharger en PDF.
        </p>
      </div>

      <Button
        type="button"
        onClick={onPrepare}
        disabled={disabled || loading}
        className="min-h-10 bg-[#087a49] font-semibold text-white hover:bg-[#06663d]"
      >
        {loading ? (
          <>
            <LoaderCircle className="animate-spin" aria-hidden="true" />
            Préparation des documents…
          </>
        ) : draft ? (
          "Actualiser mes documents avec la conversation"
        ) : (
          "Préparer mes documents"
        )}
      </Button>

      {loading ? (
        <p role="status" className="text-sm text-[#59645b]">
          Analyse de l’échange et rédaction des brouillons en cours…
        </p>
      ) : null}
      {error ? (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800"
        >
          <AlertCircle size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
          {error}
        </p>
      ) : null}
      {exportError ? (
        <p role="alert" className="text-sm text-red-800">
          {exportError}
        </p>
      ) : null}

      {state?.summary ? (
        <p className="rounded-md bg-white/80 p-3 text-sm leading-5 text-[#455149]">
          {state.summary}
        </p>
      ) : null}

      {draft ? (
        <div className="space-y-4">
          <p className="text-xs leading-5 text-[#59645b]">
            Ces fichiers sont des brouillons de préparation : ils ne sont ni
            des formulaires officiels ni une soumission au FNE. Vérifie chaque
            information et complète les éléments signalés avant utilisation.
          </p>

          {draft.documents.length > 0 ? (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-[#22372a]">
                Documents préparés
              </h3>
              {draft.documents.map((document) => (
                <DocumentCard
                  key={document.id}
                  document={document}
                  onDownload={() => {
                    try {
                      setExportError("");
                      downloadPdf(document);
                    } catch {
                      setExportError(
                        "Le PDF n’a pas pu être créé. Réessaie ou copie le contenu du document.",
                      );
                    }
                  }}
                />
              ))}
            </div>
          ) : (
            <p className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              L’analyse n’a pas encore produit de document. Ajoute des précisions
              dans la conversation puis relance la préparation.
            </p>
          )}

          {draft.fields.length > 0 ? (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-[#22372a]">
                Informations à compléter ou vérifier
              </h3>
              <ul className="space-y-2">
                {draft.fields.map((field, index) => (
                  <li
                    key={`${field.label}-${index}`}
                    className="rounded-md bg-white/80 p-3 text-sm"
                  >
                    <span className="font-medium text-[#22372a]">
                      {field.label}
                    </span>
                    <span className="ml-2 text-xs text-[#68736b]">
                      {field.status === "provided"
                        ? "Information fournie"
                        : field.status === "to_verify"
                          ? "À vérifier"
                          : "À compléter"}
                    </span>
                    {field.value ? (
                      <p className="mt-1 whitespace-pre-wrap text-[#455149]">
                        {field.value}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {referenceChecklists.length > 0 ? (
            <div className="space-y-3">
              <div>
                <h3 className="text-sm font-semibold text-[#22372a]">
                  Pièces publiées pour le dossier FNE
                </h3>
                <p className="text-xs leading-5 text-[#59645b]">
                  Cette checklist vient des références FNE transmises à
                  l’assistant. Elle est distincte des documents numériques
                  générés ci-dessus.
                </p>
              </div>
              {referenceChecklists.map((checklist) => (
                <section
                  key={checklist.id}
                  className="space-y-2 rounded-md border border-[#dce2dc] bg-white p-3"
                >
                  <h4 className="text-sm font-medium text-[#22372a]">
                    {checklist.title}
                  </h4>
                  {checklist.kind === "agency_submission" ? (
                    <p className="text-xs leading-5 text-[#68736b]">
                      À préparer et à présenter directement en agence. Ne
                      transmets pas de CNI ni de document sensible à l’assistant.
                    </p>
                  ) : null}
                  <ul className="list-disc space-y-1 pl-5 text-sm text-[#455149]">
                    {checklist.items.map((item, index) => (
                      <li key={`${checklist.id}-${index}`}>{item.label}</li>
                    ))}
                  </ul>
                  {checklist.sourceUrls.map((source) => (
                    <a
                      key={source}
                      href={source}
                      target="_blank"
                      rel="noreferrer"
                      className="block break-all text-xs text-[#17643a] underline"
                    >
                      Source officielle : {source}
                    </a>
                  ))}
                </section>
              ))}
            </div>
          ) : null}

          {draft.verificationItems.length > 0 ? (
            <ul className="space-y-1 text-sm text-[#455149]">
              {draft.verificationItems.map((item, index) => (
                <li key={`${index}-${item}`} className="flex gap-2">
                  <span aria-hidden="true">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

function DocumentCard({
  document,
  onDownload,
}: {
  document: DiagnosticApplicationDraft["documents"][number];
  onDownload: () => void;
}) {
  return (
    <article className="space-y-3 rounded-md border border-[#dce2dc] bg-white p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="flex min-w-0 items-center gap-2 text-sm font-medium text-[#22372a]">
          <FileText size={17} className="shrink-0 text-[#087a49]" aria-hidden="true" />
          <span>{document.title}</span>
        </h4>
        <Button
          type="button"
          variant="outline"
          onClick={onDownload}
          className="min-h-9 border-[#b8d7c1] bg-white text-[#17643a]"
          aria-label={`Télécharger ${document.title} en PDF`}
        >
          <Download aria-hidden="true" />
          Télécharger le PDF
        </Button>
      </div>
      {document.sections.length > 0 ? (
        <div className="space-y-3">
          {document.sections.map((section) => (
            <section key={section.id} className="space-y-1">
              <h5 className="text-sm font-semibold text-[#36443b]">
                {section.heading}
              </h5>
              <p className="whitespace-pre-wrap text-sm leading-5 text-[#59645b]">
                {section.content || "À compléter."}
              </p>
            </section>
          ))}
        </div>
      ) : (
        <p className="whitespace-pre-wrap text-sm leading-5 text-[#59645b]">
          {document.content || "À compléter."}
        </p>
      )}
      {document.sourceUrls.length > 0 ? (
        <p className="text-xs text-[#68736b]">
          Références utilisées : {document.sourceUrls.join(", ")}
        </p>
      ) : null}
    </article>
  );
}

function downloadPdf(document: DiagnosticApplicationDraft["documents"][number]) {
  const pdf = new jsPDF({ format: "a4", unit: "mm" });
  const margin = 18;
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const contentWidth = pageWidth - margin * 2;
  const footerY = pageHeight - 12;
  let y = 20;

  const ensurePageSpace = (height: number) => {
    if (y + height > footerY - 5) {
      pdf.addPage();
      y = 20;
    }
  };
  const writeParagraph = (
    text: string,
    {
      font = "normal",
      size = 11,
      lineHeight = 5.5,
      color = [51, 65, 85],
    }: {
      font?: "normal" | "bold";
      size?: number;
      lineHeight?: number;
      color?: [number, number, number];
    } = {},
  ) => {
    pdf.setFont("helvetica", font);
    pdf.setFontSize(size);
    pdf.setTextColor(...color);
    for (const paragraph of text.split(/\r?\n/)) {
      const lines = pdf.splitTextToSize(paragraph || " ", contentWidth);
      for (const line of lines) {
        ensurePageSpace(lineHeight);
        pdf.text(line, margin, y);
        y += lineHeight;
      }
      y += 2;
    }
  };

  writeParagraph("DOCUMENT DE PRÉPARATION — BROUILLON NON OFFICIEL", {
    font: "bold",
    size: 9,
    color: [5, 120, 73],
  });
  y += 3;
  writeParagraph(document.title, {
    font: "bold",
    size: 18,
    lineHeight: 8,
    color: [23, 35, 27],
  });
  y += 3;

  if (document.sections.length > 0) {
    for (const section of document.sections) {
      ensurePageSpace(12);
      writeParagraph(section.heading, {
        font: "bold",
        size: 13,
        lineHeight: 7,
        color: [23, 35, 27],
      });
      writeParagraph(section.content || "À compléter.");
      y += 2;
    }
  } else {
    writeParagraph(document.content || "À compléter.");
  }

  if (document.sourceUrls.length > 0) {
    y += 3;
    writeParagraph("Sources de référence", {
      font: "bold",
      size: 11,
      color: [23, 35, 27],
    });
    document.sourceUrls.forEach((source) => writeParagraph(source, { size: 9 }));
  }

  const pageCount = pdf.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    pdf.setPage(page);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    pdf.setTextColor(100, 116, 139);
    pdf.text(
      "Brouillon de préparation — ne constitue pas un formulaire officiel ni une soumission au FNE.",
      margin,
      footerY,
      { maxWidth: contentWidth },
    );
    pdf.text(`${page}/${pageCount}`, pageWidth - margin, footerY, {
      align: "right",
    });
  }

  const safeTitle =
    document.title
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .toLowerCase() || "document";
  pdf.save(`${safeTitle}-brouillon.pdf`);
}
