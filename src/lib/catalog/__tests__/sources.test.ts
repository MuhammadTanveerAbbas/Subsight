import { afterEach, describe, expect, it, vi } from "vitest";
import {
  fetchCratesPackage,
  fetchGitHubRepo,
  fetchHackerNewsLaunches,
  fetchNpmPackage,
  fetchPyPIPackage,
  fetchWikidataSoftware,
  normalizeImported,
  slugFromUrl,
} from "../sources";
import type { CatalogSource } from "../types";

const USER_AGENT = "Subsight-Catalog/1.0 (https://subsight-tracker.vercel.app)";

function response(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as unknown as Response;
}

function invalidJsonResponse(): Response {
  return {
    ok: true,
    status: 200,
    json: async () => {
      throw new SyntaxError("Unexpected token < in JSON");
    },
  } as unknown as Response;
}

function stubFetch() {
  const fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("fetchNpmPackage", () => {
  it("returns normalized software for a package", async () => {
    const fetchMock = stubFetch();
    fetchMock.mockResolvedValueOnce(
      response({
        name: "left-pad",
        description: "  String left pad  ",
        license: "MIT",
        homepage: "https://example.com/left-pad",
        repository: { type: "git", url: "git+https://github.com/example/left-pad.git" },
      }),
    );

    const result = await fetchNpmPackage("left-pad");

    expect(result).toEqual({
      ok: true,
      data: expect.objectContaining({
        slug: "left-pad",
        name: "left-pad",
        website: "https://example.com/left-pad",
        summary: "String left pad",
        license: "MIT",
        repoUrl: "https://github.com/example/left-pad",
        source: "npm",
        sourceUrl: "https://www.npmjs.com/package/left-pad",
      }),
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "https://registry.npmjs.org/left-pad",
      expect.objectContaining({
        headers: expect.objectContaining({ "User-Agent": USER_AGENT }),
        signal: expect.anything(),
      }),
    );
  });

  it("returns null on a 404", async () => {
    const fetchMock = stubFetch();
    fetchMock.mockResolvedValueOnce(response({}, 404));

    await expect(fetchNpmPackage("missing")).resolves.toBeNull();
  });

  it("returns null when the network rejects", async () => {
    const fetchMock = stubFetch();
    fetchMock.mockRejectedValueOnce(new TypeError("fetch failed"));

    await expect(fetchNpmPackage("left-pad")).resolves.toBeNull();
  });

  it("returns null on a timeout-like abort", async () => {
    const fetchMock = stubFetch();
    fetchMock.mockRejectedValueOnce(new DOMException("The operation was aborted.", "AbortError"));

    await expect(fetchNpmPackage("left-pad")).resolves.toBeNull();
  });

  it("returns null on malformed JSON", async () => {
    const fetchMock = stubFetch();
    fetchMock.mockResolvedValueOnce(invalidJsonResponse());

    await expect(fetchNpmPackage("left-pad")).resolves.toBeNull();
  });

  it("returns an error result for an unexpected shape", async () => {
    const fetchMock = stubFetch();
    fetchMock.mockResolvedValueOnce(response({ name: 42 }));

    const result = await fetchNpmPackage("left-pad");

    expect(result?.ok).toBe(false);
  });

  it("returns null for an empty name without calling fetch", async () => {
    const fetchMock = stubFetch();

    await expect(fetchNpmPackage("   ")).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("fetchPyPIPackage", () => {
  it("returns normalized software with project URLs", async () => {
    const fetchMock = stubFetch();
    fetchMock.mockResolvedValueOnce(
      response({
        info: {
          name: "requests",
          summary: "HTTP library",
          license: "Apache-2.0",
          home_page: "https://requests.readthedocs.io",
          project_urls: { Source: "https://github.com/psf/requests" },
        },
      }),
    );

    const result = await fetchPyPIPackage("requests");

    expect(result && result.ok && result.data).toEqual(
      expect.objectContaining({
        slug: "requests",
        name: "requests",
        website: "https://requests.readthedocs.io",
        repoUrl: "https://github.com/psf/requests",
        license: "Apache-2.0",
        source: "pypi",
        sourceUrl: "https://pypi.org/project/requests/",
      }),
    );
  });

  it("returns null on a 500", async () => {
    const fetchMock = stubFetch();
    fetchMock.mockResolvedValueOnce(response({}, 500));

    await expect(fetchPyPIPackage("requests")).resolves.toBeNull();
  });
});

describe("fetchCratesPackage", () => {
  it("returns normalized software for a crate", async () => {
    const fetchMock = stubFetch();
    fetchMock.mockResolvedValueOnce(
      response({
        crate: {
          name: "serde",
          description: "Serialization framework",
          homepage: "https://serde.rs",
          repository: "https://github.com/serde-rs/serde",
        },
      }),
    );

    const result = await fetchCratesPackage("serde");

    expect(result && result.ok && result.data).toEqual(
      expect.objectContaining({
        slug: "serde",
        name: "serde",
        website: "https://serde.rs",
        repoUrl: "https://github.com/serde-rs/serde",
        source: "crates",
        sourceUrl: "https://crates.io/crates/serde",
      }),
    );
  });

  it("returns null on malformed JSON", async () => {
    const fetchMock = stubFetch();
    fetchMock.mockResolvedValueOnce(invalidJsonResponse());

    await expect(fetchCratesPackage("serde")).resolves.toBeNull();
  });
});

describe("fetchGitHubRepo", () => {
  it("returns normalized software for a repository", async () => {
    const fetchMock = stubFetch();
    fetchMock.mockResolvedValueOnce(
      response({
        name: "Subsight-Tracker",
        html_url: "https://github.com/example/subsight",
        description: "Subscription tracker",
        homepage: "https://subsight.example",
        stargazers_count: 42,
        license: { spdx_id: "MIT" },
      }),
    );

    const result = await fetchGitHubRepo("example/subsight");

    expect(result && result.ok && result.data).toEqual(
      expect.objectContaining({
        slug: "subsight-tracker",
        name: "Subsight-Tracker",
        website: "https://subsight.example",
        repoUrl: "https://github.com/example/subsight",
        stars: 42,
        license: "MIT",
        source: "github",
        sourceUrl: "https://github.com/example/subsight",
      }),
    );
  });

  it("returns null on a 404", async () => {
    const fetchMock = stubFetch();
    fetchMock.mockResolvedValueOnce(response({ message: "Not Found" }, 404));

    await expect(fetchGitHubRepo("example/missing")).resolves.toBeNull();
  });

  it("returns null for an invalid full name without calling fetch", async () => {
    const fetchMock = stubFetch();

    await expect(fetchGitHubRepo("not-a-repo")).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("fetchWikidataSoftware", () => {
  it("maps P856 into the website and skips unlabeled items", async () => {
    const fetchMock = stubFetch();
    fetchMock
      .mockResolvedValueOnce(response({ search: [{ id: "Q1" }, { id: "Q2" }] }))
      .mockResolvedValueOnce(
        response({
          entities: {
            Q1: {
              id: "Q1",
              labels: { en: { value: "Example App" } },
              descriptions: { en: { value: "An example application" } },
              claims: {
                P856: [{ mainsnak: { datavalue: { value: "https://example.com" } } }],
              },
            },
            Q2: { id: "Q2", claims: {} },
          },
        }),
      );

    const result = await fetchWikidataSoftware("example app");

    expect(result && result.ok).toBe(true);
    if (!result || !result.ok) return;
    expect(result.data).toHaveLength(1);
    expect(result.data[0]).toEqual(
      expect.objectContaining({
        name: "Example App",
        website: "https://example.com",
        summary: "An example application",
        slug: "example-com",
        source: "wikidata",
        sourceUrl: "https://www.wikidata.org/wiki/Q1",
      }),
    );
  });

  it("resolves the P275 license label", async () => {
    const fetchMock = stubFetch();
    fetchMock
      .mockResolvedValueOnce(response({ search: [{ id: "Q3" }] }))
      .mockResolvedValueOnce(
        response({
          entities: {
            Q3: {
              id: "Q3",
              labels: { en: { value: "Tool" } },
              claims: {
                P856: [{ mainsnak: { datavalue: { value: "https://tool.example" } } }],
                P275: [{ mainsnak: { datavalue: { value: { id: "Q31376" } } } }],
              },
            },
          },
        }),
      )
      .mockResolvedValueOnce(
        response({
          entities: { Q31376: { labels: { en: { value: "MIT License" } } } },
        }),
      );

    const result = await fetchWikidataSoftware("tool");

    expect(result && result.ok).toBe(true);
    if (!result || !result.ok) return;
    expect(result.data[0]?.license).toBe("MIT License");
  });

  it("returns an empty array when nothing matches", async () => {
    const fetchMock = stubFetch();
    fetchMock.mockResolvedValueOnce(response({ search: [] }));

    const result = await fetchWikidataSoftware("nothing here");

    expect(result).toEqual({ ok: true, data: [] });
  });

  it("returns null when the network rejects", async () => {
    const fetchMock = stubFetch();
    fetchMock.mockRejectedValueOnce(new TypeError("fetch failed"));

    await expect(fetchWikidataSoftware("example")).resolves.toBeNull();
  });
});

describe("fetchHackerNewsLaunches", () => {
  it("strips the Show HN prefix and keeps only hits with a URL", async () => {
    const fetchMock = stubFetch();
    fetchMock.mockResolvedValueOnce(
      response({
        hits: [
          { objectID: "1", title: "Show HN: Acme Tool", url: "https://acme.example" },
          { objectID: "2", title: "Show HN: No URL" },
          { objectID: "3", title: "Other Launch", url: "https://other.example" },
        ],
      }),
    );

    const result = await fetchHackerNewsLaunches("launch");

    expect(result && result.ok).toBe(true);
    if (!result || !result.ok) return;
    expect(result.data).toHaveLength(2);
    expect(result.data[0]).toEqual(
      expect.objectContaining({
        name: "Acme Tool",
        slug: "acme-example",
        website: "https://acme.example",
        source: "hackernews",
        sourceUrl: "https://news.ycombinator.com/item?id=1",
      }),
    );
  });

  it("keeps at most 10 launches", async () => {
    const fetchMock = stubFetch();
    const hits = Array.from({ length: 12 }, (_, index) => ({
      objectID: String(index),
      title: `Show HN: Tool ${index}`,
      url: `https://tool${index}.example`,
    }));
    fetchMock.mockResolvedValueOnce(response({ hits }));

    const result = await fetchHackerNewsLaunches("tool");

    expect(result && result.ok).toBe(true);
    if (!result || !result.ok) return;
    expect(result.data).toHaveLength(10);
  });

  it("returns null on a 429", async () => {
    const fetchMock = stubFetch();
    fetchMock.mockResolvedValueOnce(response({}, 429));

    await expect(fetchHackerNewsLaunches("tool")).resolves.toBeNull();
  });
});

describe("slugFromUrl", () => {
  it("builds a slug from the hostname without www", () => {
    expect(slugFromUrl("https://www.Example.com/path")).toBe("example-com");
    expect(slugFromUrl("http://sub.example.co.uk")).toBe("sub-example-co-uk");
  });

  it("returns null for missing or invalid URLs", () => {
    expect(slugFromUrl(null)).toBeNull();
    expect(slugFromUrl("not a url")).toBeNull();
  });
});

describe("normalizeImported", () => {
  it("rejects an empty name", () => {
    expect(
      normalizeImported({ name: "   ", source: "npm", sourceUrl: "https://example.com" }),
    ).toBeNull();
  });

  it("rejects an invalid source URL", () => {
    expect(
      normalizeImported({ name: "Tool", source: "npm", sourceUrl: "ftp://example.com" }),
    ).toBeNull();
  });

  it("rejects an unknown source", () => {
    expect(
      normalizeImported({
        name: "Tool",
        source: "unknown" as CatalogSource,
        sourceUrl: "https://example.com",
      }),
    ).toBeNull();
  });

  it("keeps only https websites", () => {
    const insecure = normalizeImported({
      name: "Tool",
      source: "npm",
      sourceUrl: "https://example.com",
      website: "http://example.com",
    });
    expect(insecure?.website).toBeNull();

    const secure = normalizeImported({
      name: "Tool",
      source: "npm",
      sourceUrl: "https://example.com",
      website: "https://example.com",
    });
    expect(secure?.website).toBe("https://example.com");
  });

  it("clamps invalid stars", () => {
    const base = { name: "Tool", source: "npm" as const, sourceUrl: "https://example.com" };
    expect(normalizeImported({ ...base, stars: -5 })?.stars).toBeNull();
    expect(normalizeImported({ ...base, stars: Number.NaN })?.stars).toBeNull();
    expect(normalizeImported({ ...base, stars: 4.9 })?.stars).toBe(4);
  });

  it("trims and caps a long summary", () => {
    const result = normalizeImported({
      name: "Tool",
      source: "npm",
      sourceUrl: "https://example.com",
      summary: `  ${"word ".repeat(100)}  `,
    });
    expect(result?.summary?.length).toBeLessThanOrEqual(300);
    expect(result?.summary?.startsWith("word word")).toBe(true);
    expect(result?.summary?.endsWith(" ")).toBe(false);
  });

  it("derives the slug from the website, then the name", () => {
    expect(
      normalizeImported({
        name: "Tool",
        source: "npm",
        sourceUrl: "https://example.com",
        website: "https://www.acme.example",
      })?.slug,
    ).toBe("acme-example");
    expect(
      normalizeImported({ name: "My Tool", source: "npm", sourceUrl: "https://example.com" })
        ?.slug,
    ).toBe("my-tool");
  });

  it("keeps a valid fetchedAt and replaces an invalid one", () => {
    const kept = normalizeImported({
      name: "Tool",
      source: "npm",
      sourceUrl: "https://example.com",
      fetchedAt: "2026-01-02T03:04:05Z",
    });
    expect(kept?.fetchedAt).toBe("2026-01-02T03:04:05.000Z");

    const replaced = normalizeImported({
      name: "Tool",
      source: "npm",
      sourceUrl: "https://example.com",
      fetchedAt: "not a date",
    });
    expect(Number.isNaN(Date.parse(replaced?.fetchedAt ?? ""))).toBe(false);
  });
});
