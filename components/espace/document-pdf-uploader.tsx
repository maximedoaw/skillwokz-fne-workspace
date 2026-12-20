"use client";

import { AlertCircle, FileText, Upload } from "lucide-react";
import { useState, type ChangeEvent } from "react";

import { useDeferredDocumentUploads } from "@/components/espace/deferred-document-upload-provider";

export type UploadedDocument = {
  fileName: string;
  fileSize: number;
  uploadedAt: string;
  extractionStatus?: string;
  ragIndexStatus?: string;
};

type DocumentPdfUploaderProps = {
  currentDocument: UploadedDocument | null;
  downloadHref: string;
  description: string;
  accessNotice: string;
};

const MAX_FILE_SIZE = 8 * 1024 * 1024;

export function DocumentPdfUploader({
  currentDocument,
  downloadHref,
  description,
  accessNotice,
}: DocumentPdfUploaderProps) {
  const [error, setError] = useState("");
  const {
    cvFile,
    setCvFile,
    cvPublicAccessConfirmed,
    setCvPublicAccessConfirmed,
    isCommitting,
    uploadCvNow,
  } = useDeferredDocumentUploads();
  const [isExtractingCv, setIsExtractingCv] = useState(false);
  const [extractedCvPreview, setExtractedCvPreview] = useState("");
  const [extractionError, setExtractionError] = useState("");
  const [isPreviewTruncated, setIsPreviewTruncated] = useState(false);
  const [extractedCharacterCount, setExtractedCharacterCount] = useState(0);
  const [allowAiProcessing, setAllowAiProcessing] = useState(false);
  const [indexWarning, setIndexWarning] = useState("");
  const [extractionStatus, setExtractionStatus] = useState(
    currentDocument?.extractionStatus,
  );
  const [ragIndexStatus, setRagIndexStatus] = useState(
    currentDocument?.ragIndexStatus,
  );

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;

    setError("");
    setExtractedCvPreview("");
    setExtractionError("");
    setIndexWarning("");
    setExtractionStatus("PENDING");
    setRagIndexStatus("PENDING");

    if (
      !file.name.toLowerCase().endsWith(".pdf") ||
      (file.type && file.type !== "application/pdf")
    ) {
      setError("Choisis un document au format PDF.");
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError("Le fichier dépasse la limite de 8 Mo.");
      return;
    }

    setCvFile(file);
  }

  async function extractCvPreview() {
    setIsExtractingCv(true);
    setExtractionError("");
    try {
      const response = await fetch("/api/cv/context", {
        method: "POST",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ allowAiProcessing }),
      });
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(readError(payload, "Le texte du CV n’a pas pu être extrait."));
      }
      if (
        !payload ||
        typeof payload !== "object" ||
        !("preview" in payload) ||
        typeof payload.preview !== "string" ||
        !("characterCount" in payload) ||
        typeof payload.characterCount !== "number" ||
        !("truncated" in payload) ||
        typeof payload.truncated !== "boolean" ||
        !("extractionStatus" in payload) ||
        typeof payload.extractionStatus !== "string" ||
        !("ragIndexStatus" in payload) ||
        typeof payload.ragIndexStatus !== "string" ||
        ("warning" in payload &&
          payload.warning !== undefined &&
          typeof payload.warning !== "string")
      ) {
        throw new Error("Le service a retourné un aperçu de CV invalide.");
      }
      setExtractedCvPreview(payload.preview);
      setExtractedCharacterCount(payload.characterCount);
      setIsPreviewTruncated(payload.truncated);
      setIndexWarning(
        "warning" in payload && typeof payload.warning === "string"
          ? payload.warning
          : "",
      );
      setExtractionStatus(payload.extractionStatus);
      setRagIndexStatus(payload.ragIndexStatus);
    } catch (caughtError) {
      setExtractionError(
        caughtError instanceof Error
          ? caughtError.message
          : "Le texte du CV n’a pas pu être extrait.",
      );
    } finally {
      setIsExtractingCv(false);
    }
  }

  async function uploadAndExtractCv() {
    setExtractionError("");
    const uploaded = await uploadCvNow();
    if (uploaded && allowAiProcessing) {
      await extractCvPreview();
    } else if (uploaded) {
      setIndexWarning(
        "Le CV a été téléversé. L’extraction et l’indexation restent en attente de ton accord.",
      );
    }
  }

  const cvProcessingLabel =
    extractionStatus === "READY" && ragIndexStatus === "READY"
      ? "Texte extrait et index sémantique prêt"
      : extractionStatus === "READY"
        ? "Texte extrait · indexation à relancer"
        : extractionStatus === "PROCESSING"
          ? "Analyse en cours"
          : extractionStatus === "FAILED"
            ? "Analyse à relancer"
            : "Analyse non effectuée";

  return (
    <div className="space-y-4">
      <div className="space-y-3 rounded-lg border border-[#f1d49e] bg-[#fff9ed] p-3 text-sm leading-5 text-[#77400f]">
        <p role="note">{accessNotice}</p>
        <label className="flex cursor-pointer items-start gap-2 font-medium">
          <input
            type="checkbox"
            checked={cvPublicAccessConfirmed}
            disabled={isCommitting}
            onChange={(event) =>
              setCvPublicAccessConfirmed(event.currentTarget.checked)
            }
            className="mt-1 accent-[#087a49]"
          />
          <span>
            Je comprends que toute personne disposant du lien pourra ouvrir ce
            document.
          </span>
        </label>
      </div>
      {currentDocument ? (
        <div className="flex flex-col gap-4 rounded-lg border border-[#a9e3be] bg-[#edfaf1] p-4 sm:flex-row sm:items-center">
          <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-white text-[#087a49]">
            <FileText size={21} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold text-[#163c28]">
              {currentDocument.fileName}
            </p>
            <p className="mt-1 text-sm text-[#4c6957]">
              PDF · {formatFileSize(currentDocument.fileSize)} · ajouté le{" "}
              {new Intl.DateTimeFormat("fr-FR", {
                dateStyle: "medium",
              }).format(new Date(currentDocument.uploadedAt))}
            </p>
            <p className="mt-1 text-xs font-medium text-[#17643a]">
              {cvProcessingLabel}
            </p>
          </div>
          <a
            href={downloadHref}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-11 w-full shrink-0 items-center justify-center rounded-md border border-[#9bd9b2] bg-white px-4 text-sm font-medium text-[#087a49] transition-colors hover:bg-[#f7fcf8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16854d] sm:w-auto"
          >
            Voir mon CV
          </a>
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-[#d6a25f] bg-[#fff9ed] p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <AlertCircle
              size={20}
              className="mt-0.5 shrink-0 text-[#a75a13]"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold text-[#77400f]">
                Ton CV est à ajouter
              </p>
              <p className="mt-1 text-sm leading-5 text-[#845d36]">
                {description} Un fichier PDF de 8 Mo maximum est accepté.
              </p>
            </div>
          </div>
        </div>
      )}

      {cvFile ? (
        <div
          role="status"
          className="flex items-start justify-between gap-3 rounded-md border border-[#b8dec5] bg-[#f0f8f2] p-3 text-sm leading-5 text-[#285c39]"
        >
          <span>
            <span className="font-semibold">{cvFile.name}</span> est prêt à être
            téléversé et analysé.
          </span>
          <button
            type="button"
            disabled={isCommitting}
            onClick={() => setCvFile(null)}
            className="shrink-0 font-semibold underline disabled:cursor-not-allowed disabled:opacity-60"
          >
            Retirer
          </button>
        </div>
      ) : null}

      <div className="space-y-3 rounded-lg border border-[#dce2dc] bg-[#f7f7f3] p-3 text-sm leading-5 text-[#45554a]">
        <p>
          Pour extraire le texte et créer l’index RAG, le PDF et les requêtes de
          recherche liées au CV seront transmis à Google Gemini. Le texte extrait
          et les vecteurs sémantiques seront conservés dans le dossier FNE
          jusqu’au remplacement du CV ou à la suppression du compte.
        </p>
        <label className="flex cursor-pointer items-start gap-2 font-medium">
          <input
            type="checkbox"
            checked={allowAiProcessing}
            disabled={isCommitting || isExtractingCv}
            onChange={(event) =>
              setAllowAiProcessing(event.currentTarget.checked)
            }
            className="mt-1 accent-[#087a49]"
          />
          <span>
            J’accepte ce traitement par Google Gemini pour extraire et indexer
            mon CV.
          </span>
        </label>
      </div>

      {cvFile ? (
        <button
          type="button"
          onClick={() => void uploadAndExtractCv()}
          disabled={isCommitting || !cvPublicAccessConfirmed}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-[#087a49] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#06663d] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Upload size={17} aria-hidden="true" />
          {isCommitting
            ? "Téléversement en cours…"
            : allowAiProcessing
              ? "Téléverser et analyser le CV"
              : "Téléverser le CV"}
        </button>
      ) : currentDocument ? (
        <button
          type="button"
          onClick={() => void extractCvPreview()}
          disabled={isCommitting || isExtractingCv}
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md border border-[#b8d7c1] bg-white px-4 py-2 text-sm font-semibold text-[#17643a] hover:bg-[#f1f8f3] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isExtractingCv ? "Extraction du texte…" : "Afficher le texte extrait"}
        </button>
      ) : null}

      {isExtractingCv ? (
        <p role="status" className="text-sm text-[#526258]">
          Gemini extrait le CV et prépare son index sémantique…
        </p>
      ) : null}
      {indexWarning ? (
        <p role="status" className="text-sm leading-5 text-[#8a591e]">
          {indexWarning}
        </p>
      ) : null}
      {extractionError ? (
        <p role="alert" className="text-sm leading-5 text-[#a62920]">
          {extractionError}
        </p>
      ) : null}
      {extractedCvPreview ? (
        <details className="rounded-lg border border-[#dce2dc] bg-[#f7f7f3] p-3">
          <summary className="cursor-pointer text-sm font-semibold text-[#26392d]">
            Aperçu du texte extrait · {extractedCharacterCount.toLocaleString("fr-FR")} caractères
          </summary>
          <p className="mt-2 text-xs leading-5 text-[#657168]">
            Cet aperçu est visible uniquement dans ton dossier. Le texte et son
            index sont conservés dans la base FNE pour permettre la recherche
            sémantique. Les passages pertinents ne sont transmis à suzanne qu’après
            ton accord au diagnostic.
            {isPreviewTruncated ? " L’aperçu affiché est limité." : ""}
          </p>
          <pre className="mt-3 max-h-56 overflow-y-auto whitespace-pre-wrap break-words rounded-md bg-white p-3 text-xs leading-5 text-[#36443b]">
            {extractedCvPreview}
          </pre>
        </details>
      ) : null}

      <label
        className={`flex min-h-12 items-center justify-center gap-2 rounded-md px-5 py-3 text-center text-sm font-semibold text-white focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#16854d] ${
          !isCommitting
            ? "cursor-pointer bg-[#087a49] transition-colors hover:bg-[#06663d]"
            : "cursor-not-allowed bg-[#7c9685]"
        }`}
      >
        <Upload size={17} aria-hidden="true" />
        <span>
          {cvFile
            ? "Choisir un autre CV"
            : currentDocument
              ? "Remplacer mon CV"
              : "Choisir mon CV (PDF)"}
        </span>
        <input
          type="file"
          accept="application/pdf,.pdf"
          className="sr-only"
          disabled={isCommitting}
          onChange={(event) => void handleFileChange(event)}
        />
      </label>

      {error && (
        <p
          role="alert"
          className="flex items-start gap-2 text-sm leading-5 text-[#a62920]"
        >
          <AlertCircle
            size={17}
            className="mt-0.5 shrink-0"
            aria-hidden="true"
          />
          {error}
        </p>
      )}
    </div>
  );
}

function readError(payload: unknown, fallback: string): string {
  if (
    payload &&
    typeof payload === "object" &&
    "error" in payload &&
    typeof payload.error === "string"
  ) {
    return payload.error;
  }
  return fallback;
}

function formatFileSize(bytes: number) {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} Ko`
    : `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}
