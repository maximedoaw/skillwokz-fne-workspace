import { and, count, desc, eq, ilike, or } from "drizzle-orm";
import {
  ArrowUpRight,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  Clock3,
  GraduationCap,
  MapPin,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { OpportunityApplyButton } from "@/components/opportunities/opportunity-apply-button";
import { OpportunitySearchInput } from "@/components/opportunities/opportunity-search-input";
import { db } from "@/lib/db";
import { fneAgentOpportunity } from "@/lib/db/schema";

const pageSize = 6;

export type OfferSearchParams = Promise<
  Record<string, string | string[] | undefined>
>;

export type OpportunityType = "employment" | "training";

type PublishedOpportunitiesProps = {
  searchParams: OfferSearchParams;
  pageParam: string;
  pathname: string;
  opportunityType: OpportunityType;
  title?: string;
  description?: string;
};

export async function PublishedOpportunities({
  searchParams,
  pageParam,
  pathname,
  opportunityType,
  title,
  description,
}: PublishedOpportunitiesProps) {
  const params = await searchParams;
  const requestedPage = parsePage(params[pageParam]);
  const query = parseSearchTerm(params.q);
  const paginationAnchor =
    opportunityType === "employment"
      ? "offres-publiees"
      : "formations-publiees";
  const singularLabel =
    opportunityType === "employment" ? "offre d’emploi" : "formation";
  const pluralLabel =
    opportunityType === "employment" ? "offre" : "formation";
  const searchPlaceholder =
    opportunityType === "employment"
      ? "Rechercher par métier, entreprise ou ville"
      : "Rechercher par formation, organisme ou ville";
  const filters = query
    ? and(
        eq(fneAgentOpportunity.type, opportunityType),
        or(
          ilike(fneAgentOpportunity.title, searchPattern(query)),
          ilike(fneAgentOpportunity.organizationName, searchPattern(query)),
          ilike(fneAgentOpportunity.description, searchPattern(query)),
          ilike(fneAgentOpportunity.city, searchPattern(query)),
          ilike(fneAgentOpportunity.region, searchPattern(query)),
          ilike(fneAgentOpportunity.contractType, searchPattern(query)),
          ilike(fneAgentOpportunity.duration, searchPattern(query)),
        ),
      )
    : eq(fneAgentOpportunity.type, opportunityType);
  const [countResult] = await db
    .select({ total: count() })
    .from(fneAgentOpportunity)
    .where(filters);
  const total = countResult?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(requestedPage, totalPages);

  const offers = await db
    .select({
      id: fneAgentOpportunity.id,
      title: fneAgentOpportunity.title,
      organizationName: fneAgentOpportunity.organizationName,
      description: fneAgentOpportunity.description,
      city: fneAgentOpportunity.city,
      region: fneAgentOpportunity.region,
      contractType: fneAgentOpportunity.contractType,
      duration: fneAgentOpportunity.duration,
      startDate: fneAgentOpportunity.startDate,
      applicationUrl: fneAgentOpportunity.applicationUrl,
      createdAt: fneAgentOpportunity.createdAt,
    })
    .from(fneAgentOpportunity)
    .where(filters)
    .orderBy(desc(fneAgentOpportunity.createdAt), desc(fneAgentOpportunity.id))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  return (
    <section
      id={paginationAnchor}
      aria-labelledby={title ? "published-opportunities-title" : undefined}
      className="space-y-6"
    >
      {title ? (
        <header className="max-w-3xl space-y-3">
          <h2
            id="published-opportunities-title"
            className="text-2xl font-semibold tracking-tight text-[#17231b] sm:text-3xl"
          >
            {title}
          </h2>
          {description ? (
            <p className="text-sm leading-6 text-[#5b665e] sm:text-base">
              {description}
            </p>
          ) : null}
        </header>
      ) : null}

      <OpportunitySearchInput
        initialQuery={query}
        pathname={pathname}
        anchor={paginationAnchor}
        placeholder={searchPlaceholder}
      />

      {offers.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {offers.map((offer) => (
            <OpportunityCard
              key={offer.id}
              offer={offer}
              type={opportunityType}
            />
          ))}
        </div>
      ) : (
        <Card className="border border-[#dce2dc] bg-white shadow-sm ring-0">
          <CardContent className="p-6">
            <p className="font-semibold text-[#26392d]">
              {query
                ? `Aucune ${singularLabel} ne correspond à votre recherche.`
                : `Aucune ${singularLabel} publiée pour le moment.`}
            </p>
            <p className="mt-2 text-sm leading-6 text-[#657168]">
              {query
                ? "Essaie un autre métier, une autre entreprise ou une autre ville."
                : `Les nouvelles publications des agents FNE apparaîtront ici.`}
            </p>
          </CardContent>
        </Card>
      )}

      {total > 0 ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-[#626b64]">
            {total} {pluralLabel}{total > 1 ? "s" : ""} publiée
            {total > 1 ? "s" : ""} · Page {page} sur {totalPages}
          </p>
          {totalPages > 1 ? (
            <OfferPagination
              currentPage={page}
              totalPages={totalPages}
              pathname={pathname}
              pageParam={pageParam}
              query={query}
              paginationAnchor={paginationAnchor}
              type={opportunityType}
            />
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

export function PublishedOpportunitiesFallback({
  type = "employment",
}: {
  type?: OpportunityType;
}) {
  const label = type === "employment" ? "offres d’emploi" : "formations";

  return (
    <section
      aria-label={`${label} en chargement`}
      aria-busy="true"
      className="space-y-6"
    >
      <p role="status" className="text-sm text-[#626b64]">
        Chargement des {label}…
      </p>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => (
          <Card
            key={index}
            className="min-h-64 animate-pulse border border-[#dce2dc] bg-white shadow-sm ring-0"
          >
            <CardContent className="space-y-4 p-5">
              <div className="h-5 w-28 rounded bg-[#edf0ec]" />
              <div className="h-6 w-4/5 rounded bg-[#edf0ec]" />
              <div className="h-4 w-2/3 rounded bg-[#edf0ec]" />
              <div className="h-16 rounded bg-[#f4f5f2]" />
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}

function OpportunityCard({
  offer,
  type,
}: {
  offer: {
    id: string;
    title: string;
    organizationName: string;
    description: string;
    city: string;
    region: string;
    contractType: string | null;
    duration: string | null;
    startDate: string | null;
    applicationUrl: string | null;
    createdAt: Date;
  };
  type: OpportunityType;
}) {
  const applicationUrl = getSafeApplicationUrl(offer.applicationUrl);
  const startDate = formatIsoDate(offer.startDate);
  const isTraining = type === "training";

  return (
    <Card className="flex h-full flex-col gap-0 border border-[#dce2dc] bg-white py-0 shadow-sm ring-0 transition-shadow hover:shadow-md">
      <CardHeader className="gap-3 px-5 pt-5 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge className="h-6 border-0 bg-[#eaf9ef] px-2.5 text-[#17643a]">
            {isTraining ? (
              <>
                <GraduationCap aria-hidden="true" />
                Formation
              </>
            ) : (
              "Offre d’emploi"
            )}
          </Badge>
          <time
            dateTime={offer.createdAt.toISOString()}
            className="text-xs text-[#727c74]"
          >
            Publiée le {formatDate(offer.createdAt)}
          </time>
        </div>
        <CardTitle className="text-lg font-semibold leading-snug text-[#22372a]">
          {offer.title}
        </CardTitle>
        <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-[#5b665e]">
          <span className="inline-flex items-center gap-1.5">
            <Building2
              size={15}
              className="shrink-0 text-[#087a49]"
              aria-hidden="true"
            />
            {offer.organizationName}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MapPin
              size={15}
              className="shrink-0 text-[#087a49]"
              aria-hidden="true"
            />
            {[offer.city, offer.region].filter(Boolean).join(", ")}
          </span>
        </div>
      </CardHeader>

      <CardContent className="flex-1 px-5 pb-5">
        <CardDescription className="line-clamp-4 min-h-20 leading-6 text-[#5b665e]">
          {offer.description}
        </CardDescription>
        <div className="mt-4 flex flex-wrap gap-2">
          {!isTraining && offer.contractType ? (
            <Badge
              variant="outline"
              className="h-6 border-[#dce2dc] text-[#526258]"
            >
              <BriefcaseBusiness aria-hidden="true" />
              {offer.contractType}
            </Badge>
          ) : null}
          {isTraining && offer.duration ? (
            <Badge
              variant="outline"
              className="h-6 border-[#dce2dc] text-[#526258]"
            >
              <Clock3 aria-hidden="true" />
              {offer.duration}
            </Badge>
          ) : null}
          {startDate ? (
            <Badge
              variant="outline"
              className="h-6 border-[#dce2dc] text-[#526258]"
            >
              <CalendarDays aria-hidden="true" />
              Dès le {startDate}
            </Badge>
          ) : null}
        </div>
      </CardContent>

      <CardFooter className="mt-auto justify-between gap-3 border-t border-[#e5e7e5] bg-[#fcfcfa] p-4">
        <OpportunityApplyButton opportunityId={offer.id} type={type} />
        {applicationUrl ? (
          <Button
            render={
              <a
                href={applicationUrl}
                target="_blank"
                rel="noopener noreferrer"
              />
            }
            nativeButton={false}
            className="min-h-10 bg-[#087a49] px-4 text-white hover:bg-[#06663d]"
          >
            {isTraining ? "Voir la formation" : "Voir l’offre"}
            <ArrowUpRight aria-hidden="true" />
          </Button>
        ) : null}
      </CardFooter>
    </Card>
  );
}

function OfferPagination({
  currentPage,
  totalPages,
  pathname,
  pageParam,
  query,
  paginationAnchor,
  type,
}: {
  currentPage: number;
  totalPages: number;
  pathname: string;
  pageParam: string;
  query: string;
  paginationAnchor: string;
  type: OpportunityType;
}) {
  const pages = getVisiblePages(currentPage, totalPages);
  const hrefForPage = (page: number) => {
    const params = new URLSearchParams();
    if (page > 1) {
      params.set(pageParam, String(page));
    }
    if (query) {
      params.set("q", query);
    }
    const search = params.toString();
    return `${pathname}${search ? `?${search}` : ""}#${paginationAnchor}`;
  };

  return (
    <Pagination
      aria-label={`Pagination des ${type === "employment" ? "offres d’emploi" : "formations"}`}
      className="mx-0 w-auto"
    >
      <PaginationContent className="flex-wrap">
        <PaginationItem>
          <PaginationPrevious
            href={currentPage > 1 ? hrefForPage(currentPage - 1) : undefined}
            aria-disabled={currentPage <= 1}
            tabIndex={currentPage <= 1 ? -1 : undefined}
            className={
              currentPage <= 1 ? "pointer-events-none opacity-50" : undefined
            }
            text="Précédent"
          />
        </PaginationItem>
        {pages.map((item, index) =>
          item === "ellipsis" ? (
            <PaginationItem key={`ellipsis-${index}`}>
              <PaginationEllipsis />
            </PaginationItem>
          ) : (
            <PaginationItem key={item}>
              <PaginationLink
                href={hrefForPage(item)}
                isActive={item === currentPage}
                aria-label={`Page ${item}`}
              >
                {item}
              </PaginationLink>
            </PaginationItem>
          ),
        )}
        <PaginationItem>
          <PaginationNext
            href={
              currentPage < totalPages
                ? hrefForPage(currentPage + 1)
                : undefined
            }
            aria-disabled={currentPage >= totalPages}
            tabIndex={currentPage >= totalPages ? -1 : undefined}
            className={
              currentPage >= totalPages
                ? "pointer-events-none opacity-50"
                : undefined
            }
            text="Suivant"
          />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}

function getVisiblePages(currentPage: number, totalPages: number) {
  const pages = Array.from(
    new Set(
      [1, currentPage - 1, currentPage, currentPage + 1, totalPages].filter(
        (page) => page >= 1 && page <= totalPages,
      ),
    ),
  ).sort((left, right) => left - right);
  const visible: Array<number | "ellipsis"> = [];

  pages.forEach((page, index) => {
    if (index > 0 && page - pages[index - 1] > 1) {
      visible.push("ellipsis");
    }
    visible.push(page);
  });

  return visible;
}

function parsePage(value: string | string[] | undefined) {
  const pageValue = Array.isArray(value) ? value[0] : value;
  if (!pageValue || !/^\d+$/u.test(pageValue)) {
    return 1;
  }

  const page = Number(pageValue);
  return Number.isSafeInteger(page) && page > 0 ? page : 1;
}

function parseSearchTerm(value: string | string[] | undefined) {
  const query = Array.isArray(value) ? value[0] : value;
  return query?.trim().slice(0, 120) ?? "";
}

function searchPattern(query: string) {
  return `%${query.replace(/[\\%_]/gu, "\\$&")}%`;
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatIsoDate(value: string | null) {
  if (!value) {
    return null;
  }

  const date = new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function getSafeApplicationUrl(value: string | null) {
  if (!value) {
    return null;
  }

  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:"
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}
