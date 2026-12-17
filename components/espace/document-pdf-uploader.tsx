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

type UploadEndpoint = "cvUploader" | "identityUploader";

type DocumentPdfUploaderProps = {
  endpoint: UploadEndpoint;
  documentName: "CV" | "pièce d’identité";
  currentDocument: UploadedDocument | null;
  downloadHref: string;
  description: string;
  accessNotice?: string;
  uploadUnavailableMessage?: string;
};

const MAX_FILE_SIZE = 8 * 1024 * 1024;
const IDENTITY_EXTENSIONS = [".pdf", ".jpg", ".jpeg", ".png"];
const IDENTITY_MIME_TYPES = ["application/pdf", "image/jpeg", "image/png"];

export function DocumentPdfUploader({
  endpoint,
  documentName,
  currentDocument,
  downloadHref,
  description,
  accessNotice,
  uploadUnavailableMessage,
}: DocumentPdfUploaderProps) {
  const router = useRouter();
  const [uploadProgress, setUploadProgress] = useState(0);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");
  const [publicAccessConfirmed, setPublicAccessConfirmed] = useState(false);
  const { startUpload, isUploading } = useUploadThing(endpoint, {
    onUploadProgress: setUploadProgress,
  });
  const canUpload = !accessNotice || publicAccessConfirmed;
  const isIdentityDocument = documentName === "pièce d’identité";
  const possessiveName = isIdentityDocument ? "ta pièce d’identité" : "ton CV";
  const uploadLabel = isIdentityDocument
    ? "Choisir ma pièce d’identité (PDF, JPG ou PNG)"
    : "Choisir mon CV (PDF)";
  const replaceLabel = isIdentityDocument
    ? "Remplacer ma pièce d’identité"
    : "Remplacer mon CV";

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;

    setNotice("");
    setError("");
    setWarning("");

    const extension = `.${file.name.split(".").pop()?.toLowerCase() ?? ""}`;
    const allowedExtensions = isIdentityDocument
      ? IDENTITY_EXTENSIONS
      : [".pdf"];
    const allowedMimeTypes = isIdentityDocument
      ? IDENTITY_MIME_TYPES
      : ["application/pdf"];

    if (
      !allowedExtensions.includes(extension) ||
      (file.type && !allowedMimeTypes.includes(file.type))
    ) {
      setError(
        isIdentityDocument
          ? "Choisis un fichier PDF, JPG/JPEG ou PNG."
          : "Choisis un document au format PDF.",
      );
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
          (isIdentityDocument
            ? currentDocument
              ? "La pièce d’identité a été remplacée."
              : "La pièce d’identité a bien été ajoutée."
            : currentDocument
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
      {accessNotice && (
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
              Je comprends que toute personne disposant du lien pourra ouvrir
              ce document.
            </span>
          </label>
        </div>
      )}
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
            Voir {isIdentityDocument ? "ma pièce d’identité" : "mon CV"}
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
                {isIdentityDocument
                  ? "Pièce à fournir si elle est demandée"
                  : "Ton CV est à ajouter"}
              </p>
              <p className="mt-1 text-sm leading-5 text-[#845d36]">
                {description}{" "}
                {isIdentityDocument
                  ? "Un fichier PDF, JPG/JPEG ou PNG de 8 Mo maximum est accepté."
                  : "Un fichier PDF de 8 Mo maximum est accepté."}
              </p>
            </div>
          </div>
        </div>
      )}

      {uploadUnavailableMessage ? (
        <p
          role="status"
          className="rounded-lg border border-[#dce2dc] bg-[#f7f9f7] p-3 text-sm leading-5 text-[#5b665e]"
        >
          {uploadUnavailableMessage}
        </p>
      ) : (
        <label
          className={`flex min-h-12 items-center justify-center gap-2 rounded-md px-5 py-3 text-center text-sm font-semibold text-white transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#16854d] ${
            canUpload
              ? "cursor-pointer bg-[#087a49] hover:bg-[#06663d]"
              : "cursor-not-allowed bg-[#8da99a]"
          }`}
        >
          <Upload size={17} aria-hidden="true" />
          <span>
            {isUploading
              ? `Téléversement en cours… ${uploadProgress}%`
              : currentDocument
                ? replaceLabel
                : uploadLabel}
          </span>
          <input
            type="file"
            accept={
              isIdentityDocument
                ? "application/pdf,.pdf,image/jpeg,.jpg,.jpeg,image/png,.png"
                : "application/pdf,.pdf"
            }
            className="sr-only"
            disabled={isUploading || !canUpload}
            onChange={(event) => void handleFileChange(event)}
          />
        </label>
      )}

      {isUploading && (
        <div
          role="progressbar"
          aria-label={`Téléversement de ${possessiveName}`}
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
