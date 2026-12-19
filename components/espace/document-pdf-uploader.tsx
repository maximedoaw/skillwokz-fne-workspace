"use client";

import { AlertCircle, CheckCircle2, FileText, Upload } from "lucide-react";
import { useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";

import { useUploadThing } from "@/components/uploadthing";

export type UploadedDocument = {
  fileName: string;
  fileSize: number;
  uploadedAt: string;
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
  const router = useRouter();
  const [uploadProgress, setUploadProgress] = useState(0);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");
  const [publicAccessConfirmed, setPublicAccessConfirmed] = useState(false);
  const { startUpload, isUploading } = useUploadThing("cvUploader", {
    onUploadProgress: setUploadProgress,
  });

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;

    setNotice("");
    setError("");
    setWarning("");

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

    try {
      const uploadedFiles = await startUpload([file]);
      if (!uploadedFiles?.length) {
        throw new Error("Le service n’a confirmé aucun fichier.");
      }

      const cleanupWarning = uploadedFiles[0].serverData?.cleanupWarning;
      const identifySyncWarning =
        uploadedFiles[0].serverData?.identifySyncWarning;
      setNotice(
        cleanupWarning ??
          (currentDocument
            ? "Ton CV a été remplacé."
            : "Ton CV a bien été ajouté."),
      );
      if (identifySyncWarning) {
        setWarning(identifySyncWarning);
      }
      router.refresh();
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Le téléversement a échoué. Réessaie.",
      );
    }
  }

  return (
    <div className="space-y-4">
      <div className="space-y-3 rounded-lg border border-[#f1d49e] bg-[#fff9ed] p-3 text-sm leading-5 text-[#77400f]">
        <p role="note">{accessNotice}</p>
        <label className="flex cursor-pointer items-start gap-2 font-medium">
          <input
            type="checkbox"
            checked={publicAccessConfirmed}
            onChange={(event) =>
              setPublicAccessConfirmed(event.currentTarget.checked)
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

      <label className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-md bg-[#087a49] px-5 py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-[#06663d] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#16854d]">
        <Upload size={17} aria-hidden="true" />
        <span>
          {isUploading
            ? `Téléversement en cours… ${uploadProgress}%`
            : currentDocument
              ? "Remplacer mon CV"
              : "Choisir mon CV (PDF)"}
        </span>
        <input
          type="file"
          accept="application/pdf,.pdf"
          className="sr-only"
          disabled={isUploading || !publicAccessConfirmed}
          onChange={(event) => void handleFileChange(event)}
        />
      </label>

      {isUploading && (
        <div
          role="progressbar"
          aria-label="Téléversement de ton CV"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={uploadProgress}
          className="h-2 overflow-hidden rounded-full bg-[#e2e8e3]"
        >
          <div
            className="h-full rounded-full bg-[#42dc82] transition-[width]"
            style={{ width: `${uploadProgress}%` }}
          />
        </div>
      )}

      {notice && (
        <p
          role="status"
          className="flex items-start gap-2 text-sm leading-5 text-[#087a49]"
        >
          <CheckCircle2
            size={17}
            className="mt-0.5 shrink-0"
            aria-hidden="true"
          />
          {notice}
        </p>
      )}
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
      {warning && (
        <p
          role="status"
          className="flex items-start gap-2 rounded-md border border-[#f1d49e] bg-[#fff9ed] p-3 text-sm leading-5 text-[#77400f]"
        >
          <AlertCircle
            size={17}
            className="mt-0.5 shrink-0"
            aria-hidden="true"
          />
          {warning}
        </p>
      )}
    </div>
  );
}

function formatFileSize(bytes: number) {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} Ko`
    : `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}
