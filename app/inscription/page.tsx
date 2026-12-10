import type { Metadata } from "next";

import { AuthPage } from "@/components/landing/auth-page";

export const metadata: Metadata = {
  title: "Créer un compte — FNE",
  description: "Créer un espace FNE et démarrer son parcours.",
};

export default function SignupPage() {
  return <AuthPage mode="signup" />;
}
