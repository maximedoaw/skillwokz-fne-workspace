export interface DiagnosticApplicationDraft {
  status: "collecting" | "ready_for_review";
  applicantProfile?: string | null;
  programName?: string | null;
  summary: string;
  fields: Array<{
    label: string;
    value?: string | null;
    status: "provided" | "missing" | "to_verify";
    source?: string | null;
  }>;
  verificationItems: string[];
  sourceUrls: string[];
  documents: Array<{
    id: string;
    title: string;
    content: string;
    sections: Array<{
      id: string;
      heading: string;
      content: string;
    }>;
    sourceUrls: string[];
  }>;
  referenceChecklists: Array<{
    id: string;
    title: string;
    kind: "agency_submission" | "online_profile";
    items: Array<{
      label: string;
      status: "to_prepare" | "ready" | "to_verify";
    }>;
    sourceUrls: string[];
  }>;
}

export interface DiagnosticCompanionState {
  audience?: string | null;
  summary: string;
  suggestedActions: Array<
    "prepare_application_draft" | "consult_programs" | "contact_advisor"
  >;
  applicationDraft?: DiagnosticApplicationDraft | null;
}
