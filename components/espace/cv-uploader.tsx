"use client";

import {
  DocumentPdfUploader,
  type UploadedDocument,
} from "@/components/espace/document-pdf-uploader";

type DocumentUploaderProps = {
  currentDocument: UploadedDocument | null;
};

export function CvUploader({
  currentDocument,
}: DocumentUploaderProps) {
  return (
    <DocumentPdfUploader
      endpoint="cvUploader"
      documentName="CV"
      currentDocument={currentDocument}
      downloadHref="/api/cv"
      description="Un CV facilite la préparation de ton parcours."
      accessNotice="Ton CV sera accessible à toute personne qui possède son lien public. Vérifie qu’il ne contient pas d’informations que tu ne souhaites pas partager."
    />
  );
}

export function IdentityDocumentUploader({
  currentDocument,
}: DocumentUploaderProps) {
  const isDevelopment = process.env.NODE_ENV === "development";

  return (
    <DocumentPdfUploader
      endpoint="identityUploader"
      documentName="pièce d’identité"
      currentDocument={currentDocument}
      downloadHref="/api/identity-document"
      description="Regroupe le recto et le verso dans un seul PDF si les deux faces sont demandées."
      accessNotice={
        isDevelopment
          ? "En développement, cette pièce sera téléversée publiquement sur UploadThing. Utilise uniquement un document fictif de test, jamais une vraie carte d’identité."
          : undefined
      }
      uploadUnavailableMessage={
        isDevelopment
          ? undefined
          : "Le dépôt de pièce d’identité reste désactivé tant que l’offre active ne prend pas en charge les fichiers privés."
      }
    />
  );
}
