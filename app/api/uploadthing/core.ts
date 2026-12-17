import { eq } from "drizzle-orm";
import { createUploadthing, type FileRouter } from "uploadthing/next";
import { UTApi, UploadThingError } from "uploadthing/server";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  beneficiaryCv,
  beneficiaryIdentityDocument,
  onboardingProfile,
} from "@/lib/db/schema";
import { isOnboardingComplete } from "@/lib/onboarding";
import { syncIdentifyDocument } from "@/lib/skillwokz-identify";

const upload = createUploadthing();
const identityUploadAcl =
  process.env.NODE_ENV === "production" ? { acl: "private" as const } : {};

async function requireBeneficiaryUserId(requestHeaders: Headers) {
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
    profile.data.profileType !== "beneficiary" ||
    !isOnboardingComplete(profile.data)
  ) {
    throw new UploadThingError(
      "Un profil chercheur d’emploi complété est nécessaire pour déposer un document.",
    );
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
    .middleware(async ({ req }) => ({
      userId: await requireBeneficiaryUserId(req.headers),
    }))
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
        })
        .onConflictDoUpdate({
          target: beneficiaryCv.userId,
          set: {
            fileKey: file.key,
            fileUrl: file.ufsUrl,
            fileName: file.name,
            fileSize: file.size,
            uploadedAt: new Date(),
          },
        });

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
  identityUploader: upload(
    {
      pdf: {
        maxFileSize: "8MB",
        maxFileCount: 1,
        ...identityUploadAcl,
      },
      "image/jpeg": {
        maxFileSize: "8MB",
        maxFileCount: 1,
        ...identityUploadAcl,
      },
      "image/png": {
        maxFileSize: "8MB",
        maxFileCount: 1,
        ...identityUploadAcl,
      },
    },
    { awaitServerData: true },
  )
    .middleware(async ({ req }) => ({
      userId: await requireBeneficiaryUserId(req.headers),
    }))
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

      const identifySyncWarning = await syncIdentifyDocument({
        candidateId: metadata.userId,
        documentType: "NATIONAL_ID",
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
} satisfies FileRouter;

export type FneUploadRouter = typeof uploadRouter;
