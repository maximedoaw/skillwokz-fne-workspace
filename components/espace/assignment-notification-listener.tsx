"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { notify } from "@/lib/toast-notifications";

type ReviewEvent = {
  id: string;
  action: "approved" | "needs_documents" | "message";
};

export function AssignmentNotificationListener() {
  const pathname = usePathname();
  const seen = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    let pending = false;
    async function refresh() {
      if (pending) return;
      pending = true;
      try {
        const response = await fetch("/api/beneficiary/assignment-status", { cache: "no-store" });
        if (response.status === 401) {
          window.clearInterval(timer);
          seen.current = null;
          return;
        }
        if (!response.ok) return;
        const result = await response.json() as { enabled: boolean; reviewHistory: ReviewEvent[] };
        if (!active || !result.enabled) return;
        const latest = result.reviewHistory.at(-1);
        if (!latest || latest.id === seen.current) return;
        let previouslySeen = seen.current;
        try {
          previouslySeen ??= window.localStorage.getItem("fne-last-review-event");
        } catch {
          // Storage may be unavailable.
        }
        const previousIndex = result.reviewHistory.findIndex((event) => event.id === previouslySeen);
        const events = previousIndex < 0 ? [latest] : result.reviewHistory.slice(previousIndex + 1);
        seen.current = latest.id;
        try {
          window.localStorage.setItem("fne-last-review-event", latest.id);
        } catch {
          // The in-memory reference prevents repeat notifications.
        }
        if (previouslySeen === latest.id) return;
        for (const event of events) {
          if (event.action === "needs_documents") {
            notify("warning", "Ton conseiller FNE a signalé des pièces manquantes. Consulte ton suivi.");
          } else if (event.action === "approved") {
            notify("success", "Ton dossier a été validé par un conseiller FNE.");
          } else {
            notify("info", "Tu as reçu un message de ton conseiller FNE. Consulte ton suivi.");
          }
        }
      } catch {
        // Retry on the next interval.
      } finally {
        pending = false;
      }
    }
    const timer = window.setInterval(() => void refresh(), 5000);
    void refresh();
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [pathname]);

  return null;
}
