import { eq } from "drizzle-orm";
import { createUploadthing, type FileRouter } from "uploadthing/next";
import { UTApi, UploadThingError } from "uploadthing/server";
import { z } from "zod";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  beneficiaryCv,
  beneficiaryCvChunk,
  beneficiaryIdentityDocument,
  onboardingProfile,
} from "@/lib/db/schema";
import { isOnboardingComplete } from "@/lib/onboarding";
import { syncIdentifyDocument } from "@/lib/skillwokz-identify";

const upload = createUploadthing();

async function requireBeneficiaryUserId(requestHeaders: Headers) {
  return requireCompleteProfileUserId(
    requestHeaders,
    ["beneficiary"],
    "Un profil chercheur d’emploi complété est nécessaire pour déposer un CV.",
  );
}

async function requireIdentityDocumentUserId(requestHeaders: Headers) {
  return requireCompleteProfileUserId(
    requestHeaders,
    ["beneficiary", "entrepreneur"],
    "Un profil bénéficiaire ou porteur de projet complété est nécessaire pour déposer une pièce d’identité.",
  );
}

async function requireCompleteProfileUserId(
  requestHeaders: Headers,
  allowedProfileTypes: readonly ("beneficiary" | "entrepreneur")[],
  errorMessage: string,
) {
  const session = await auth.api.getSession({ headers: requestHeaders });

  if (!session) {
    throw new UploadThingError("Authentification requise.");
  }

  const [profile] = await db
    .select({
      data: onboardingProfile.data,
      completedAt: onboardingProfile.completedAt,
    })
    .from(onboardingProfile)
    .where(eq(onboardingProfile.userId, session.user.id))
    .limit(1);

  if (
    !profile?.completedAt ||
    !allowedProfileTypes.some(
      (profileType) => profileType === profile.data.profileType,
    ) ||
    !isOnboardingComplete(profile.data)
  ) {
    throw new UploadThingError(errorMessage);
  }

  return session.user.id;
}

async function deletePreviousFile(
  previousFileKey: string | undefined,
  newFileKey: string,
  userId: string,
) {
  if (!previousFileKey || previousFileKey === newFileKey) {
    return undefined;
  }

  try {
    const deletion = await new UTApi().deleteFiles(previousFileKey);
    if (deletion.success) {
      return undefined;
    }

    console.error(
      "UploadThing n’a pas supprimé l’ancien document après son remplacement.",
      { userId, fileKey: previousFileKey },
    );
  } catch (error) {
    console.error(
      "La suppression de l’ancien document a échoué après son remplacement.",
      error,
    );
  }

  return "Le nouveau document est enregistré, mais l’ancien fichier n’a pas pu être supprimé.";
}

export const uploadRouter = {
  cvUploader: upload(
    {
      pdf: {
        maxFileSize: "8MB",
        maxFileCount: 1,
      },
    },
    { awaitServerData: true },
  )
    .input(z.object({ publicAccessConfirmed: z.literal(true) }))
    .middleware(async ({ req, input }) => {
      if (!input.publicAccessConfirmed) {
        throw new UploadThingError(
          "Confirme que le CV peut être stocké publiquement.",
        );
      }

      return { userId: await requireBeneficiaryUserId(req.headers) };
    })
    .onUploadComplete(async ({ metadata, file }) => {
      const [previousFile] = await db
        .select({ fileKey: beneficiaryCv.fileKey })
        .from(beneficiaryCv)
        .where(eq(beneficiaryCv.userId, metadata.userId))
        .limit(1);

      await db
        .insert(beneficiaryCv)
        .values({
          userId: metadata.userId,
          fileKey: file.key,
          fileUrl: file.ufsUrl,
          fileName: file.name,
          fileSize: file.size,
          resumeText: null,
          resumeStructured: null,
          extractionStatus: "PENDING",
          ragIndexStatus: "PENDING",
          indexedAt: null,
        })
        .onConflictDoUpdate({
          target: beneficiaryCv.userId,
          set: {
            fileKey: file.key,
            fileUrl: file.ufsUrl,
            fileName: file.name,
            fileSize: file.size,
            resumeText: null,
            resumeStructured: null,
            extractionStatus: "PENDING",
            ragIndexStatus: "PENDING",
            indexedAt: null,
            uploadedAt: new Date(),
          },
        });
      await db
        .delete(beneficiaryCvChunk)
        .where(eq(beneficiaryCvChunk.userId, metadata.userId));

      const identifySyncWarning = await syncIdentifyDocument({
        candidateId: metadata.userId,
        documentType: "CV",
        fileKey: file.key,
        fileName: file.name,
        fileSize: file.size,
      });
      const cleanupWarning = await deletePreviousFile(
        previousFile?.fileKey,
        file.key,
        metadata.userId,
      );

      return { fileName: file.name, cleanupWarning, identifySyncWarning };
    }),
  identityDocumentUploader: upload(
    {
      "image/jpeg": {
        maxFileSize: "8MB",
        maxFileCount: 1,
        contentDisposition: "attachment",
      },
      "image/png": {
        maxFileSize: "8MB",
        maxFileCount: 1,
        contentDisposition: "attachment",
      },
      pdf: {
        maxFileSize: "8MB",
        maxFileCount: 1,
        contentDisposition: "attachment",
      },
    },
    { awaitServerData: true },
  )
    .input(z.object({ publicAccessConfirmed: z.literal(true) }))
    .middleware(async ({ req, input }) => {
      if (process.env.NODE_ENV !== "development") {
        throw new UploadThingError(
          "Le dépôt de pièce d’identité est limité au développement.",
        );
      }

      if (!input.publicAccessConfirmed) {
        throw new UploadThingError(
          "Confirme que ce document fictif peut être stocké publiquement.",
        );
      }

      return { userId: await requireIdentityDocumentUserId(req.headers) };
    })
    .onUploadComplete(async ({ metadata, file }) => {
      const [previousFile] = await db
        .select({ fileKey: beneficiaryIdentityDocument.fileKey })
        .from(beneficiaryIdentityDocument)
        .where(eq(beneficiaryIdentityDocument.userId, metadata.userId))
        .limit(1);

      await db
        .insert(beneficiaryIdentityDocument)
        .values({
          userId: metadata.userId,
          fileKey: file.key,
          fileUrl: file.ufsUrl,
          fileName: file.name,
          fileSize: file.size,
        })
        .onConflictDoUpdate({
          target: beneficiaryIdentityDocument.userId,
          set: {
            fileKey: file.key,
            fileUrl: file.ufsUrl,
            fileName: file.name,
            fileSize: file.size,
            uploadedAt: new Date(),
          },
        });

      const cleanupWarning = await deletePreviousFile(
        previousFile?.fileKey,
        file.key,
        metadata.userId,
      );

      return { fileName: file.name, cleanupWarning };
    }),
} satisfies FileRouter;

export type FneUploadRouter = typeof uploadRouter;
