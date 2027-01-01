import { z } from "zod";
import { fetchWithTimeout } from "@/lib/fetch-client";
import {
  CATALOG_SOURCES,
  type CatalogSource,
  type ImportedSoftware,
  type SourceResult,
} from "./types";

const USER_AGENT = "Subsight-Catalog/1.0 (https://subsight-tracker.vercel.app)";
const REQUEST_TIMEOUT_MS = 10_000;
const SUMMARY_MAX_LENGTH = 300;
const LICENSE_MAX_LENGTH = 100;
const HN_RESULT_LIMIT = 10;
const WIKIDATA_ENTITY_LIMIT = 5;

function isCatalogSource(value: string): value is CatalogSource {
  return (CATALOG_SOURCES as readonly string[]).includes(value);
}

function slugify(value: string): string | null {
  const slug = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || null;
}

export function slugFromUrl(url: string | null): string | null {
  if (!url) return null;
  try {
    const hostname = new URL(url).hostname.toLowerCase().replace(/^www\./, "");
    return slugify(hostname);
  } catch {
    return null;
  }
}

function parseAbsoluteUrl(value: string | null | undefined, httpsOnly: boolean): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  try {
    const { protocol } = new URL(trimmed);
    if (protocol === "https:") return trimmed;
    if (!httpsOnly && protocol === "http:") return trimmed;
    return null;
  } catch {
    return null;
  }
}

function capText(value: string | null): string | null {
  if (!value) return null;
  const text = value.replace(/\s+/g, " ").trim();
  if (!text) return null;
  if (text.length <= SUMMARY_MAX_LENGTH) return text;
  return text.slice(0, SUMMARY_MAX_LENGTH).trimEnd();
}

function capLicense(value: string | null): string | null {
  if (!value) return null;
  const text = value.replace(/\s+/g, " ").trim();
  if (!text) return null;
  if (text.length <= LICENSE_MAX_LENGTH) return text;
  return text.slice(0, LICENSE_MAX_LENGTH).trimEnd();
}

function normalizeStars(value: number | null): number | null {
  if (value === null || !Number.isFinite(value) || value < 0) return null;
  return Math.min(Math.floor(value), Number.MAX_SAFE_INTEGER);
}

function normalizeFetchedAt(value: string | null): string {
  if (value) {
    const timestamp = Date.parse(value);
    if (!Number.isNaN(timestamp)) return new Date(timestamp).toISOString();
  }
  return new Date().toISOString();
}

export function normalizeImported(
  input: Partial<ImportedSoftware> & { name: string; source: CatalogSource; sourceUrl: string },
): ImportedSoftware | null {
  const name = input.name.trim();
  if (!name) return null;
  if (!isCatalogSource(input.source)) return null;

  const sourceUrl = parseAbsoluteUrl(input.sourceUrl, false);
  if (!sourceUrl) return null;

  const website = parseAbsoluteUrl(input.website, true);
  const repoUrl = parseAbsoluteUrl(input.repoUrl, false);
  const slug = slugify(input.slug ?? "") ?? slugFromUrl(website) ?? slugify(name);
  if (!slug) return null;

  return {
    slug,
    name,
    website,
    summary: capText(input.summary ?? null),
    license: capLicense(input.license ?? null),
    repoUrl,
    stars: normalizeStars(input.stars ?? null),
    source: input.source,
    sourceUrl,
    fetchedAt: normalizeFetchedAt(input.fetchedAt ?? null),
  };
}

function cleanRepoUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  let url = value.trim();
  if (url.startsWith("git+")) url = url.slice(4);
  if (url.startsWith("git://")) url = `https://${url.slice(6)}`;
  if (url.endsWith(".git")) url = url.slice(0, -4);
  return url || null;
}

async function requestJson(url: string): Promise<unknown> {
  try {
    const response = await fetchWithTimeout(url, {
      headers: {
        Accept: "application/json",
        "User-Agent": USER_AGENT,
      },
      timeoutMs: REQUEST_TIMEOUT_MS,
    });
    if (!response.ok) return null;
    return (await response.json()) as unknown;
  } catch {
    return null;
  }
}

