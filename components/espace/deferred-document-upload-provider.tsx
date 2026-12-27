"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";

import { useUploadThing } from "@/components/uploadthing";
import { workspacePaths } from "@/lib/routes";

type UploadDocument = "CV" | "pièce d’identité";

type DeferredDocumentUploadContextValue = {
  cvFile: File | null;
  identityFile: File | null;
  identityPreviewUrl: string | null;
  identityFileRevision: number;
  cvPublicAccessConfirmed: boolean;
  identityPublicAccessConfirmed: boolean;
  isCommitting: boolean;
  setCvFile: (file: File | null) => void;
  setIdentityFile: (file: File | null) => void;
  setCvPublicAccessConfirmed: (confirmed: boolean) => void;
  setIdentityPublicAccessConfirmed: (confirmed: boolean) => void;
  uploadCvNow: () => Promise<boolean>;
  commitAndNavigate: (href: string) => Promise<void>;
  retryPendingUploads: () => Promise<void>;
};

const DeferredDocumentUploadContext =
  createContext<DeferredDocumentUploadContextValue | null>(null);

export function DeferredDocumentUploadProvider({
  children,
}: {
  children: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [cvFile, setCvFileState] = useState<File | null>(null);
  const [identityFile, setIdentityFileState] = useState<File | null>(null);
  const [identityPreviewUrl, setIdentityPreviewUrl] = useState<string | null>(
    null,
  );
  const [identityFileRevision, setIdentityFileRevision] = useState(0);
  const [cvPublicAccessConfirmed, setCvPublicAccessConfirmedState] =
    useState(false);
  const [
    identityPublicAccessConfirmed,
    setIdentityPublicAccessConfirmedState,
  ] = useState(false);
  const [isCommitting, setIsCommitting] = useState(false);
  const [activeUpload, setActiveUpload] = useState<UploadDocument | null>(
    null,
  );
  const [uploadProgress, setUploadProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [warningMessage, setWarningMessage] = useState("");
  const committingRef = useRef(false);
  const uploadStartedRef = useRef(false);
  const pendingNavigationPathRef = useRef<string | null>(null);
  const identityPreviewUrlRef = useRef<string | null>(null);

  useEffect(
    () => () => {
      if (identityPreviewUrlRef.current) {
        URL.revokeObjectURL(identityPreviewUrlRef.current);
      }
    },
    [],
  );

  const { startUpload: startCvUpload } = useUploadThing("cvUploader", {
    onUploadProgress: setUploadProgress,
  });
  const { startUpload: startIdentityUpload } = useUploadThing(
    "identityDocumentUploader",
    { onUploadProgress: setUploadProgress },
  );

  const setCvFile = useCallback((file: File | null) => {
    setCvFileState(file);
    setErrorMessage("");
  }, []);

  const setIdentityFile = useCallback((file: File | null) => {
    if (identityPreviewUrlRef.current) {
      URL.revokeObjectURL(identityPreviewUrlRef.current);
    }

    const previewUrl = file ? URL.createObjectURL(file) : null;
    identityPreviewUrlRef.current = previewUrl;
    setIdentityFileState(file);
    setIdentityPreviewUrl(previewUrl);
    setIdentityFileRevision((revision) => revision + 1);
    setErrorMessage("");
  }, []);

  const setCvPublicAccessConfirmed = useCallback((confirmed: boolean) => {
    setCvPublicAccessConfirmedState(confirmed);
    setErrorMessage("");
  }, []);

  const setIdentityPublicAccessConfirmed = useCallback(
    (confirmed: boolean) => {
      setIdentityPublicAccessConfirmedState(confirmed);
      setErrorMessage("");
    },
    [],
  );

  const uploadCvNow = useCallback(async () => {
    if (!cvFile || committingRef.current) {
      return false;
    }

    if (!cvPublicAccessConfirmed) {
      setErrorMessage("Confirme l’accès public du CV avant son téléversement.");
      return false;
    }

    committingRef.current = true;
    uploadStartedRef.current = true;
    setIsCommitting(true);
    setActiveUpload("CV");
    setUploadProgress(0);
    setStatusMessage("");
    setErrorMessage("");
    setWarningMessage("");

    try {
      const uploadedFiles = await startCvUpload([cvFile], {
        publicAccessConfirmed: true,
      });
      const uploadedFile = uploadedFiles?.[0];
      if (!uploadedFile) {
        throw new Error("UploadThing n’a confirmé aucun CV.");
      }

      const warnings = [
        uploadedFile.serverData?.cleanupWarning,
        uploadedFile.serverData?.identifySyncWarning,
      ].filter((warning): warning is string => Boolean(warning));

      setCvFileState(null);
      setCvPublicAccessConfirmedState(false);
      setActiveUpload(null);
      setUploadProgress(100);
      setStatusMessage(
        "Le CV est enregistré. Son texte peut maintenant être extrait.",
      );
      setWarningMessage(warnings.join(" "));
      router.refresh();

      window.setTimeout(() => {
        setIsCommitting(false);
        setUploadProgress(0);
        setStatusMessage("");
        setWarningMessage("");
        committingRef.current = false;
        uploadStartedRef.current = false;
      }, 2500);
      return true;
    } catch (caughtError) {
      setActiveUpload(null);
      setStatusMessage("");
      setErrorMessage(
        caughtError instanceof Error
          ? caughtError.message
          : "Le téléversement du CV a échoué. Réessaie.",
      );
      setIsCommitting(false);
      committingRef.current = false;
      uploadStartedRef.current = false;
      return false;
    }
  }, [cvFile, cvPublicAccessConfirmed, router, startCvUpload]);

  const uploadPendingDocuments = useCallback(async () => {
    if (uploadStartedRef.current || (!cvFile && !identityFile)) return;

    if (cvFile && !cvPublicAccessConfirmed) {
      setErrorMessage(
        "Confirme l’accès public du CV avant son téléversement.",
      );
      setIsCommitting(false);
      committingRef.current = false;
      return;
    }

    if (identityFile && !identityPublicAccessConfirmed) {
      setErrorMessage(
        "Confirme l’accès public de la pièce d’identité avant son téléversement.",
      );
      setIsCommitting(false);
      committingRef.current = false;
      return;
    }

    uploadStartedRef.current = true;
    committingRef.current = true;
    setIsCommitting(true);
    setErrorMessage("");
    setWarningMessage("");
    setStatusMessage("");
    setUploadProgress(0);
    const completedUploads: UploadDocument[] = [];
    const warnings: string[] = [];

    try {
      if (cvFile) {
        setActiveUpload("CV");
        const uploadedFiles = await startCvUpload([cvFile], {
          publicAccessConfirmed: true,
        });
        const uploadedFile = uploadedFiles?.[0];
        if (!uploadedFile) {
          throw new Error("UploadThing n’a confirmé aucun CV.");
        }

        completedUploads.push("CV");
        if (uploadedFile.serverData?.cleanupWarning) {
          warnings.push(uploadedFile.serverData.cleanupWarning);
        }
        if (uploadedFile.serverData?.identifySyncWarning) {
          warnings.push(uploadedFile.serverData.identifySyncWarning);
        }
      }

      if (identityFile) {
        setActiveUpload("pièce d’identité");
        setUploadProgress(0);
        const uploadedFiles = await startIdentityUpload([identityFile], {
          publicAccessConfirmed: true,
        });
        const uploadedFile = uploadedFiles?.[0];
        if (!uploadedFile) {
          throw new Error("UploadThing n’a confirmé aucune pièce d’identité.");
        }

        completedUploads.push("pièce d’identité");
        if (uploadedFile.serverData?.cleanupWarning) {
          warnings.push(uploadedFile.serverData.cleanupWarning);
        }
      }

      setActiveUpload(null);
      setUploadProgress(100);
      setStatusMessage(formatCompletedUploads(completedUploads));
      setWarningMessage(warnings.join(" "));

      await new Promise((resolve) => window.setTimeout(resolve, 900));
      setCvFileState(null);
      setIdentityFile(null);
      setCvPublicAccessConfirmedState(false);
      setIdentityPublicAccessConfirmedState(false);
      router.refresh();

      window.setTimeout(() => {
        setIsCommitting(false);
        setActiveUpload(null);
        setUploadProgress(0);
        setStatusMessage("");
        setWarningMessage("");
        committingRef.current = false;
        uploadStartedRef.current = false;
      }, 2500);
    } catch (caughtError) {
      const detail =
        caughtError instanceof Error
          ? caughtError.message
          : "Le téléversement a échoué. Réessaie.";
      const partialUploadNotice = completedUploads.length
        ? `${formatCompletedUploads(completedUploads)} `
        : "";

      setActiveUpload(null);
      setStatusMessage("");
      setErrorMessage(
        `${partialUploadNotice}L’enregistrement des documents a échoué : ${detail}`,
      );
      setIsCommitting(false);
      committingRef.current = false;
      uploadStartedRef.current = false;
    }
  }, [
    cvFile,
    cvPublicAccessConfirmed,
    identityFile,
    identityPublicAccessConfirmed,
    router,
    setIdentityFile,
    startCvUpload,
    startIdentityUpload,
  ]);

  const commitAndNavigate = useCallback(
    async (href: string) => {
      if (committingRef.current) return;

      if (!cvFile && !identityFile) {
        router.push(href);
        return;
      }

      if (cvFile && !cvPublicAccessConfirmed) {
        setErrorMessage(
          "Confirme l’accès public du CV avant de continuer.",
        );
        return;
      }

      if (identityFile && !identityPublicAccessConfirmed) {
        setErrorMessage(
          "Confirme l’accès public de la pièce d’identité avant de continuer.",
        );
        return;
      }

      committingRef.current = true;
      setIsCommitting(true);
      setErrorMessage("");
      setStatusMessage(
        "Ouverture de l’étape suivante; les documents seront envoyés à cette étape…",
      );

      const targetPath = new URL(href, window.location.href).pathname;
      pendingNavigationPathRef.current = targetPath;
      router.push(href);

      if (pathname === targetPath) {
        pendingNavigationPathRef.current = null;
        await uploadPendingDocuments();
      }
    },
    [
      cvFile,
      cvPublicAccessConfirmed,
      identityFile,
      identityPublicAccessConfirmed,
      pathname,
      router,
      uploadPendingDocuments,
    ],
  );

  const retryPendingUploads = useCallback(async () => {
    if (!isDocumentUploadStep(pathname)) return;
    await uploadPendingDocuments();
  }, [pathname, uploadPendingDocuments]);

  useEffect(() => {
    const targetPath = pendingNavigationPathRef.current;
    if (!targetPath || targetPath !== pathname) return;

    pendingNavigationPathRef.current = null;
    void uploadPendingDocuments();
  }, [pathname, uploadPendingDocuments]);

  const value = {
    cvFile,
    identityFile,
    identityPreviewUrl,
    identityFileRevision,
    cvPublicAccessConfirmed,
    identityPublicAccessConfirmed,
    isCommitting,
    setCvFile,
    setIdentityFile,
    setCvPublicAccessConfirmed,
    setIdentityPublicAccessConfirmed,
    uploadCvNow,
    commitAndNavigate,
    retryPendingUploads,
  };

  return (
    <DeferredDocumentUploadContext.Provider value={value}>
      {(isCommitting || statusMessage || errorMessage || warningMessage) && (
        <div className="mx-auto max-w-7xl space-y-2 px-4 pt-3 sm:px-6 lg:px-8">
          {isCommitting && activeUpload ? (
            <p
              role="status"
              aria-live="polite"
              className="rounded-md border border-[#b8dec5] bg-[#f0f8f2] p-3 text-sm text-[#285c39]"
            >
              {uploadProgress >= 100
                ? `Envoi ${activeUpload === "CV" ? "du CV" : "de la pièce d’identité"} terminé; finalisation de l’enregistrement…`
                : `Téléversement ${activeUpload === "CV" ? "du CV" : "de la pièce d’identité"} en cours… ${uploadProgress}%`}
            </p>
          ) : statusMessage ? (
            <p
              role="status"
              aria-live="polite"
              className="rounded-md border border-[#b8dec5] bg-[#f0f8f2] p-3 text-sm text-[#285c39]"
            >
              {statusMessage}
            </p>
          ) : null}
          {isCommitting && activeUpload ? (
            <div
              role="progressbar"
              aria-label={`Téléversement ${activeUpload === "CV" ? "du CV" : "de la pièce d’identité"}`}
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
          ) : null}
          {warningMessage ? (
            <p
              role="status"
              className="rounded-md border border-[#f1d49e] bg-[#fff9ed] p-3 text-sm text-[#77400f]"
            >
              {warningMessage}
            </p>
          ) : null}
          {errorMessage ? (
            <div className="rounded-md border border-[#f0b5b0] bg-[#fff4f3] p-3 text-sm text-[#a62920]">
              <p role="alert">{errorMessage}</p>
              {(cvFile || identityFile) &&
              !isCommitting &&
              isDocumentUploadStep(pathname) ? (
                <button
                  type="button"
                  onClick={() => void retryPendingUploads()}
                  className="mt-2 font-semibold underline"
                >
                  Réessayer l’enregistrement
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      )}
      {children}
    </DeferredDocumentUploadContext.Provider>
  );
}

export function useDeferredDocumentUploads() {
  const context = useContext(DeferredDocumentUploadContext);
  if (!context) {
    throw new Error(
      "useDeferredDocumentUploads must be used within its provider.",
    );
  }
  return context;
}

function formatCompletedUploads(uploads: UploadDocument[]) {
  if (uploads.length === 2) {
    return "Le CV et la pièce d’identité ont été enregistrés.";
  }
  if (uploads[0] === "CV") {
    return "Le CV a été enregistré.";
  }
  return "La pièce d’identité a été enregistrée.";
}

function isDocumentUploadStep(pathname: string) {
  return (
    pathname === workspacePaths.beneficiaryDiagnostic ||
    pathname === workspacePaths.entrepreneurDiagnostic
  );
}
