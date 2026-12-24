"use client";

import { useEffect, useState } from "react";
import { BriefcaseBusiness, ExternalLink, GraduationCap, Plus } from "lucide-react";
import type { FormEvent, ReactNode } from "react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type OpportunityType = "employment" | "training";

type Opportunity = {
  id: string;
  type: OpportunityType;
  title: string;
  organizationName: string;
  description: string;
  city: string;
  region: string;
  contractType: string | null;
  duration: string | null;
  startDate: string | null;
  applicationUrl: string | null;
  createdAt: string;
};

type OpportunitiesResponse = {
  opportunities: Opportunity[];
  location: { city: string; region: string };
};

const emptyForm = {
  title: "",
  organizationName: "",
  description: "",
  city: "",
  region: "",
  contractType: "",
  duration: "",
  startDate: "",
  applicationUrl: "",
};

export function FneAgentOpportunityCatalog({
  preview = false,
}: {
  preview?: boolean;
} = {}) {
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [type, setType] = useState<OpportunityType>("employment");
  const [form, setForm] = useState(emptyForm);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const displayedOpportunities = preview
    ? opportunities.slice(0, 3)
    : opportunities;

  useEffect(() => {
    let active = true;

    async function loadOpportunities() {
      try {
        const result = await requestJson<OpportunitiesResponse>(
          "/api/fne-agent/opportunities",
          { method: "GET" },
        );
        if (active) {
          setOpportunities(result.opportunities);
          setForm((current) => ({
            ...current,
            city: current.city || result.location.city,
            region: current.region || result.location.region,
          }));
        }
      } catch (caughtError) {
        if (active) {
          setError(
            caughtError instanceof Error
              ? caughtError.message
              : "Le catalogue n’a pas pu être chargé.",
          );
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadOpportunities();
    return () => {
      active = false;
    };
  }, []);

  async function submitOpportunity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) {
      return;
    }

    setIsSaving(true);
    setError("");
    setNotice("");
    try {
      const result = await requestJson<{ opportunity: Opportunity }>(
        "/api/fne-agent/opportunities",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...form,
            type,
            contractType: type === "employment" ? form.contractType : "",
            duration: form.duration,
            startDate: form.startDate || undefined,
            applicationUrl: form.applicationUrl || undefined,
          }),
        },
      );
      setOpportunities((current) => [result.opportunity, ...current]);
      setForm((current) => ({
        ...emptyForm,
        city: current.city,
        region: current.region,
      }));
      setNotice(
        type === "employment"
          ? "L’offre d’emploi a été enregistrée."
          : "La formation a été enregistrée.",
      );
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "L’élément n’a pas pu être enregistré.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      {!preview ? (
      <Card className="gap-0 border border-[#d3d8df] bg-white py-0 shadow-none">
        <CardHeader className="border-b border-[#e5e7e5] px-4 py-4 sm:px-6">
          <CardTitle className="flex items-center gap-2 text-lg text-[#26392d]">
            <Plus size={19} aria-hidden="true" />
            Ajouter au catalogue
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5 p-4 sm:p-6">
          <div
            role="group"
            aria-label="Type d’opportunité à ajouter"
            className="grid grid-cols-2 gap-2"
          >
            <button
              type="button"
              aria-pressed={type === "employment"}
              onClick={() => {
                setType("employment");
                setError("");
                setNotice("");
              }}
              className={`flex min-h-11 items-center justify-center gap-2 rounded-md border px-3 text-sm font-semibold ${
                type === "employment"
                  ? "border-[#087a49] bg-[#eaf9ef] text-[#155e35]"
                  : "border-[#d3d8df] bg-white text-[#526258]"
              }`}
            >
              <BriefcaseBusiness size={17} aria-hidden="true" />
              Offre d’emploi
            </button>
            <button
              type="button"
              aria-pressed={type === "training"}
              onClick={() => {
                setType("training");
                setError("");
                setNotice("");
              }}
              className={`flex min-h-11 items-center justify-center gap-2 rounded-md border px-3 text-sm font-semibold ${
                type === "training"
                  ? "border-[#087a49] bg-[#eaf9ef] text-[#155e35]"
                  : "border-[#d3d8df] bg-white text-[#526258]"
              }`}
            >
              <GraduationCap size={18} aria-hidden="true" />
              Formation
            </button>
          </div>

          <form onSubmit={(event) => void submitOpportunity(event)} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={type === "employment" ? "Intitulé du poste" : "Intitulé de la formation"}>
                <Input
                  required
                  minLength={2}
                  maxLength={160}
                  value={form.title}
                  onChange={(event) =>
                    setForm({ ...form, title: event.currentTarget.value })
                  }
                  placeholder={
                    type === "employment"
                      ? "Ex. Conseiller clientèle"
                      : "Ex. Initiation à la comptabilité"
                  }
                />
              </Field>
              <Field label={type === "employment" ? "Entreprise" : "Organisme de formation"}>
                <Input
                  required
                  minLength={2}
                  maxLength={160}
                  value={form.organizationName}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      organizationName: event.currentTarget.value,
                    })
                  }
                  placeholder={
                    type === "employment"
                      ? "Nom de l’entreprise"
                      : "Nom de l’organisme"
                  }
                />
              </Field>
              <Field label="Ville">
                <Input
                  required
                  maxLength={100}
                  value={form.city}
                  onChange={(event) =>
                    setForm({ ...form, city: event.currentTarget.value })
                  }
                />
              </Field>
              <Field label="Région">
                <Input
                  required
                  maxLength={100}
                  value={form.region}
                  onChange={(event) =>
                    setForm({ ...form, region: event.currentTarget.value })
                  }
                />
              </Field>
              {type === "employment" ? (
                <Field label="Type de contrat (facultatif)">
                  <Input
                    maxLength={100}
                    value={form.contractType}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        contractType: event.currentTarget.value,
                      })
                    }
                    placeholder="Ex. CDI, CDD, stage"
                  />
                </Field>
              ) : (
                <Field label="Durée">
                  <Input
                    required
                    maxLength={100}
                    value={form.duration}
                    onChange={(event) =>
                      setForm({ ...form, duration: event.currentTarget.value })
                    }
                    placeholder="Ex. 3 mois"
                  />
                </Field>
              )}
              <Field label="Date de début (facultative)">
                <Input
                  type="date"
                  value={form.startDate}
                  onChange={(event) =>
                    setForm({ ...form, startDate: event.currentTarget.value })
                  }
                />
              </Field>
            </div>
            <Field label="Description">
              <Textarea
                required
                minLength={10}
                maxLength={5000}
                rows={5}
                value={form.description}
                onChange={(event) =>
                  setForm({ ...form, description: event.currentTarget.value })
                }
                placeholder="Décris les missions, compétences attendues ou objectifs pédagogiques."
              />
            </Field>
            <Field label="Lien de candidature ou d’inscription (facultatif)">
              <Input
                type="url"
                maxLength={2000}
                value={form.applicationUrl}
                onChange={(event) =>
                  setForm({
                    ...form,
                    applicationUrl: event.currentTarget.value,
                  })
                }
                placeholder="https://"
              />
            </Field>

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
                className="rounded-md border border-[#a5d7b6] bg-[#eaf9ef] p-3 text-sm text-[#155e35]"
              >
                {notice}
              </p>
            ) : null}
            <Button
              type="submit"
              disabled={isLoading || isSaving}
              className="min-h-11 w-full bg-[#111111] px-4 text-sm font-semibold text-white hover:bg-[#2f3431] sm:w-auto"
            >
              {isSaving
                ? "Enregistrement…"
                : type === "employment"
                  ? "Enregistrer l’offre"
                  : "Enregistrer la formation"}
            </Button>
          </form>
        </CardContent>
      </Card>
      ) : null}

      <section aria-labelledby="fne-opportunities-title" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="fne-opportunities-title"
            className="text-lg font-semibold text-[#26392d]"
          >
            {preview
              ? "Mes offres et formations publiées"
              : "Mes offres et formations"}
          </h2>
          {preview ? (
            <Link
              href="/espace/agent-fne/offres"
              className="text-sm font-medium text-[#087a49] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4"
            >
              Gérer le catalogue
            </Link>
          ) : null}
        </div>
        {isLoading ? (
          <p role="status" className="text-sm text-[#657168]">
            Chargement du catalogue…
          </p>
        ) : opportunities.length ? (
          <ul className="grid gap-3 lg:grid-cols-2">
            {displayedOpportunities.map((opportunity) => (
              <li key={opportunity.id}>
                <Card className="h-full gap-0 border border-[#d3d8df] bg-white py-0 shadow-none">
                  <CardHeader className="px-4 py-4 sm:px-5">
                    <p className="flex items-center gap-2 text-xs font-semibold text-[#087a49]">
                      {opportunity.type === "employment" ? (
                        <BriefcaseBusiness size={15} aria-hidden="true" />
                      ) : (
                        <GraduationCap size={16} aria-hidden="true" />
                      )}
                      {opportunity.type === "employment"
                        ? "Offre d’emploi"
                        : "Formation"}
                    </p>
                    <CardTitle className="text-base text-[#26392d]">
                      {opportunity.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 px-4 pb-4 text-sm text-[#526258] sm:px-5">
                    <p className="font-medium">{opportunity.organizationName}</p>
                    <p>
                      {opportunity.city}, {opportunity.region}
                    </p>
                    {opportunity.contractType ? (
                      <p>Contrat : {opportunity.contractType}</p>
                    ) : null}
                    {opportunity.duration ? (
                      <p>Durée : {opportunity.duration}</p>
                    ) : null}
                    {opportunity.startDate ? (
                      <p>
                        Début :{" "}
                        {new Intl.DateTimeFormat("fr-FR", {
                          dateStyle: "medium",
                          timeZone: "UTC",
                        }).format(new Date(`${opportunity.startDate}T00:00:00Z`))}
                      </p>
                    ) : null}
                    <p
                      className={`whitespace-pre-wrap leading-6 ${
                        preview ? "line-clamp-3" : ""
                      }`}
                    >
                      {opportunity.description}
                    </p>
                    {opportunity.applicationUrl ? (
                      <a
                        href={opportunity.applicationUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-9 items-center gap-1 font-medium text-[#087a49] underline underline-offset-4"
                      >
                        Ouvrir le lien
                        <ExternalLink size={14} aria-hidden="true" />
                      </a>
                    ) : null}
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        ) : (
          <Card className="border border-[#d3d8df] bg-white py-0 shadow-none">
            <CardContent className="p-5 text-sm leading-6 text-[#657168]">
              {error
                ? error
                : "Aucune offre ni formation n’a encore été ajoutée."}
            </CardContent>
          </Card>
        )}
        {preview && opportunities.length > displayedOpportunities.length ? (
          <p className="text-xs text-[#68726b]">
            {opportunities.length - displayedOpportunities.length} autre
            {opportunities.length - displayedOpportunities.length === 1
              ? ""
              : "s"}{" "}
            opportunité{opportunities.length - displayedOpportunities.length === 1 ? "" : "s"}{" "}
            dans le catalogue.
          </p>
        ) : null}
      </section>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="block space-y-1.5 text-sm font-medium text-[#414a44]">
      {label}
      {children}
    </label>
  );
}

async function requestJson<T>(url: string, init: RequestInit): Promise<T> {
  const response = await fetch(url, { ...init, cache: "no-store" });
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error("Le serveur a retourné une réponse invalide.");
  }

  if (
    payload &&
    typeof payload === "object" &&
    "error" in payload &&
    typeof payload.error === "string"
  ) {
    throw new Error(payload.error);
  }
  if (!response.ok) {
    throw new Error("La requête du catalogue a échoué.");
  }
  return payload as T;
}
