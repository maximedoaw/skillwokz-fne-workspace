"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Search } from "lucide-react";
import { useRouter } from "next/navigation";

import { Input } from "@/components/ui/input";

export function OpportunitySearchInput({
  initialQuery,
  pathname,
  anchor,
  placeholder,
}: {
  initialQuery: string;
  pathname: string;
  anchor: string;
  placeholder: string;
}) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [isPending, startTransition] = useTransition();
  const previousInitialQuery = useRef(initialQuery);

  useEffect(() => {
    const previousQuery = previousInitialQuery.current;
    previousInitialQuery.current = initialQuery;
    if (query.trim() === previousQuery) {
      setQuery(initialQuery);
    }
  }, [initialQuery, query]);

  useEffect(() => {
    const normalizedQuery = query.trim();
    if (normalizedQuery === initialQuery) {
      return;
    }

    const timeout = window.setTimeout(() => {
      const params = new URLSearchParams();
      if (normalizedQuery) {
        params.set("q", normalizedQuery);
      }
      const search = params.toString();
      const href = `${pathname}${search ? `?${search}` : ""}#${anchor}`;
      startTransition(() => router.replace(href, { scroll: false }));
    }, 300);

    return () => window.clearTimeout(timeout);
  }, [anchor, initialQuery, pathname, query, router]);

  return (
    <div
      role="search"
      aria-label="Rechercher une opportunité"
      aria-busy={isPending || query.trim() !== initialQuery}
      className="relative"
    >
      <label htmlFor="published-opportunity-search" className="sr-only">
        {placeholder}
      </label>
      <Search
        size={17}
        className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#727c74]"
        aria-hidden="true"
      />
      <Input
        id="published-opportunity-search"
        type="search"
        maxLength={120}
        value={query}
        onChange={(event) => setQuery(event.currentTarget.value)}
        placeholder={placeholder}
        className="min-h-11 border-[#d3d8df] bg-white pl-10"
      />
      <span className="sr-only" role="status" aria-live="polite">
        {isPending ? "Mise à jour des résultats…" : ""}
      </span>
    </div>
  );
}
