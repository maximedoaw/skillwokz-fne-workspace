import type { Metadata } from "next";

import { AuthPage } from "@/components/landing/auth-page";

export const metadata: Metadata = {
  title: "Se connecter — FNE",
  description: "Accéder à son espace FNE.",
};

export default function LoginPage() {
  return <AuthPage mode="login" />;
}
