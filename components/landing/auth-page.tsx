"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type AuthPageProps = {
  mode: "login" | "signup";
};

const authContent = {
  login: {
    eyebrow: "Content de te revoir",
    title: "Se connecter",
    description: "Accède à ton espace pour retrouver les étapes de ton parcours.",
    fields: [
      { id: "email", label: "Adresse e-mail", type: "email" },
      { id: "password", label: "Mot de passe", type: "password" },
    ],
    submitLabel: "Se connecter",
    alternateText: "Tu n’as pas encore de compte ?",
    alternateLabel: "Créer un compte",
    alternateHref: "/inscription",
  },
  signup: {
    eyebrow: "Espace bénéficiaire FNE",
    title: "Créer un compte",
    description:
      "Crée ton espace pour démarrer ton parcours et valoriser tes compétences.",
    fields: [
      { id: "name", label: "Nom complet", type: "text" },
      { id: "email", label: "Adresse e-mail", type: "email" },
      { id: "password", label: "Mot de passe", type: "password" },
    ],
    submitLabel: "Créer mon compte",
    alternateText: "Tu as déjà un compte ?",
    alternateLabel: "Se connecter",
    alternateHref: "/connexion",
  },
} satisfies Record<
  AuthPageProps["mode"],
  {
    eyebrow: string;
    title: string;
    description: string;
    fields: { id: string; label: string; type: string }[];
    submitLabel: string;
    alternateText: string;
    alternateLabel: string;
    alternateHref: string;
  }
>;

export function AuthPage({ mode }: AuthPageProps) {
  const content = authContent[mode];
  const [notice, setNotice] = useState(
    "L’authentification n’est pas encore configurée. Rien n’est envoyé."
  );

  return (
    <main className="fne-oauth-background relative flex min-h-screen items-center justify-center px-5 py-10 md:px-8">
      <Link
        href="/"
        aria-label="Retour à l’accueil"
        className="absolute top-5 left-5 inline-flex size-11 items-center justify-center rounded-full border border-white/60 bg-white text-[#123b25] shadow-sm transition-colors hover:bg-[#e7f8ee] md:top-8 md:left-8"
      >
        <ArrowLeft aria-hidden="true" size={20} />
      </Link>

      <section className="w-full max-w-md rounded-2xl border border-white/70 bg-white p-7 shadow-[0_24px_80px_rgba(0,25,15,0.3)] md:p-9">
        <Link
          href="/"
          aria-label="Accueil FNE"
          className="mb-6 inline-flex"
        >
          <Image
            src="/logo.jpg"
            alt="FNE"
            width={204}
            height={246}
            className="h-16 w-auto object-contain"
          />
        </Link>
        <p className="text-sm font-medium text-[#087a49]">{content.eyebrow}</p>
        <h1 className="mt-2 text-3xl font-normal tracking-tight text-[#10291b]">
          {content.title}
        </h1>
        <p className="mt-2 text-sm leading-6 text-[#5b665f]">
          {content.description}
        </p>

        <Button
          type="button"
          variant="outline"
          onClick={() =>
            setNotice(
              "La connexion Google n’est pas encore configurée. Aucun compte n’a été contacté."
            )
          }
          className="mt-7 h-11 w-full rounded-md border-[#d8d8d4] bg-white font-medium text-[#27332b] hover:bg-[#f5f7f5]"
        >
          <GoogleIcon />
          Continuer avec Google
        </Button>

        <div className="my-6 flex items-center gap-3 text-xs text-[#7a837d]">
          <span className="h-px flex-1 bg-[#e5e9e5]" />
          <span>ou avec ton adresse e-mail</span>
          <span className="h-px flex-1 bg-[#e5e9e5]" />
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            setNotice(
              "L’authentification n’est pas encore configurée. Aucune donnée n’a été envoyée."
            );
          }}
          className="space-y-4"
          aria-label={content.title}
        >
          {content.fields.map((field) => (
            <div key={field.id} className="space-y-2">
              <Label htmlFor={field.id}>{field.label}</Label>
              <Input
                autoComplete={
                  field.id === "password"
                    ? mode === "login"
                      ? "current-password"
                      : "new-password"
                    : field.id
                }
                className="h-11 rounded-md border-[#d8d8d4] bg-white px-3"
                id={field.id}
                name={field.id}
                type={field.type}
                required
              />
            </div>
          ))}
          <Button
            type="submit"
            className="h-11 w-full rounded-md bg-[#42dc82] font-medium text-[#082c19] hover:bg-[#6be79d]"
          >
            {content.submitLabel}
          </Button>
        </form>

        <p
          role="status"
          aria-live="polite"
          className="mt-4 rounded-md bg-[#f0f7f2] px-3 py-2 text-xs leading-5 text-[#52645a]"
        >
          {notice}
        </p>

        <p className="mt-6 text-center text-sm text-[#5b665f]">
          {content.alternateText}{" "}
          <Link
            href={content.alternateHref}
            className="font-medium text-[#087a49] underline-offset-4 hover:underline"
          >
            {content.alternateLabel}
          </Link>
        </p>
        <Link
          href="/"
          className="mt-5 block text-center text-sm text-[#5b665f] underline underline-offset-4 hover:text-[#087a49]"
        >
          Retour à l’accueil
        </Link>
      </section>
    </main>
  );
}

function GoogleIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 48 48"
      className="size-5"
      focusable="false"
    >
      <path
        fill="#4285F4"
        d="M43.6 20.5H42V20H24v8h11.3A12 12 0 0 1 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.4 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.2-.1-2.3-.4-3.5z"
      />
      <path
        fill="#34A853"
        d="M6.3 14.7l6.6 4.8C14.7 14.4 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.4 4 24 4c-7.7 0-14.4 4.3-17.7 10.7z"
      />
      <path
        fill="#FBBC05"
        d="M24 44c5.2 0 9.9-2 13.4-5.3l-6.2-5.2C29.1 35.1 26.7 36 24 36c-5 0-9.2-3.1-11-7.5l-6.6 5.1C9.6 39.7 16.3 44 24 44z"
      />
      <path
        fill="#EA4335"
        d="M43.6 20.5H42V20H24v8h11.3c-.9 2.6-2.6 4.6-5.1 5.9l7.2 4.8C41.5 35 44 29.9 44 24c0-1.2-.1-2.3-.4-3.5z"
      />
    </svg>
  );
}
