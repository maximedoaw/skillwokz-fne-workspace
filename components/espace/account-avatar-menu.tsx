"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ChevronDown, LogOut, Settings } from "lucide-react";

import {
  Avatar,
  AvatarFallback,
} from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { authClient } from "@/lib/auth-client";
import { workspacePaths } from "@/lib/routes";

export function AccountAvatarMenu({
  userName,
  email,
  role,
  appearance = "light",
  showName = false,
}: {
  userName: string;
  email: string;
  role: "beneficiary" | "fne_agent" | "entrepreneur";
  appearance?: "light" | "dark";
  showName?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [error, setError] = useState("");
  const settingsHref =
    role === "beneficiary"
      ? workspacePaths.beneficiarySettings
      : role === "entrepreneur"
        ? workspacePaths.entrepreneurSettings
        : workspacePaths.fneAgentSettings;
  const initials = userName
    .trim()
    .split(/\s+/u)
    .slice(0, 2)
    .map((part) => part.slice(0, 1))
    .join("")
    .toLocaleUpperCase("fr") || "F";
  const isDark = appearance === "dark";

  async function signOut() {
    if (isSigningOut) {
      return;
    }

    setIsSigningOut(true);
    setError("");
    try {
      const result = await authClient.signOut();
      if (result.error) {
        setError(result.error.message ?? "La déconnexion a échoué.");
        setOpen(true);
        return;
      }

      router.replace("/connexion");
      router.refresh();
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "La déconnexion a échoué.",
      );
      setOpen(true);
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    <DropdownMenu
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (nextOpen) {
          setError("");
        }
      }}
    >
      <DropdownMenuTrigger
        aria-label={`Ouvrir le menu du compte de ${userName}`}
        className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-md p-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${
          isDark
            ? "text-white hover:bg-white/10 focus-visible:outline-[#b9f4cc]"
            : "text-[#31513d] hover:bg-[#f0f7f2] focus-visible:outline-[#16854d]"
        }`}
      >
        <Avatar className="size-9 border border-white/60 bg-[#e3f3e8] text-[#087a49]">
          <AvatarFallback className="bg-[#e3f3e8] text-sm font-semibold text-[#087a49]">
            {initials}
          </AvatarFallback>
        </Avatar>
        {showName ? (
          <span className="hidden max-w-32 truncate text-sm font-medium sm:inline">
            {userName}
          </span>
        ) : null}
        <ChevronDown size={15} aria-hidden="true" className="hidden sm:block" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="w-64 border border-[#dce2dc] bg-white text-[#26392d]"
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel className="space-y-1 px-2 py-2">
            <span className="block truncate text-sm font-semibold text-[#22372a]">
              {userName}
            </span>
            <span className="block truncate text-xs font-normal text-[#657168]">
              {email}
            </span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            render={
              <Link href={settingsHref} className="min-h-10">
                <Settings size={16} aria-hidden="true" />
                Paramètres
              </Link>
            }
          />
          <DropdownMenuItem
            disabled={isSigningOut}
            onClick={() => void signOut()}
            className="min-h-10"
          >
            <LogOut size={16} aria-hidden="true" />
            {isSigningOut ? "Déconnexion…" : "Se déconnecter"}
          </DropdownMenuItem>
        </DropdownMenuGroup>
        {error ? (
          <>
            <DropdownMenuSeparator />
            <p role="alert" className="px-2 py-2 text-xs leading-5 text-red-700">
              {error}
            </p>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
