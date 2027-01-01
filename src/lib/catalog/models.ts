import { cheapestMonthly, type BillingPeriod } from "./pricing";

type CatalogPlan = {
  id: string;
  name: string;
  price: number;
  currency: string;
  billing_period: BillingPeriod;
  source_url: string | null;
  verified_at: string | null;
};

export type CatalogCategory = {
  id: string;
  slug: string;
  name: string;
};

/** Shape returned by the PostgREST select in the catalog routes. */
export type CatalogSoftware = {
  id: string;
  slug: string;
  name: string;
  brand: string | null;
  website: string | null;
  logo_url: string | null;
  summary: string | null;
  license: string | null;
  repo_url: string | null;
  stars: number | null;
  source: string;
  source_url: string;
  fetched_at: string;
  rating_avg: number | null;
  rating_count: number;
  updated_at: string;
  catalog_categories: CatalogCategory | null;
  catalog_plans: CatalogPlan[];
};

export type CatalogItem = CatalogSoftware & {
  monthly: number | null;
  currency: string | null;
};

export const CATALOG_SELECT = [
  "id,slug,name,brand,website,logo_url,summary,license,repo_url,stars,source,source_url,fetched_at,rating_avg,rating_count,updated_at",
  "catalog_categories(id,slug,name)",
  "catalog_plans(id,name,price,currency,billing_period,source_url,verified_at)",
].join(",");

export function enrichSoftware(row: CatalogSoftware): CatalogItem {
  const cheapest = cheapestMonthly(row.catalog_plans ?? []);
  return {
    ...row,
    catalog_plans: row.catalog_plans ?? [],
    monthly: cheapest?.amount ?? null,
    currency: cheapest?.currency ?? null,
  };
}