const npmPackageSchema = z.object({
  name: z.string(),
  description: z.string().nullish(),
  homepage: z.string().nullish(),
  license: z
    .union([z.string(), z.object({ type: z.string() })])
    .nullish(),
  repository: z
    .union([z.string(), z.object({ url: z.string() })])
    .nullish(),
});

export async function fetchNpmPackage(
  name: string,
): Promise<SourceResult<ImportedSoftware> | null> {
  const packageName = name.trim();
  if (!packageName) return null;

  const payload = await requestJson(`https://registry.npmjs.org/${encodeURIComponent(packageName)}`);
  if (payload === null) return null;

  const parsed = npmPackageSchema.safeParse(payload);
  if (!parsed.success) return { ok: false, error: "Unexpected npm registry response" };

  const pkg = parsed.data;
  const repository = typeof pkg.repository === "string" ? pkg.repository : pkg.repository?.url;
  const license = typeof pkg.license === "string" ? pkg.license : pkg.license?.type;
  const software = normalizeImported({
    name: pkg.name,
    slug: pkg.name,
    summary: pkg.description ?? null,
    license: license ?? null,
    website: pkg.homepage ?? null,
    repoUrl: cleanRepoUrl(repository),
    source: "npm",
    sourceUrl: `https://www.npmjs.com/package/${packageName}`,
  });
  return software ? { ok: true, data: software } : null;
}

const pypiProjectSchema = z.object({
  info: z.object({
    name: z.string(),
    summary: z.string().nullish(),
    license: z.string().nullish(),
    license_expression: z.string().nullish(),
    home_page: z.string().nullish(),
    home_page_url: z.string().nullish(),
    project_urls: z.record(z.string(), z.unknown()).nullish(),
  }),
});

function pickProjectUrl(projectUrls: Record<string, unknown>, keys: string[]): string | null {
  for (const key of keys) {
    const value = projectUrls[key];
    if (typeof value === "string" && value.trim()) return value;
  }
  return null;
}

export async function fetchPyPIPackage(
  name: string,
): Promise<SourceResult<ImportedSoftware> | null> {
  const packageName = name.trim();
  if (!packageName) return null;

  const payload = await requestJson(`https://pypi.org/pypi/${encodeURIComponent(packageName)}/json`);
  if (payload === null) return null;

  const parsed = pypiProjectSchema.safeParse(payload);
  if (!parsed.success) return { ok: false, error: "Unexpected PyPI response" };

  const info = parsed.data.info;
  const projectUrls = info.project_urls ?? {};
  const website =
    info.home_page_url ??
    info.home_page ??
    pickProjectUrl(projectUrls, ["Homepage", "Home", "Website"]);
  const repository = pickProjectUrl(projectUrls, [
    "Source",
    "Source Code",
    "Repository",
    "Code",
    "GitHub",
  ]);
  const software = normalizeImported({
    name: info.name,
    slug: info.name,
    summary: info.summary ?? null,
    license: info.license_expression ?? info.license ?? null,
    website,
    repoUrl: repository,
    source: "pypi",
    sourceUrl: `https://pypi.org/project/${encodeURIComponent(packageName)}/`,
  });
  return software ? { ok: true, data: software } : null;
}

const cratesCrateSchema = z.object({
  crate: z.object({
    name: z.string(),
    description: z.string().nullish(),
    homepage: z.string().nullish(),
    repository: z.string().nullish(),
  }),
});

export async function fetchCratesPackage(
  name: string,
): Promise<SourceResult<ImportedSoftware> | null> {
  const crateName = name.trim();
  if (!crateName) return null;

  const payload = await requestJson(`https://crates.io/api/v1/crates/${encodeURIComponent(crateName)}`);
  if (payload === null) return null;

  const parsed = cratesCrateSchema.safeParse(payload);
  if (!parsed.success) return { ok: false, error: "Unexpected crates.io response" };

  const crate = parsed.data.crate;
  const software = normalizeImported({
    name: crate.name,
    slug: crate.name,
    summary: crate.description ?? null,
    website: crate.homepage ?? null,
    repoUrl: crate.repository ?? null,
    source: "crates",
    sourceUrl: `https://crates.io/crates/${encodeURIComponent(crateName)}`,
  });
  return software ? { ok: true, data: software } : null;
}

