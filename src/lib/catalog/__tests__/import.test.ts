import { describe, expect, it } from "vitest";

import { dedupeBySlug, diffSoftware, guessCategory, isStorable } from "../import";
import type { ImportedSoftware } from "../types";

function item(overrides: Partial<ImportedSoftware> = {}): ImportedSoftware {
  return {
    slug: "example-com",
    name: "Example",
    website: "https://example.com",
    summary: "A tool",
    license: null,
    repoUrl: null,
    stars: null,
    source: "npm",
    sourceUrl: "https://www.npmjs.com/package/example",
    fetchedAt: "2026-12-18T00:00:00.000Z",
    ...overrides,
  };
}

describe("dedupeBySlug", () => {
  it("keeps one row per slug and merges missing fields", () => {
    const merged = dedupeBySlug([
      item({ slug: "nextjs-org", stars: 100, license: null }),
      item({ slug: "nextjs-org", source: "github", stars: null, license: "MIT" }),
    ]);
    expect(merged).toHaveLength(1);
    expect(merged[0]!.stars).toBe(100);
    expect(merged[0]!.license).toBe("MIT");
  });
});

describe("diffSoftware", () => {
  const existing = {
    name: "Example",
    website: "https://example.com",
    summary: "A tool",
    license: null,
    repo_url: null,
  };

  it("marks a new row as a launch", () => {
    expect(diffSoftware(null, item())).toEqual(["launch"]);
  });

  it("reports a changed official link", () => {
    expect(diffSoftware(existing, item({ website: "https://new.example.com" }))).toContain("Official link");
  });

  it("ignores star changes, they are not news", () => {
    expect(diffSoftware(existing, item({ stars: 9999 }))).toEqual([]);
  });

  it("does not report a field the existing row lacks", () => {
    expect(diffSoftware(existing, item({ license: "MIT" }))).toEqual([]);
  });
});

describe("guessCategory", () => {
  it("reads an obvious keyword", () => {
    expect(guessCategory(item({ name: "Design Kit", summary: "icons and fonts" }))).toBe("design");
  });
  it("falls back by source", () => {
    expect(guessCategory(item({ name: "Serde", summary: null, source: "crates" }))).toBe("development");
    expect(guessCategory(item({ name: "Some App", summary: null, source: "wikidata" }))).toBe("other");
  });
});

describe("isStorable", () => {
  it("rejects a row with no source URL", () => {
    expect(isStorable(item({ sourceUrl: "not a url" }))).toBe(false);
  });
  it("accepts a normal row", () => {
    expect(isStorable(item())).toBe(true);
  });
});
