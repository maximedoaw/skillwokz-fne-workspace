import type { Metadata } from "next";

import { AuthPage } from "@/components/landing/auth-page";

export const metadata: Metadata = {
  title: "Se connecter — FNE",
  description: "Accéder à son espace FNE.",
};

export default function LoginPage() {
  const googleEnabled = Boolean(
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
  );

  return <AuthPage mode="login" googleEnabled={googleEnabled} />;
}
