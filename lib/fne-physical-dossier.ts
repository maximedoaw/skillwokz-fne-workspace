export const fnePhysicalDossierDocuments = [
  {
    id: "highest_diploma",
    label: "Photocopie du diplôme le plus élevé",
  },
  {
    id: "identity_card",
    label: "Photocopie de la Carte Nationale d’Identité (CNI)",
  },
  {
    id: "resume",
    label: "Curriculum Vitae (CV)",
  },
  {
    id: "photos",
    label: "Deux photos au format 4×4",
  },
  {
    id: "work_certificates",
    label: "Photocopies des certificats de travail (si expérience)",
  },
] as const;

export type FnePhysicalDossierDocumentId =
  (typeof fnePhysicalDossierDocuments)[number]["id"];

export function isFnePhysicalDossierDocumentId(
  value: unknown,
): value is FnePhysicalDossierDocumentId {
  return (
    typeof value === "string" &&
    fnePhysicalDossierDocuments.some((document) => document.id === value)
  );
}
