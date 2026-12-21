export const beneficiaryDiagnosticOrganizationContext = {
  organization: {
    name: "Fonds National de l’Emploi du Cameroun",
    description:
      "Références publiques du FNE pour accompagner les chercheurs d’emploi.",
  },
  referenceChecklists: [
    {
      id: "job-seeker-agency-file",
      title: "Dossier papier du chercheur d’emploi — liste publiée par le FNE",
      audience: "beneficiary",
      kind: "agency_submission",
      items: [
        "Photocopie du diplôme le plus élevé",
        "Photocopie de la Carte Nationale d’Identité (CNI)",
        "Curriculum Vitae (CV)",
        "Deux photos au format 4×4",
        "Photocopies des certificats de travail, si expérience professionnelle",
      ],
      sourceUrls: ["https://fnecm.org/mesures-appui"],
    },
    {
      id: "job-seeker-online-profile",
      title: "Informations du dossier candidat en ligne — liste publiée par le FNE",
      audience: "beneficiary",
      kind: "online_profile",
      items: [
        "Informations personnelles et d’identification — à saisir directement sur le portail FNE",
        "Diplômes et formations, avec années et établissements",
        "Expériences professionnelles détaillées",
        "Compétences techniques et langues maîtrisées",
        "Métiers et secteurs d’activité ciblés",
        "Photo professionnelle — facultative mais recommandée",
      ],
      sourceUrls: ["https://fnecm.org/demarche-emploi"],
    },
  ],
  referenceFacts: {
    snapshotDate: "2026-12-20",
    physicalDossierNote:
      "La checklist décrit les pièces publiées pour le dossier papier. Les documents générés par l’assistant sont des brouillons de préparation, jamais des justificatifs officiels.",
  },
} as const;
