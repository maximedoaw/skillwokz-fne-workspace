"use client";

import type { UploadedDocument } from "@/components/espace/document-pdf-uploader";
import { IdentityDocumentUploader } from "@/components/espace/identity-document-uploader";
import { OpenSourceIdentityVerification } from "@/components/espace/open-source-identity-verification";
import { useDeferredDocumentUploads } from "@/components/espace/deferred-document-upload-provider";

type IdentityDocumentSectionProps = {
  currentDocument: UploadedDocument | null;
  uploadEnabled: boolean;
  verificationEnabled: boolean;
  unavailableReason:
    | "disabled"
    | "models_missing"
    | "configuration"
    | "unavailable"
    | null;
};

export function IdentityDocumentSection({
  currentDocument,
  uploadEnabled,
  verificationEnabled,
  unavailableReason,
}: IdentityDocumentSectionProps) {
  const { identityFileRevision } = useDeferredDocumentUploads();

  return (
    <div className="space-y-3">
      <IdentityDocumentUploader
        currentDocument={currentDocument}
        enabled={uploadEnabled}
      />
      <OpenSourceIdentityVerification
        key={identityFileRevision}
        enabled={verificationEnabled}
        unavailableReason={unavailableReason}
      />
    </div>
  );
}
