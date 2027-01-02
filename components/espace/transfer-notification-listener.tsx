"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { notify } from "@/lib/toast-notifications";

type TransferEvent = { id: string; status: "pending" | "approved" | "rejected"; requesterId: string };

export function TransferNotificationListener({ role }: { role: "head" | "agent" }) {
  const router = useRouter();
  useEffect(() => {
    let active = true;
    let pending = false;
    const seen = new Map<string, string>();
    async function refresh() {
      if (pending) return;
      pending = true;
      try {
        const response = await fetch("/api/fne-agency/transfer-events", { cache: "no-store" });
        if (!response.ok) return;
        const data = await response.json() as { events: TransferEvent[] };
        if (!active || !Array.isArray(data.events)) return;
        let changed = false;
        for (const event of data.events) {
          const key = "fne-transfer-" + role + "-" + event.id;
          let previous = seen.get(key);
          try { previous ??= sessionStorage.getItem(key) ?? undefined; } catch { /* Storage unavailable. */ }
          if (previous === event.status) continue;
          seen.set(key, event.status);
          try { sessionStorage.setItem(key, event.status); } catch { /* Storage unavailable. */ }
          if (role === "head" && event.status === "pending") {
            notify("info", "Une demande de transfert est arrivée. Consulte ton tableau de bord.");
          } else if (role === "agent" && event.status !== "pending") {
            notify(event.status === "approved" ? "success" : "warning",
              event.status === "approved" ? "Un transfert a été validé par le chef d’agence." : "Une demande de transfert a été refusée.");
          }
          changed = true;
        }
        if (changed) {
          window.dispatchEvent(new Event("fne-transfers-changed"));
          router.refresh();
        }
      } catch {
        // Retry on the next poll.
      } finally { pending = false; }
    }
    void refresh();
    const timer = window.setInterval(() => void refresh(), 5000);
    return () => { active = false; window.clearInterval(timer); };
  }, [role, router]);
  return null;
}
