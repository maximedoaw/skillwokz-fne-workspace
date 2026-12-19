"use client";

import {
  DocumentPdfUploader,
  type UploadedDocument,
} from "@/components/espace/document-pdf-uploader";

type DocumentUploaderProps = {
  currentDocument: UploadedDocument | null;
};

export function CvUploader({ currentDocument }: DocumentUploaderProps) {
  return (
    <DocumentPdfUploader
      currentDocument={currentDocument}
      downloadHref="/api/cv"
      description="Un CV facilite la préparation de ton parcours."
      accessNotice="Ton CV sera accessible à toute personne qui possède son lien public. Vérifie qu’il ne contient pas d’informations que tu ne souhaites pas partager."
    />
  );
}
