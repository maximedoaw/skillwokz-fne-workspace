"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import type { FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";
import Link from "next/link";

type AuthPageProps = {
  mode: "login" | "signup";
  googleEnabled: boolean;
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

export function AuthPage({ mode, googleEnabled }: AuthPageProps) {
  const content = authContent[mode];
  const router = useRouter();
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [notice, setNotice] = useState(
    googleEnabled
      ? ""
      : "La connexion Google sera disponible après la configuration des identifiants OAuth."
  );
  const [isPending, setIsPending] = useState(false);

  async function handleEmailSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("");
    setIsPending(true);

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "");
    const password = String(formData.get("password") ?? "");
    const name = String(formData.get("name") ?? "");

    try {
      const result =
        mode === "signup"
          ? await authClient.signUp.email({
              name,
              email,
              password,
              callbackURL: "/onboarding",
            })
          : await authClient.signIn.email({
              email,
              password,
              callbackURL: "/onboarding",
            });

      if (result.error) {
        setNotice(result.error.message ?? "L’authentification a échoué.");
        return;
      }

      router.replace("/onboarding");
      router.refresh();
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "Une erreur inattendue a empêché l’authentification."
      );
    } finally {
      setIsPending(false);
    }
  }

  async function handleGoogleSignIn() {
    if (!googleEnabled) return;

    setNotice("");
    setIsPending(true);

    try {
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: "/onboarding",
      });

      if (result.error) {
        setNotice(result.error.message ?? "La connexion Google a échoué.");
      }
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "La connexion avec Google a échoué."
      );
    } finally {
      setIsPending(false);
    }
  }

  return (
    <main className="fne-oauth-background relative flex min-h-screen items-center justify-center px-5 py-10 md:px-8">
      <section className="w-full max-w-md rounded-2xl border border-white/70 bg-white p-7 shadow-[0_24px_80px_rgba(0,25,15,0.3)] md:p-9">
        <div className="mb-6 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              if (window.history.length > 1) {
                router.back();
              } else {
                router.push("/");
              }
            }}
            className="inline-flex h-10 items-center gap-2 rounded-full border border-[#d8e2da] bg-white px-3 text-sm font-medium text-[#31513d] transition-colors hover:bg-[#f0f7f2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087a49]"
          >
            <ArrowLeft aria-hidden="true" size={17} />
            <span>Retour</span>
          </button>
          <Image
            src="/logo.png"
            alt="FNE"
            width={204}
            height={246}
            className="h-12 w-auto object-contain"
            preload
          />
        </div>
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
          onClick={() => void handleGoogleSignIn()}
          disabled={!googleEnabled || isPending}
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
          onSubmit={handleEmailSubmit}
          className="space-y-4"
          aria-label={content.title}
        >
          {content.fields.map((field) => (
            <div
              key={field.id}
              className={`space-y-2 ${field.id === "password" ? "relative" : ""}`}
            >
              <Label htmlFor={field.id}>{field.label}</Label>
              <Input
                autoComplete={
                  field.id === "password"
                    ? mode === "login"
                      ? "current-password"
                      : "new-password"
                    : field.id
                }
                className={`h-11 rounded-md border-[#d8d8d4] bg-white px-3 ${
                  field.id === "password" ? "pr-11" : ""
                }`}
                id={field.id}
                name={field.id}
                type={
                  field.id === "password" && passwordVisible
                    ? "text"
                    : field.type
                }
                minLength={field.id === "password" ? 8 : undefined}
                maxLength={field.id === "password" ? 128 : undefined}
                required
              />
              {field.id === "password" && (
                <button
                  type="button"
                  aria-label={
                    passwordVisible
                      ? "Masquer le mot de passe"
                      : "Afficher le mot de passe"
                  }
                  aria-pressed={passwordVisible}
                  onClick={() => setPasswordVisible((visible) => !visible)}
                  className="absolute right-3 bottom-0 flex h-11 items-center text-[#65736a] transition-colors hover:text-[#087a49] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087a49]"
                >
                  {passwordVisible ? (
                    <EyeOff aria-hidden="true" size={19} />
                  ) : (
                    <Eye aria-hidden="true" size={19} />
                  )}
                </button>
              )}
            </div>
          ))}
          <Button
            type="submit"
            disabled={isPending}
            className="h-11 w-full rounded-md bg-[#42dc82] font-medium text-[#082c19] hover:bg-[#6be79d]"
          >
            {isPending ? "Patiente un instant…" : content.submitLabel}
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
