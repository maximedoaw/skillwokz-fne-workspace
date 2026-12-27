"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { authClient } from "@/lib/auth-client";

type AccountSettingsProps = {
  role: "beneficiary" | "fne_agent" | "entrepreneur";
  userName: string;
  email: string;
  matricule: string | null;
};

export function AccountSettings({
  role,
  userName,
  email,
  matricule,
}: AccountSettingsProps) {
  const router = useRouter();
  const [name, setName] = useState(userName);
  const [savedName, setSavedName] = useState(userName);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function saveUserName() {
    const trimmedName = name.trim();
    if (!trimmedName || isSaving) {
      setError("Saisis un nom d’utilisateur.");
      return;
    }

    if (trimmedName === savedName) {
      setError("");
      setNotice("Aucune modification à enregistrer.");
      return;
    }

    setIsSaving(true);
    setError("");
    setNotice("");
    try {
      const result = await authClient.updateUser({ name: trimmedName });
      if (result.error) {
        setError(result.error.message ?? "Le nom d’utilisateur n’a pas été modifié.");
        return;
      }

      setName(trimmedName);
      setSavedName(trimmedName);
      setNotice("Le nom d’utilisateur a été mis à jour.");
      router.refresh();
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Le nom d’utilisateur n’a pas pu être modifié.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      <header className="space-y-2">
        <p className="text-sm font-semibold tracking-wide text-[#087a49]">
          MON ESPACE · PARAMÈTRES
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-[#17231b] sm:text-3xl">
          Paramètres du compte
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-[#5b665e] sm:text-base">
          Consulte tes informations de compte et mets à jour ton nom
          d’utilisateur.
        </p>
      </header>

      <Card className="gap-0 border border-[#dce2dc] bg-white py-0 shadow-sm ring-0">
        <CardHeader className="border-b border-[#e8ece8] px-4 py-4 sm:px-6">
          <CardTitle className="text-base font-semibold text-[#22372a]">
            Informations du compte
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5 p-4 sm:p-6">
          <label className="block space-y-1.5 text-sm font-medium text-[#36443b]">
            Nom d’utilisateur
            <input
              autoComplete="name"
              maxLength={120}
              value={name}
              onChange={(event) => {
                setName(event.currentTarget.value);
                setError("");
                setNotice("");
              }}
              className="min-h-11 w-full rounded-md border border-[#dce2dc] bg-white px-3 py-2 text-sm font-normal text-[#26392d] outline-none focus-visible:border-[#16854d] focus-visible:ring-2 focus-visible:ring-[#16854d]/20"
            />
          </label>

          <label className="block space-y-1.5 text-sm font-medium text-[#36443b]">
            Adresse email
            <input
              autoComplete="email"
              readOnly
              value={email}
              className="min-h-11 w-full rounded-md border border-[#e2e8e3] bg-[#f7f7f3] px-3 py-2 text-sm font-normal text-[#657168]"
            />
            <span className="block text-xs font-normal leading-5 text-[#657168]">
              L’adresse sert à la connexion. Sa modification nécessite un
              processus de vérification qui n’est pas encore activé.
            </span>
          </label>

          {error ? (
            <p
              role="alert"
              className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800"
            >
              {error}
            </p>
          ) : null}
          {notice ? (
            <p
              role="status"
              className="rounded-md border border-[#b8d7c1] bg-[#eff8f1] p-3 text-sm text-[#17643a]"
            >
              {notice}
            </p>
          ) : null}

          <Button
            type="button"
            onClick={() => void saveUserName()}
            disabled={isSaving || name.trim() === savedName}
            className="min-h-11 w-full bg-[#087a49] text-sm font-semibold text-white hover:bg-[#06663d] disabled:opacity-60 sm:w-auto"
          >
            {isSaving ? "Enregistrement…" : "Enregistrer"}
          </Button>
        </CardContent>
      </Card>

      <Card className="gap-0 border border-[#dce2dc] bg-white py-0 shadow-sm ring-0">
        <CardHeader className="border-b border-[#e8ece8] px-4 py-4 sm:px-6">
          <CardTitle className="text-base font-semibold text-[#22372a]">
            Matricule FNE
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 p-4 sm:p-6">
          {role === "beneficiary" ? (
            matricule ? (
              <>
                <p className="break-all rounded-md border border-[#b8d7c1] bg-[#eff8f1] p-4 font-mono text-lg font-semibold tracking-wide text-[#145b32]">
                  {matricule}
                </p>
                <p className="text-xs leading-5 text-[#657168]">
                  Ce matricule unique est attribué après validation du dossier.
                  Il s’agit d’un identifiant provisoire de développement, pas
                  d’un matricule officiel FNE.
                </p>
              </>
            ) : (
              <p className="text-sm leading-6 text-[#657168]">
                Le matricule apparaîtra automatiquement ici après validation de
                ton dossier par un agent FNE.
              </p>
            )
          ) : role === "fne_agent" ? (
            <p className="text-sm leading-6 text-[#657168]">
              Aucun matricule professionnel d’agent n’est géré dans cette
              simulation. Le matricule affiché aux bénéficiaires est attribué
              uniquement après validation de leur dossier.
            </p>
          ) : (
            <p className="text-sm leading-6 text-[#657168]">
              Aucun matricule FNE n’est attribué au porteur de projet à ce
              stade. L’accompagnement est suivi dans l’espace projet.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
