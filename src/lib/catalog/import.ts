import type { ImportedSoftware } from "./types";

const CATEGORY_KEYWORDS: Array<[string, RegExp]> = [
  ["ai", /\b(ai|ml|llm|gpt|model|inference|embedding)\b/i],
  ["design", /\b(design|figma|icon|font|color|ui kit)\b/i],
  ["finance", /\b(bank|finance|invoice|accounting|payroll|tax)\b/i],
  ["communication", /\b(chat|email|messag|slack|meeting|video call)\b/i],
  ["cloud", /\b(cloud|kubernetes|docker|hosting|serverless|database)\b/i],
  ["security", /\b(security|auth|password|encrypt|vpn)\b/i],
  ["media", /\b(video|audio|music|podcast|photo|stream)\b/i],
  ["productivity", /\b(notes|todo|task|calendar|docs|workspace)\b/i],
  ["marketing", /\b(marketing|seo|analytics|crm|email campaign)\b/i],
  ["development", /\b(sdk|api|cli|framework|library|compiler|runtime|dev)\b/i],
];

const SOURCE_FALLBACK: Record<ImportedSoftware["source"], string> = {
  npm: "development",
  pypi: "development",
  crates: "development",
  github: "development",
  wikidata: "other",
  hackernews: "other",
};

/** A labelled heuristic, not a claim. Unknown text falls back by source. */
export function guessCategory(input: ImportedSoftware): string {
  const text = `${input.name} ${input.summary ?? ""}`;
  for (const [slug, pattern] of CATEGORY_KEYWORDS) {
    if (pattern.test(text)) return slug;
  }
  return SOURCE_FALLBACK[input.source];
}

/** Prefer the first non-empty value. Never overwrite with null. */
function mergeSoftware(
  base: ImportedSoftware,
  incoming: ImportedSoftware,
): ImportedSoftware {
  return {
    ...base,
    name: incoming.name || base.name,
    website: incoming.website ?? base.website,
    summary: incoming.summary ?? base.summary,
    license: incoming.license ?? base.license,
    repoUrl: incoming.repoUrl ?? base.repoUrl,
    stars: incoming.stars ?? base.stars,
    source: incoming.source,
    sourceUrl: incoming.sourceUrl,
    fetchedAt: incoming.fetchedAt,
  };
}

/** One row per slug. Later duplicates merge into the first. */
export function dedupeBySlug(items: ImportedSoftware[]): ImportedSoftware[] {
  const bySlug = new Map<string, ImportedSoftware>();
  for (const item of items) {
    const existing = bySlug.get(item.slug);
    bySlug.set(item.slug, existing ? mergeSoftware(existing, item) : item);
  }
  return [...bySlug.values()];
}

export type ExistingSoftware = {
  name: string;
  website: string | null;
  summary: string | null;
  license: string | null;
  repo_url: string | null;
};

const DIFF_FIELDS: Array<{
  key: keyof ExistingSoftware;
  next: (item: ImportedSoftware) => string | null;
  label: string;
}> = [
  { key: "name", next: (i) => i.name, label: "Name" },
  { key: "website", next: (i) => i.website, label: "Official link" },
  { key: "summary", next: (i) => i.summary, label: "Summary" },
  { key: "license", next: (i) => i.license, label: "License" },
  { key: "repo_url", next: (i) => i.repoUrl, label: "Repository" },
];

/**
 * What really changed. Stars are refreshed silently, they are not news.
 * A brand new row is a launch.
 */
export function diffSoftware(
  existing: ExistingSoftware | null,
  next: ImportedSoftware,
): string[] {
  if (!existing) return ["launch"];
  const changed: string[] = [];
  for (const field of DIFF_FIELDS) {
    const before = existing[field.key];
    const after = field.next(next);
    if (before && after && before !== after) changed.push(field.label);
  }
  return changed;
}

/** Rows that carry no identity are not worth storing. */
export function isStorable(item: ImportedSoftware): boolean {
  return item.name.trim().length > 0 && item.slug.length > 0 && /^https?:\/\//.test(item.sourceUrl);
}
