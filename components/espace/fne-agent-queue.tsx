"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type QueuePage = {
  page: number; pageCount: number; total: number; city: string; region: string;
  items: { id: string; candidateName: string; targetRole: string; queuedAt: string }[];
};

export function FneAgentQueue() {
  const [data, setData] = useState<QueuePage | null>(null);
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(`/api/fne-agent/queue?page=${page}`, { cache: "no-store", signal: controller.signal });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Chargement impossible.");
        if (!controller.signal.aborted) setData(result as QueuePage);
      } catch (caught) {
        if (!controller.signal.aborted) setError(caught instanceof Error ? caught.message : "Chargement impossible.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [page, refresh]);

  function goTo(next: number) {
    setLoading(true);
    setError("");
    setPage(next);
  }

  return (
    <Card className="gap-0 border bg-white py-0 shadow-none">
      <CardHeader className="px-4 py-4 sm:px-5">
        <CardTitle className="text-base">Dossiers en attente d’attribution</CardTitle>
        {data ? <p className="text-sm text-[#526258]">{data.city}, {data.region} · {data.total} dossier(s)</p> : null}
      </CardHeader>
      <CardContent className="space-y-3 px-4 pb-4 sm:px-5">
        {loading ? <p role="status">Chargement de la file…</p> : error ? (
          <div><p role="alert" className="text-red-700">{error}</p><Button variant="outline" onClick={() => {
            setLoading(true); setError(""); setRefresh((value) => value + 1);
          }}>Réessayer</Button></div>
        ) : data?.items.length ? <>
          <ol className="divide-y">
            {data.items.map((item) => (
              <li key={item.id} className="flex flex-wrap justify-between gap-2 py-3">
                <div><p className="font-semibold">{item.candidateName}</p><p className="text-sm text-[#526258]">{item.targetRole}</p></div>
                <time dateTime={item.queuedAt} className="text-sm text-[#526258]">
                  Depuis le {new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(item.queuedAt))}
                </time>
              </li>
            ))}
          </ol>
          <nav aria-label="Pagination de la file d’attente" className="flex flex-wrap items-center justify-between gap-2">
            <Button variant="outline" disabled={data.page <= 1} onClick={() => goTo(data.page - 1)}>Précédent</Button>
            <span className="text-sm">Page {data.page} sur {data.pageCount}</span>
            <Button variant="outline" disabled={data.page >= data.pageCount} onClick={() => goTo(data.page + 1)}>Suivant</Button>
          </nav>
        </> : <p className="text-sm text-[#526258]">Aucun dossier en attente dans votre zone.</p>}
      </CardContent>
    </Card>
  );
}
