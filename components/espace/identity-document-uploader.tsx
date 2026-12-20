"use client";

import { AlertCircle, FileText, Upload } from "lucide-react";
import { useState, type ChangeEvent } from "react";

import type { UploadedDocument } from "@/components/espace/document-pdf-uploader";
import { useDeferredDocumentUploads } from "@/components/espace/deferred-document-upload-provider";

type IdentityDocumentUploaderProps = {
  currentDocument: UploadedDocument | null;
  enabled: boolean;
};

const MAX_FILE_SIZE = 8 * 1024 * 1024;
const ALLOWED_FILE_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
]);

export function IdentityDocumentUploader({
  currentDocument,
  enabled,
}: IdentityDocumentUploaderProps) {
  const [error, setError] = useState("");
  const {
    identityFile,
    setIdentityFile,
    identityPublicAccessConfirmed,
    setIdentityPublicAccessConfirmed,
    isCommitting,
  } = useDeferredDocumentUploads();

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;

    setError("");

    if (!ALLOWED_FILE_TYPES.has(file.type)) {
      setError("Choisis une pièce au format PDF, JPG ou PNG.");
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError("Le fichier dépasse la limite de 8 Mo.");
      return;
    }

    setIdentityFile(file);
  }

  return (
    <div className="space-y-4">
      <div className="space-y-3 rounded-lg border border-[#f1d49e] bg-[#fff9ed] p-3 text-sm leading-5 text-[#77400f]">
        <p role="note">
          Ce dépôt est disponible uniquement en développement avec des
          documents fictifs. UploadThing Free stocke les fichiers avec un lien
          public : toute personne qui possède ce lien peut ouvrir la pièce,
          même sans compte FNE. Ne téléverse aucune vraie pièce d’identité.
        </p>
        {enabled ? (
          <label className="flex cursor-pointer items-start gap-2 font-medium">
            <input
              type="checkbox"
              checked={identityPublicAccessConfirmed}
              disabled={isCommitting}
              onChange={(event) =>
                setIdentityPublicAccessConfirmed(event.currentTarget.checked)
              }
              className="mt-1 accent-[#087a49]"
            />
            <span>
              Je confirme utiliser un document fictif et comprends que son
              lien est public.
            </span>
          </label>
        ) : null}
      </div>

      {!enabled ? (
        <p className="text-sm leading-5 text-[#657168]">
          Le dépôt UploadThing de pièces d’identité est désactivé hors
          développement.
        </p>
      ) : currentDocument ? (
        <div className="flex flex-col gap-4 rounded-lg border border-[#a9e3be] bg-[#edfaf1] p-4 sm:flex-row sm:items-center">
          <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-white text-[#087a49]">
            <FileText size={21} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold text-[#163c28]">
              {currentDocument.fileName}
            </p>
            <p className="mt-1 text-sm text-[#4c6957]">
              {formatFileSize(currentDocument.fileSize)} · ajouté le{" "}
              {new Intl.DateTimeFormat("fr-FR", {
                dateStyle: "medium",
              }).format(new Date(currentDocument.uploadedAt))}
            </p>
          </div>
          <a
            href="/api/identity-document"
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-11 w-full shrink-0 items-center justify-center rounded-md border border-[#9bd9b2] bg-white px-4 text-sm font-medium text-[#087a49] transition-colors hover:bg-[#f7fcf8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16854d] sm:w-auto"
          >
            Voir la pièce
          </a>
        </div>
      ) : !identityFile ? (
        <div className="rounded-lg border border-dashed border-[#d6a25f] bg-[#fff9ed] p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <AlertCircle
              size={20}
              className="mt-0.5 shrink-0 text-[#a75a13]"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold text-[#77400f]">
                Aucune pièce téléversée
              </p>
              <p className="mt-1 text-sm leading-5 text-[#845d36]">
                Un fichier PDF, JPG ou PNG de 8 Mo maximum est accepté.
              </p>
            </div>
          </div>
        </div>
      ) : null}

      {identityFile ? (
        <div
          role="status"
          className="flex items-start justify-between gap-3 rounded-md border border-[#b8dec5] bg-[#f0f8f2] p-3 text-sm leading-5 text-[#285c39]"
        >
          <span>
            <span className="font-semibold">{identityFile.name}</span> est
            prêt. Il reste en mémoire dans cette session et sera téléversé
            seulement au passage vers le diagnostic.
          </span>
          <button
            type="button"
            disabled={isCommitting}
            onClick={() => setIdentityFile(null)}
            className="shrink-0 font-semibold underline disabled:cursor-not-allowed disabled:opacity-60"
          >
            Retirer
          </button>
        </div>
      ) : null}

      {enabled ? (
        <label
          className={`flex min-h-12 items-center justify-center gap-2 rounded-md px-5 py-3 text-center text-sm font-semibold text-white focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#16854d] ${
            !isCommitting
              ? "cursor-pointer bg-[#087a49] transition-colors hover:bg-[#06663d]"
              : "cursor-not-allowed bg-[#7c9685]"
          }`}
        >
          <Upload size={17} aria-hidden="true" />
          <span>
            {identityFile
              ? "Choisir une autre pièce"
              : currentDocument
                ? "Remplacer la pièce"
                : "Choisir une pièce (PDF, JPG ou PNG)"}
          </span>
          <input
            type="file"
            accept="application/pdf,image/jpeg,image/png,.pdf,.jpg,.jpeg,.png"
            className="sr-only"
            disabled={isCommitting}
            onChange={(event) => void handleFileChange(event)}
          />
        </label>
      ) : null}

      {error ? (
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
      ) : null}
    </div>
  );
}

function formatFileSize(bytes: number) {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} Ko`
    : `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}
