"use client";

import { useEffect, useState } from "react";
import {
  BriefcaseBusiness,
  ExternalLink,
  GraduationCap,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import type { FormEvent, ReactNode } from "react";
import Link from "next/link";

import { CameroonCityPicker } from "@/components/espace/cameroon-city-picker";
import { FneAgentScreeningDashboard } from "@/components/espace/fne-agent-screening-dashboard";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  createScreeningQuestion,
  opportunityScreeningSchema,
  type OpportunityScreening,
} from "@/lib/opportunity-screening";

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
  screening: OpportunityScreening | null;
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

function emptyScreening(): OpportunityScreening {
  return {
    enabled: false,
    mode: "chat",
    chatDurationMinutes: 15,
    videoMaxAttempts: 1,
    criteria: [{ skill: "", importance: "essential", question: "" }],
    conditions: "",
  };
}

export function FneAgentOpportunityCatalog({
  preview = false,
}: {
  preview?: boolean;
} = {}) {
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [type, setType] = useState<OpportunityType>("employment");
  const [form, setForm] = useState(emptyForm);
  const [screening, setScreening] = useState<OpportunityScreening>(emptyScreening);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editingOpportunityId, setEditingOpportunityId] = useState<string | null>(
    null,
  );
  const [deleteTarget, setDeleteTarget] = useState<Opportunity | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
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
    if (!form.city.trim()) {
      setError("Choisis une ville dans la liste ou saisis-la manuellement.");
      return;
    }
    if (type === "employment") {
      const parsed = opportunityScreeningSchema.safeParse(screening.enabled ? screening : { ...screening, criteria: [] });
      if (!parsed.success) {
        setError("Vérifie les compétences et questions de présélection.");
        return;
      }
    }

    setIsSaving(true);
    setError("");
    setNotice("");
    const isEditing = Boolean(editingOpportunityId);
    try {
      const result = await requestJson<{ opportunity: Opportunity }>(
        editingOpportunityId
          ? `/api/fne-agent/opportunities/${encodeURIComponent(editingOpportunityId)}`
          : "/api/fne-agent/opportunities",
        {
          method: isEditing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...form,
            type,
            screening: type === "employment" ? { ...screening, criteria: screening.enabled ? screening.criteria : [] } : undefined,
            contractType: type === "employment" ? form.contractType : "",
            duration: form.duration,
            startDate: form.startDate || undefined,
            applicationUrl: form.applicationUrl || undefined,
          }),
        },
      );
      setOpportunities((current) =>
        editingOpportunityId
          ? current.map((opportunity) =>
              opportunity.id === editingOpportunityId
                ? result.opportunity
                : opportunity,
            )
          : [result.opportunity, ...current],
      );
      setForm((current) => ({
        ...emptyForm,
        city: current.city,
        region: current.region,
      }));
      setEditingOpportunityId(null);
      setIsDialogOpen(false);
      setNotice(isEditing ? "L’opportunité a été mise à jour." : type === "employment"
        ? "L’offre d’emploi a été publiée."
        : "La formation a été publiée.");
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

  function startEditing(opportunity: Opportunity) {
    setEditingOpportunityId(opportunity.id);
    setType(opportunity.type);
    setScreening(opportunity.screening ? { ...emptyScreening(), ...opportunity.screening, enabled: opportunity.screening.enabled ?? true } : emptyScreening());
    setForm({
      title: opportunity.title,
      organizationName: opportunity.organizationName,
      description: opportunity.description,
      city: opportunity.city,
      region: opportunity.region,
      contractType: opportunity.contractType ?? "",
      duration: opportunity.duration ?? "",
      startDate: opportunity.startDate ?? "",
      applicationUrl: opportunity.applicationUrl ?? "",
    });
    setError("");
    setNotice("");
    setIsDialogOpen(true);
  }

  function cancelEditing() {
    setScreening(emptyScreening());
    setEditingOpportunityId(null);
    setIsDialogOpen(false);
    setForm((current) => ({
      ...emptyForm,
      city: current.city,
      region: current.region,
    }));
    setError("");
    setNotice("");
  }

  function startCreating(opportunityType: OpportunityType) {
    setScreening(emptyScreening());
    setEditingOpportunityId(null);
    setType(opportunityType);
    setForm((current) => ({
      ...emptyForm,
      city: current.city,
      region: current.region,
    }));
    setError("");
    setNotice("");
    setIsDialogOpen(true);
  }

  async function deleteOpportunity() {
    if (!deleteTarget || isDeleting) {
      return;
    }

    setIsDeleting(true);
    setDeleteError("");
    try {
      await requestJson<{ success: boolean }>(
        `/api/fne-agent/opportunities/${encodeURIComponent(deleteTarget.id)}`,
        { method: "DELETE" },
      );
      setOpportunities((current) =>
        current.filter((opportunity) => opportunity.id !== deleteTarget.id),
      );
      if (editingOpportunityId === deleteTarget.id) {
        cancelEditing();
      }
      setNotice("L’opportunité a été supprimée.");
      setDeleteTarget(null);
    } catch (caughtError) {
      setDeleteError(
        caughtError instanceof Error
          ? caughtError.message
          : "L’opportunité n’a pas pu être supprimée.",
      );
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="space-y-5">
      {!preview && notice && !isDialogOpen ? (
        <p
          role="status"
          className="rounded-md border border-[#a5d7b6] bg-[#eaf9ef] p-3 text-sm text-[#155e35]"
        >
          {notice}
        </p>
      ) : null}
      {!preview ? (
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] max-w-2xl overflow-y-auto p-0 sm:max-w-2xl">
            <DialogHeader className="border-b border-[#e5e7e5] px-4 py-4 pr-12 sm:px-6">
              <DialogTitle className="flex items-center gap-2 text-lg text-[#26392d]">
              <Plus size={19} aria-hidden="true" />
              {editingOpportunityId
                ? "Modifier l’opportunité"
                : "Ajouter au catalogue"}
              </DialogTitle>
              <DialogDescription>
                Publie une offre d’emploi ou une formation dans le catalogue
                FNE.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-5 px-4 pb-4 sm:px-6 sm:pb-6">
            <div
              role="group"
              aria-label="Type d’opportunité à ajouter"
              className="grid grid-cols-2 gap-2"
            >
              <Button
                type="button"
                aria-pressed={type === "employment"}
                disabled={Boolean(editingOpportunityId)}
                variant="outline"
                onClick={() => {
                  setType("employment");
                  setError("");
                  setNotice("");
                }}
                className={`flex min-h-11 h-auto w-full items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm font-semibold ${
                  type === "employment"
                    ? "border-[#087a49] bg-[#eaf9ef] text-[#155e35]"
                    : "border-[#d3d8df] bg-white text-[#526258]"
                }`}
              >
                <BriefcaseBusiness size={17} aria-hidden="true" />
                Offre d’emploi
              </Button>
              <Button
                type="button"
                aria-pressed={type === "training"}
                disabled={Boolean(editingOpportunityId)}
                variant="outline"
                onClick={() => {
                  setType("training");
                  setError("");
                  setNotice("");
                }}
                className={`flex min-h-11 h-auto w-full items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm font-semibold ${
                  type === "training"
                    ? "border-[#087a49] bg-[#eaf9ef] text-[#155e35]"
                    : "border-[#d3d8df] bg-white text-[#526258]"
                }`}
              >
                <GraduationCap size={18} aria-hidden="true" />
                Formation
              </Button>
            </div>

            <form
              id="fne-opportunity-form"
              onSubmit={(event) => void submitOpportunity(event)}
              className="space-y-4"
            >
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
              <div className="space-y-1.5">
                <Field label="Ville">
                  <CameroonCityPicker
                    value={form.city}
                    onSelect={(city, region) =>
                      setForm((current) => ({
                        ...current,
                        city,
                        region: region ?? "",
                      }))
                    }
                  />
                </Field>
                <p className="text-xs leading-5 text-[#68726b]">
                  Liste GeoNames des localités camerounaises. Si une ville
                  manque, recherche son nom puis ajoute-la manuellement ; pour
                  une ville ajoutée ainsi, renseigne aussi sa région.{" "}
                  <a
                    href="https://www.geonames.org/"
                    target="_blank"
                    rel="noreferrer"
                    className="underline underline-offset-2"
                  >
                    Source
                  </a>
                </p>
              </div>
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

            {type === "employment" ? (
              <section className="space-y-4 rounded-lg border border-[#cbded1] bg-[#f4faf5] p-4" aria-label="Présélection avec Suzanne">
                <div className="space-y-1">
                  <h3 className="font-semibold text-[#155e35]">Présélection avec Suzanne</h3>
                  <p className="text-sm text-[#526258]">Définis les compétences du poste et une question pour chacune. Ces éléments seront enregistrés avec l’offre pour préparer l’entretien.</p>
                </div>
                <label className="flex items-center gap-2 text-sm font-semibold">
                  <input type="checkbox" checked={screening.enabled} onChange={(event) => {
                    const enabled = event.currentTarget.checked;
                    setScreening((current) => ({ ...current, enabled }));
                  }} />
                  Activer la présélection avec Suzanne pour cette offre
                </label>
                {screening.enabled ? <>
                <Field label="Mode de présélection">
                  <select className="w-full rounded-md border bg-white p-2" value={screening.mode} onChange={(event) => {
                    const mode = event.currentTarget.value as "chat" | "video";
                    setScreening((current) => ({ ...current, mode }));
                  }}>
                    <option value="chat">Chat avec Suzanne</option>
                    <option value="video">Entretien vidéo avec Suzanne</option>
                  </select>
                </Field>
                {screening.mode === "chat" ? (
                  <Field label="Durée maximale du chat (minutes)">
                    <Input type="number" min={1} max={60} required value={screening.chatDurationMinutes} onChange={(event) => {
                      const value = Number(event.currentTarget.value);
                      setScreening((current) => ({ ...current, chatDurationMinutes: value }));
                    }} />
                  </Field>
                ) : (
                  <Field label="Nombre maximal de tentatives vidéo">
                    <Input type="number" min={1} max={5} required value={screening.videoMaxAttempts} onChange={(event) => {
                      const value = Number(event.currentTarget.value);
                      setScreening((current) => ({ ...current, videoMaxAttempts: value }));
                    }} />
                  </Field>
                )}
                {screening.criteria.map((criterion, index) => (
                  <div key={index} className="space-y-3 rounded-md border border-[#dce2dc] bg-white p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold">Compétence {index + 1}</span>
                      {screening.criteria.length > 1 ? (
                        <Button type="button" variant="outline" onClick={() => setScreening((current) => ({ ...current, criteria: current.criteria.filter((_, i) => i !== index) }))}>Retirer</Button>
                      ) : null}
                    </div>
                    <Field label="Compétence professionnelle">
                      <Input required minLength={2} maxLength={120} value={criterion.skill} placeholder="Ex. Rapprochement bancaire" onChange={(event) => {
                        const skill = event.currentTarget.value;
                        setScreening((current) => ({ ...current, criteria: current.criteria.map((item, i) => i === index ? { ...item, skill } : item) }));
                      }} />
                    </Field>
                    <Field label="Importance pour le poste">
                      <select className="w-full rounded-md border border-[#d3d8df] bg-white p-2 text-sm" value={criterion.importance} onChange={(event) => {
                        const importance = event.currentTarget.value as "essential" | "desirable";
                        setScreening((current) => ({ ...current, criteria: current.criteria.map((item, i) => i === index ? { ...item, importance } : item) }));
                      }}>
                        <option value="essential">Indispensable</option>
                        <option value="desirable">Souhaitée</option>
                      </select>
                    </Field>
                    <Field label="Question de présélection">
                      <Textarea required minLength={5} maxLength={500} rows={3} value={criterion.question} placeholder="Ex. Comment vérifies-tu un écart bancaire ?" onChange={(event) => {
                        const question = event.currentTarget.value;
                        setScreening((current) => ({ ...current, criteria: current.criteria.map((item, i) => i === index ? { ...item, question } : item) }));
                      }} />
                    </Field>
                    <Button type="button" variant="outline" disabled={criterion.skill.trim().length < 2} onClick={() => setScreening((current) => ({ ...current, criteria: current.criteria.map((item, i) => i === index ? { ...item, question: createScreeningQuestion(item.skill) } : item) }))}>
                      Proposer une question à adapter
                    </Button>
                  </div>
                ))}
                <Button type="button" variant="outline" disabled={screening.criteria.length >= 8} onClick={() => setScreening((current) => ({ ...current, criteria: [...current.criteria, { skill: "", importance: "desirable", question: "" }] }))}>
                  <Plus size={16} aria-hidden="true" /> Ajouter une compétence
                </Button>
                <Field label="Conditions professionnelles à clarifier (facultatif)">
                  <Textarea maxLength={1000} rows={2} value={screening.conditions} placeholder="Ex. Présence sur site à Douala du lundi au vendredi" onChange={(event) => {
                    const conditions = event.currentTarget.value;
                    setScreening((current) => ({ ...current, conditions }));
                  }} />
                </Field>
                </> : <p className="text-sm text-[#526258]">La candidature sera envoyée directement sans entretien Suzanne.</p>}
              </section>
            ) : null}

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
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button
                  type="submit"
                  disabled={isLoading || isSaving}
                  className="min-h-11 w-full bg-[#111111] px-4 text-sm font-semibold text-white hover:bg-[#2f3431] sm:w-auto"
                >
                  {isSaving
                    ? "Enregistrement…"
                    : editingOpportunityId
                      ? "Enregistrer les modifications"
                      : type === "employment"
                        ? "Enregistrer l’offre"
                        : "Enregistrer la formation"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={isSaving}
                  onClick={cancelEditing}
                  className="min-h-11"
                >
                  Annuler
                </Button>
              </div>
            </form>
            </div>
          </DialogContent>
        </Dialog>
      ) : null}

      <Tabs defaultValue="publications" className="space-y-4">
        {!preview ? (
          <TabsList
            aria-label="Gestion des opportunités"
            className="h-auto w-full justify-start bg-[#edf1ed] p-1 sm:w-fit"
          >
            <TabsTrigger value="publications" className="min-h-10 flex-1 px-3 sm:flex-none">
              Mes publications
            </TabsTrigger>
            <TabsTrigger value="applications" className="min-h-10 flex-1 px-3 sm:flex-none">
              Candidatures et inscriptions
            </TabsTrigger>
          </TabsList>
        ) : null}
        <TabsContent value="publications" className="space-y-3">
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
          ) : (
            <Button
              type="button"
              disabled={isLoading || isSaving}
              onClick={() => startCreating("employment")}
              className="min-h-10 bg-[#087a49] text-white hover:bg-[#06663d]"
            >
              <Plus size={17} aria-hidden="true" />
              Publier une opportunité
            </Button>
          )}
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
                    <div className="flex items-start justify-between gap-3">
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
                      {!preview ? (
                        <div className="flex shrink-0 gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Modifier ${opportunity.title}`}
                            disabled={isSaving || isDeleting}
                            onClick={() => startEditing(opportunity)}
                            className="text-[#526258] hover:bg-[#edf7f0] hover:text-[#087a49]"
                          >
                            <Pencil size={16} aria-hidden="true" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Supprimer ${opportunity.title}`}
                            disabled={isSaving || isDeleting}
                            onClick={() => {
                              setDeleteError("");
                              setDeleteTarget(opportunity);
                            }}
                            className="text-[#a42318] hover:bg-red-50 hover:text-[#8f1d16]"
                          >
                            <Trash2 size={16} aria-hidden="true" />
                          </Button>
                        </div>
                      ) : null}
                    </div>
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
        </TabsContent>
        {!preview ? (
          <TabsContent value="applications">
            <FneAgentScreeningDashboard />
          </TabsContent>
        ) : null}
      </Tabs>
      {!preview ? (
        <AlertDialog
          open={Boolean(deleteTarget)}
          onOpenChange={(open) => {
            if (!open && !isDeleting) {
              setDeleteTarget(null);
              setDeleteError("");
            }
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Supprimer cette opportunité ?</AlertDialogTitle>
              <AlertDialogDescription>
                « {deleteTarget?.title} » sera définitivement supprimée du
                catalogue.
              </AlertDialogDescription>
            </AlertDialogHeader>
            {deleteError ? (
              <p
                role="alert"
                className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800"
              >
                {deleteError}
              </p>
            ) : null}
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isDeleting}>
                Annuler
              </AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                disabled={isDeleting}
                onClick={() => void deleteOpportunity()}
              >
                {isDeleting ? "Suppression…" : "Supprimer"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      ) : null}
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
