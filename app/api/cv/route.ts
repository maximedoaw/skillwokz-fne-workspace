import { eq } from "drizzle-orm";
import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { beneficiaryCv } from "@/lib/db/schema";

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    return Response.json({ error: "Authentification requise." }, { status: 401 });
  }

  const [cv] = await db
    .select({ fileUrl: beneficiaryCv.fileUrl })
    .from(beneficiaryCv)
    .where(eq(beneficiaryCv.userId, session.user.id))
    .limit(1);

  if (!cv) {
    return Response.json(
      { error: "Aucun CV n’est enregistré." },
      { status: 404 },
    );
  }

  if (!cv.fileUrl) {
    return Response.json(
      { error: "Remplace ton CV pour obtenir son lien public." },
      { status: 409 },
    );
  }

  return Response.redirect(cv.fileUrl, 302);
}
