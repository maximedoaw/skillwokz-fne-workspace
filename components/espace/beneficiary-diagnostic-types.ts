export type DiagnosticMode = "text" | "audio" | "video";

export interface DiagnosticMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  source?: "text" | "voice";
}
