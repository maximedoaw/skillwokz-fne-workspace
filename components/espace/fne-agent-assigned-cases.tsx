"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FNE_ACTIVE_CASE_LIMIT } from "@/lib/fne-agent-assignment-constants";

export type FneAgentAssignedCase = {
  id: string;
  candidateName: string;
  targetRole: string;
  city: string;
  region: string;
  queuedAt: string;
};

export function FneAgentAssignedCases({
  enabled,
  cases,
  activeCount,
  queuedCount,
}: {
  enabled: boolean;
  cases: FneAgentAssignedCase[];
  activeCount: number;
  queuedCount: number;
}) {
  const router = useRouter();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  if (!enabled) {
    return (
      <div className="space-y-5">
        <header className="space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Dossiers attribués
          </h1>
        </header>
        <Card className="border border-[#d3d8df] bg-white shadow-none">
          <CardContent className="p-6 text-sm leading-6 text-[#626b64]">
            L’affectation simulée est disponible uniquement en environnement de
            développement.
          </CardContent>
        </Card>
      </div>
    );
  }

  async function completeReview(assignmentId: string) {
    setPendingId(assignmentId);
    setError("");

    try {
      const response = await fetch(
        `/api/fne-agent/assignments/${assignmentId}/complete`,
        { method: "POST" },
      );
      const result = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(result.error ?? "Impossible de terminer cette revue.");
        return;
      }

      router.refresh();
    } catch {
      setError("Une erreur réseau a empêché la mise à jour. Réessaie.");
    } finally {
      setPendingId(null);
    }
  }

  return (
    <div className="space-y-5">
      <header className="space-y-2">
        <p className="text-sm font-semibold tracking-wide text-[#087a49]">
          ATTRIBUTION EN DÉVELOPPEMENT
        </p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Dossiers attribués
        </h1>
        <p className="max-w-3xl text-sm leading-6 text-[#5b625e]">
          Simulation locale avec des comptes et des profils de test. L’affectation
          exige une région et une ville identiques; chaque agent peut avoir au
          plus {FNE_ACTIVE_CASE_LIMIT} revues actives. Les dossiers en attente
          sont attribués dans l’ordre d’arrivée.
        </p>
      </header>

      <section
        aria-label="Capacité de traitement"
        className="grid gap-3 sm:grid-cols-2"
      >
        <Card className="border border-[#d3d8df] bg-white shadow-none">
          <CardContent className="p-4">
            <p className="text-sm text-[#626b64]">Dossiers actifs</p>
            <p className="mt-1 text-3xl font-semibold">
              {activeCount} / {FNE_ACTIVE_CASE_LIMIT}
            </p>
          </CardContent>
        </Card>
        <Card className="border border-[#d3d8df] bg-white shadow-none">
          <CardContent className="p-4">
            <p className="text-sm text-[#626b64]">
              En attente dans votre zone
            </p>
            <p className="mt-1 text-3xl font-semibold">{queuedCount}</p>
          </CardContent>
        </Card>
      </section>

      {error ? (
        <p
          role="alert"
          className="rounded-md border border-[#f1c2be] bg-[#fff3f2] p-3 text-sm text-[#9b2720]"
        >
          {error}
        </p>
      ) : null}

      {cases.length ? (
        <ul className="space-y-3">
          {cases.map((item) => (
            <li key={item.id}>
              <Card className="border border-[#d3d8df] bg-white shadow-none">
                <CardHeader className="gap-1">
                  <CardTitle className="text-base">
                    {item.candidateName}
                  </CardTitle>
                  <p className="text-sm text-[#626b64]">
                    {item.targetRole} · {item.city}, {item.region}
                  </p>
                  <p className="text-xs text-[#737a75]">
                    En file depuis{" "}
                    {new Intl.DateTimeFormat("fr-FR", {
                      dateStyle: "medium",
                    }).format(new Date(item.queuedAt))}
                  </p>
                </CardHeader>
                <CardContent>
                  <button
                    type="button"
                    disabled={pendingId !== null}
                    onClick={() => void completeReview(item.id)}
                    className="min-h-11 rounded-md bg-[#111111] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {pendingId === item.id
                      ? "Mise à jour…"
                      : "Terminer la revue de test"}
                  </button>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      ) : (
        <Card className="border border-[#d3d8df] bg-white shadow-none">
          <CardContent className="p-6 text-sm leading-6 text-[#626b64]">
            Aucun dossier de test ne vous est actuellement attribué dans cette
            zone.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
