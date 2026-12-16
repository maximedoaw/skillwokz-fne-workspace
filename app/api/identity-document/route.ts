import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { UTApi } from "uploadthing/server";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { beneficiaryIdentityDocument } from "@/lib/db/schema";

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    return Response.json(
      { error: "Authentification requise." },
      { status: 401 },
    );
  }

  const [document] = await db
    .select({
      fileKey: beneficiaryIdentityDocument.fileKey,
      fileUrl: beneficiaryIdentityDocument.fileUrl,
    })
    .from(beneficiaryIdentityDocument)
    .where(eq(beneficiaryIdentityDocument.userId, session.user.id))
    .limit(1);

  if (!document) {
    return Response.json(
      { error: "Aucune pièce d’identité n’est enregistrée." },
      { status: 404 },
    );
  }

  if (process.env.NODE_ENV === "development") {
    if (!document.fileUrl) {
      return Response.json(
        { error: "Remplace le document pour obtenir son lien public." },
        { status: 409 },
      );
    }

    return Response.redirect(document.fileUrl, 302);
  }

  const { ufsUrl } = await new UTApi().generateSignedURL(document.fileKey, {
    expiresIn: "5m",
  });

  return Response.redirect(ufsUrl, 302);
}
