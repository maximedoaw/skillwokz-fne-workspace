export type DiagnosticMode = "text" | "video";

export interface DiagnosticMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  source?: "text" | "voice";
}