const githubRepoSchema = z.object({
  name: z.string(),
  html_url: z.string(),
  description: z.string().nullish(),
  homepage: z.string().nullish(),
  stargazers_count: z.number().nullish(),
  license: z.object({ spdx_id: z.string().nullish() }).nullish(),
});

export async function fetchGitHubRepo(
  fullName: string,
): Promise<SourceResult<ImportedSoftware> | null> {
  const parts = fullName.trim().split("/");
  if (parts.length !== 2) return null;
  const owner = parts[0]?.trim();
  const repo = parts[1]?.trim();
  if (!owner || !repo) return null;

  const payload = await requestJson(
    `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
  );
  if (payload === null) return null;

  const parsed = githubRepoSchema.safeParse(payload);
  if (!parsed.success) return { ok: false, error: "Unexpected GitHub response" };

  const repository = parsed.data;
  const spdxId = repository.license?.spdx_id ?? null;
  const license = spdxId && spdxId !== "NOASSERTION" ? spdxId : null;
  const software = normalizeImported({
    name: repository.name,
    slug: repository.name,
    summary: repository.description ?? null,
    license,
    website: repository.homepage ?? null,
    repoUrl: repository.html_url,
    stars: repository.stargazers_count ?? null,
    source: "github",
    sourceUrl: repository.html_url,
  });
  return software ? { ok: true, data: software } : null;
}

const wikidataSearchSchema = z.object({
  search: z.array(z.object({ id: z.string() })).nullish(),
});

const wikidataEntitySchema = z.object({
  id: z.string(),
  labels: z.record(z.string(), z.object({ value: z.string() })).nullish(),
  descriptions: z.record(z.string(), z.object({ value: z.string() })).nullish(),
  claims: z
    .record(
      z.string(),
      z.array(
        z.object({
          mainsnak: z
            .object({
              datavalue: z.object({ value: z.unknown() }).nullish(),
            })
            .nullish(),
        }),
      ),
    )
    .nullish(),
});

type WikidataEntity = z.infer<typeof wikidataEntitySchema>;

const wikidataEntitiesSchema = z.object({
  entities: z.record(z.string(), wikidataEntitySchema),
});

const wikidataLabelsSchema = z.object({
  entities: z.record(
    z.string(),
    z.object({
      labels: z.record(z.string(), z.object({ value: z.string() })).nullish(),
    }),
  ),
});

function wikidataClaimValues(entity: WikidataEntity, property: string): unknown[] {
  const claims = entity.claims?.[property] ?? [];
  return claims
    .map((claim) => claim.mainsnak?.datavalue?.value)
    .filter((value) => value !== undefined);
}

function wikidataItemId(value: unknown): string | null {
  if (typeof value !== "object" || value === null) return null;
  const id = (value as Record<string, unknown>).id;
  return typeof id === "string" ? id : null;
}

async function fetchWikidataLicenseLabels(ids: string[]): Promise<Record<string, string>> {
  if (ids.length === 0) return {};
  const params = new URLSearchParams({
    action: "wbgetentities",
    ids: ids.join("|"),
    props: "labels",
    languages: "en",
    format: "json",
  });
  const payload = await requestJson(`https://www.wikidata.org/w/api.php?${params.toString()}`);
  if (payload === null) return {};
  const parsed = wikidataLabelsSchema.safeParse(payload);
  if (!parsed.success) return {};

  const labels: Record<string, string> = {};
  for (const [id, entity] of Object.entries(parsed.data.entities)) {
    const label = entity.labels?.["en"]?.value;
    if (label) labels[id] = label;
  }
  return labels;
}

export async function fetchWikidataSoftware(
  query: string,
): Promise<SourceResult<ImportedSoftware[]> | null> {
  const searchTerm = query.trim();
  if (!searchTerm) return null;

  const searchParams = new URLSearchParams({
    action: "wbsearchentities",
    search: searchTerm,
    language: "en",
    type: "item",
    limit: String(WIKIDATA_ENTITY_LIMIT),
    format: "json",
  });
  const searchPayload = await requestJson(
    `https://www.wikidata.org/w/api.php?${searchParams.toString()}`,
  );
  if (searchPayload === null) return null;

  const searchParsed = wikidataSearchSchema.safeParse(searchPayload);
  if (!searchParsed.success) return { ok: false, error: "Unexpected Wikidata search response" };

  const ids = (searchParsed.data.search ?? []).map((item) => item.id);
  if (ids.length === 0) return { ok: true, data: [] };

  const entityParams = new URLSearchParams({
    action: "wbgetentities",
    ids: ids.join("|"),
    props: "claims|labels|descriptions",
    languages: "en",
    format: "json",
  });
  const entityPayload = await requestJson(
    `https://www.wikidata.org/w/api.php?${entityParams.toString()}`,
  );
  if (entityPayload === null) return null;

  const entityParsed = wikidataEntitiesSchema.safeParse(entityPayload);
  if (!entityParsed.success) return { ok: false, error: "Unexpected Wikidata entities response" };

  const entities = ids
    .map((id) => entityParsed.data.entities[id])
    .filter((entity): entity is WikidataEntity => entity !== undefined);

  const licenseIds = entities.flatMap((entity) =>
    wikidataClaimValues(entity, "P275")
      .map(wikidataItemId)
      .filter((id): id is string => id !== null),
  );
  const licenseLabels = await fetchWikidataLicenseLabels([...new Set(licenseIds)]);

  const items: ImportedSoftware[] = [];
  for (const entity of entities) {
    const name = entity.labels?.["en"]?.value.trim();
    if (!name) continue;

    const website =
      wikidataClaimValues(entity, "P856").find(
        (value): value is string => typeof value === "string",
      ) ?? null;
    const licenseId =
      wikidataClaimValues(entity, "P275")
        .map(wikidataItemId)
        .find((id): id is string => id !== null) ?? null;

    const software = normalizeImported({
      name,
      summary: entity.descriptions?.["en"]?.value ?? null,
      website,
      license: licenseId ? licenseLabels[licenseId] ?? null : null,
      source: "wikidata",
      sourceUrl: `https://www.wikidata.org/wiki/${entity.id}`,
    });
    if (software) items.push(software);
  }
  return { ok: true, data: items };
}

const hackerNewsSearchSchema = z.object({
  hits: z
    .array(
      z.object({
        objectID: z.string(),
        title: z.string().nullish(),
        url: z.string().nullish(),
      }),
    )
    .nullish(),
});

export async function fetchHackerNewsLaunches(
  query: string,
): Promise<SourceResult<ImportedSoftware[]> | null> {
  const searchTerm = query.trim();
  if (!searchTerm) return null;

  const params = new URLSearchParams({ query: searchTerm, tags: "show_hn" });
  const payload = await requestJson(`https://hn.algolia.com/api/v1/search?${params.toString()}`);
  if (payload === null) return null;

  const parsed = hackerNewsSearchSchema.safeParse(payload);
  if (!parsed.success) return { ok: false, error: "Unexpected Hacker News response" };

  const items: ImportedSoftware[] = [];
  for (const hit of parsed.data.hits ?? []) {
    if (items.length >= HN_RESULT_LIMIT) break;

    const title = hit.title?.trim();
    const url = hit.url?.trim();
    if (!title || !url || !parseAbsoluteUrl(url, false)) continue;

    const name = title.replace(/^show hn:\s*/i, "").trim();
    if (!name) continue;

    const software = normalizeImported({
      name,
      website: url,
      source: "hackernews",
      sourceUrl: `https://news.ycombinator.com/item?id=${hit.objectID}`,
    });
    if (software) items.push(software);
  }
  return { ok: true, data: items };
}
