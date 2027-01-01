export const CATALOG_SOURCES = [
  "wikidata",
  "npm",
  "pypi",
  "crates",
  "github",
  "hackernews",
] as const;

export type CatalogSource = (typeof CATALOG_SOURCES)[number];

export type ImportedSoftware = {
  slug: string;
  name: string;
  website: string | null;
  summary: string | null;
  license: string | null;
  repoUrl: string | null;
  stars: number | null;
  source: CatalogSource;
  sourceUrl: string;
  fetchedAt: string;
};

export type SourceResult<T> = { ok: true; data: T } | { ok: false; error: string };
