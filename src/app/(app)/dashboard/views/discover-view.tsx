"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  Compass,
  Github,
  Plus,
  RefreshCw,
  Scale,
  Search,
  Star,
  X,
} from "lucide-react";

import type { T } from "../dashboard-constants";
import type { CatalogCategory, CatalogItem } from "@/lib/catalog/models";
import { type CompareRow } from "@/lib/catalog/pricing";
import { fetchWithTimeout } from "@/lib/fetch-client";

export type CatalogAddPrefill = {
  name: string;
  amount: string;
  cycle: string;
  provider: string;
  category: string;
  notes: string;
  currency: string;
};

type Toast = (message: string, tone: "success" | "error" | "info" | "warning") => void;

type ComparedItem = CatalogItem & {
  yourAmount: number | null;
  yourCurrency: string | null;
};

const ADD_CATEGORY: Record<string, string> = {
  development: "Development",
  design: "Design",
  productivity: "Productivity",
  ai: "Productivity",
  finance: "Finance",
  communication: "Communication",
  cloud: "Cloud",
  marketing: "Other",
  security: "Other",
  media: "Streaming",
  other: "Other",
};

function getHostname(url: string | null): string | null {
  if (!url) return null;
  try {
    return new URL(url.startsWith("http") ? url : `https://${url}`).hostname;
  } catch {
    return null;
  }
}

function BrandIcon({
  name,
  logoUrl,
  website,
  t,
  size = 32,
}: {
  name: string;
  logoUrl: string | null;
  website: string | null;
  t: T;
  size?: number;
}) {
  const [failed, setFailed] = useState(false);
  const host = getHostname(website);
  const src = !failed
    ? (logoUrl || (host ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=64` : null))
    : null;

  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: 8,
        border: `1px solid ${t.border}`,
        background: t.surface2,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
        flexShrink: 0,
      }}
    >
      {src ? (
        <img
          src={src}
          alt=""
          width={size - 10}
          height={size - 10}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          style={{ width: size - 10, height: size - 10, objectFit: "contain", borderRadius: 4 }}
        />
      ) : (
        <span style={{ fontSize: 13, fontWeight: 600, color: t.greenInk, fontFamily: "var(--font-display)" }}>
          {(name[0] ?? "?").toUpperCase()}
        </span>
      )}
    </div>
  );
}

function money(amount: number, currency: string | null): string {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency ?? "USD"} ${amount.toFixed(2)}`;
  }
}

function formatValue(row: CompareRow, item: CatalogItem): string {
  const value = row.values[item.id];
  if (value === null || value === undefined) return "No data";
  if (row.criterion === "price") return money(value, item.currency);
  if (row.criterion === "rating") return `${value.toFixed(1)} / 5`;
  if (row.criterion === "popularity") return value.toLocaleString("en-US");
  return String(value);
}

const overlay: React.CSSProperties = {
  position: "fixed",
  inset: 0,
  zIndex: 500,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: 16,
};

const smallLabel: React.CSSProperties = {
  fontSize: 11,
  lineHeight: 1.4,
};

export function DiscoverView({
  t,
  canRate,
  onAdd,
  toast,
}: {
  t: T;
  canRate: boolean;
  onAdd: (prefill: CatalogAddPrefill) => void;
  toast: Toast;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [sort, setSort] = useState<"name" | "stars" | "rating">("name");
  const [sortOpen, setSortOpen] = useState(false);
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [total, setTotal] = useState(0);
  const [categories, setCategories] = useState<CatalogCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [selected, setSelected] = useState<string[]>([]);
  const [compare, setCompare] = useState<{ items: ComparedItem[]; rows: CompareRow[] } | null>(null);
  const [comparing, setComparing] = useState(false);
  const [detail, setDetail] = useState<CatalogItem | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetchWithTimeout("/api/catalog/categories", { timeoutMs: 15_000 });
        const data = await res.json();
        if (!cancelled && res.ok) setCategories(data.items ?? []);
      } catch {
        // Categories are optional. The catalog still works without chips.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({ sort, limit: "24" });
        if (query.trim()) params.set("q", query.trim());
        if (category) params.set("category", category);
        const res = await fetchWithTimeout(`/api/catalog/software?${params}`, { timeoutMs: 15_000 });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not load the catalog");
        if (!cancelled) {
          setItems(data.items ?? []);
          setTotal(data.total ?? 0);
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Could not load the catalog");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, query ? 300 : 0);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, category, sort, reloadKey]);

  const toggleSelected = useCallback(
    (id: string) => {
      setSelected((current) => {
        if (current.includes(id)) return current.filter((value) => value !== id);
        if (current.length >= 3) {
          toast("Compare up to 3 tools at a time", "info");
          return current;
        }
        return [...current, id];
      });
    },
    [toast],
  );

  const runCompare = async () => {
    if (selected.length < 2) return;
    setComparing(true);
    try {
      const res = await fetchWithTimeout("/api/catalog/compare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: selected }),
        timeoutMs: 15_000,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not compare");
      setCompare({ items: data.items ?? [], rows: data.rows ?? [] });
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not compare", "error");
    } finally {
      setComparing(false);
    }
  };

  const addTool = (item: CatalogItem) => {
    onAdd({
      name: item.name,
      amount: item.monthly !== null ? String(item.monthly) : "",
      cycle: "monthly",
      provider: item.name,
      category: ADD_CATEGORY[item.catalog_categories?.slug ?? "other"] ?? "Other",
      notes: item.website ?? item.source_url,
      currency: item.currency ?? "USD",
    });
  };

  const rate = async (score: number) => {
    if (!detail || !canRate) return;
    try {
      const res = await fetchWithTimeout("/api/catalog/ratings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ softwareId: detail.id, score }),
        timeoutMs: 15_000,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save rating");
      toast("Rating saved", "success");
      setReloadKey((key) => key + 1);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not save rating", "error");
    }
  };

  const chip = (active: boolean): React.CSSProperties => ({
    padding: "6px 11px",
    borderRadius: 999,
    fontSize: 12,
    fontFamily: "var(--font-display)",
    cursor: "pointer",
    background: active ? t.text : "transparent",
    color: active ? t.bg : t.text2,
    border: `1px solid ${active ? t.text : t.border}`,
    whiteSpace: "nowrap",
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18, minWidth: 0 }}>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 500, color: t.text, fontFamily: "var(--font-display)", letterSpacing: 0 }}>
            Discover Subscriptions
          </h2>
          <p style={{ ...smallLabel, color: t.text3, marginTop: 4 }}>
            Search real tools, compare what you get, and add the ones you use.
          </p>
        </div>
        <button
          onClick={() => setReloadKey((key) => key + 1)}
          aria-label="Refresh catalog"
          style={{
            display: "flex", alignItems: "center", gap: 6,
            background: "transparent", border: `1px solid ${t.border}`, borderRadius: 8,
            padding: "7px 10px", color: t.text2, cursor: "pointer", fontSize: 12,
          }}
        >
          <RefreshCw size={13} /> Refresh
        </button>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ position: "relative" }}>
          <Search size={15} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: t.text3 }} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tools by name"
            aria-label="Search software"
            style={{
              width: "100%", padding: "10px 12px 10px 36px", borderRadius: 8,
              border: `1px solid ${t.border}`, background: t.surface, color: t.text,
              fontSize: 13.5, fontFamily: "var(--font-display)",
            }}
          />
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <button onClick={() => setCategory("")} style={chip(category === "")}>All</button>
          {categories.map((item) => (
            <button key={item.id} onClick={() => setCategory(item.slug)} style={chip(category === item.slug)}>
              {item.name}
            </button>
          ))}
          <div style={{ position: "relative", marginLeft: "auto" }}>
            <button
              type="button"
              onClick={() => setSortOpen((o) => !o)}
              aria-haspopup="listbox"
              aria-expanded={sortOpen}
              aria-label="Sort software"
              style={{
                display: "inline-flex", alignItems: "center", gap: 6,
                padding: "6px 12px", fontSize: 12, fontWeight: 500,
                borderRadius: 999, border: `1px solid ${sortOpen ? t.border2 : t.border}`,
                background: t.surface, color: t.text, cursor: "pointer",
                fontFamily: "var(--font-display)",
                transition: "border-color 0.15s ease, background-color 0.15s ease",
              }}
            >
              <span>{sort === "name" ? "Name" : sort === "stars" ? "Most stars" : "Best rated"}</span>
              <ChevronDown
                size={13}
                style={{
                  color: t.text3,
                  transform: sortOpen ? "rotate(180deg)" : "none",
                  transition: "transform 0.15s ease",
                }}
              />
            </button>
            {sortOpen && (
              <>
                <div
                  onClick={() => setSortOpen(false)}
                  style={{ position: "fixed", inset: 0, zIndex: 40 }}
                />
                <div
                  role="listbox"
                  aria-label="Sort options"
                  style={{
                    position: "absolute", right: 0, top: "calc(100% + 6px)", zIndex: 50,
                    minWidth: 148, padding: 4, borderRadius: 10,
                    background: t.bg, border: `1px solid ${t.border2}`,
                    boxShadow: `0 10px 28px ${t.shadow}`,
                    display: "flex", flexDirection: "column", gap: 2,
                  }}
                >
                  {(
                    [
                      { id: "name", label: "Name" },
                      { id: "stars", label: "Most stars" },
                      { id: "rating", label: "Best rated" },
                    ] as const
                  ).map((opt) => {
                    const active = sort === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="option"
                        aria-selected={active}
                        onClick={() => {
                          setSort(opt.id);
                          setSortOpen(false);
                        }}
                        style={{
                          display: "flex", alignItems: "center", justifyContent: "space-between",
                          gap: 8, width: "100%", padding: "7px 10px", borderRadius: 7,
                          border: "none", cursor: "pointer", textAlign: "left",
                          fontSize: 12.5, fontFamily: "var(--font-display)",
                          fontWeight: active ? 500 : 400,
                          background: active ? t.greenDim : "transparent",
                          color: active ? t.greenInk : t.text2,
                          transition: "background-color 0.12s ease, color 0.12s ease",
                        }}
                        onMouseEnter={(e) => {
                          if (!active) (e.currentTarget as HTMLElement).style.background = t.surface2;
                        }}
                        onMouseLeave={(e) => {
                          if (!active) (e.currentTarget as HTMLElement).style.background = "transparent";
                        }}
                      >
                        <span>{opt.label}</span>
                        {active && <Check size={13} />}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div role="alert" style={{ border: `1px solid ${t.red}44`, background: t.redDim, color: t.red, borderRadius: 8, padding: 12, fontSize: 12.5 }}>
          {error}
        </div>
      )}

      {loading ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(230px,1fr))", gap: 12 }}>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} style={{ height: 168, borderRadius: 12, border: `1px solid ${t.border}`, background: t.surface, opacity: 0.6 }} />
          ))}
        </div>
      ) : error ? null : items.length === 0 ? (
        <div style={{ border: `1px dashed ${t.border}`, borderRadius: 12, padding: "40px 20px", textAlign: "center" }}>
          <Compass size={22} style={{ color: t.text3, margin: "0 auto 10px" }} aria-hidden="true" />
          <p style={{ fontSize: 14, fontWeight: 500, color: t.text }}>
            {query.trim() ? `No match for "${query.trim()}" yet` : "No tools here yet"}
          </p>
          <p style={{ ...smallLabel, color: t.text3, marginTop: 4, maxWidth: 360, marginInline: "auto", lineHeight: 1.6 }}>
            {query.trim()
              ? "You can add any platform directly to your subscriptions right now."
              : "The catalog fills itself from open sources on a schedule. Try another search or clear the filters."}
          </p>
          {query.trim() && (
            <button
              onClick={() =>
                onAdd({
                  name: query.trim(),
                  amount: "",
                  cycle: "monthly",
                  provider: query.trim(),
                  category: "Other",
                  notes: "",
                  currency: "USD",
                })
              }
              style={{
                display: "inline-flex", alignItems: "center", gap: 6,
                marginTop: 14, background: t.green, color: "#0a0a0a",
                border: "none", borderRadius: 8, padding: "8px 14px",
                fontSize: 12.5, fontWeight: 500, cursor: "pointer",
                fontFamily: "var(--font-display)",
              }}
            >
              <Plus size={14} /> Add {query.trim()}
            </button>
          )}
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(230px,1fr))", gap: 12 }}>
          {items.map((item) => {
            const picked = selected.includes(item.id);
            return (
              <article
                key={item.id}
                style={{
                  display: "flex", flexDirection: "column", gap: 10,
                  background: t.surface, border: `1px solid ${picked ? t.greenBorder : t.border}`,
                  borderRadius: 12, padding: 14, minWidth: 0,
                }}
              >
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                    <BrandIcon name={item.name} logoUrl={item.logo_url} website={item.website} t={t} />
                    <div style={{ minWidth: 0 }}>
                      <h3 style={{ fontSize: 14, fontWeight: 500, color: t.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {item.name}
                      </h3>
                      <p style={{ ...smallLabel, color: t.text3, marginTop: 2 }}>
                        {item.catalog_categories?.name ?? "Uncategorized"}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => toggleSelected(item.id)}
                    aria-pressed={picked}
                    aria-label={picked ? `Remove ${item.name} from comparison` : `Add ${item.name} to comparison`}
                    style={{
                      width: 28, height: 28, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center",
                      borderRadius: 6, cursor: "pointer",
                      border: `1px solid ${picked ? t.greenBorder : t.border}`,
                      background: picked ? t.greenDim : "transparent",
                      color: picked ? t.greenInk : t.text3,
                    }}
                  >
                    {picked ? <Check size={14} /> : <Scale size={14} />}
                  </button>
                </div>

                <p style={{
                  fontSize: 12, lineHeight: 1.55, color: t.text2, minHeight: 36,
                  display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden",
                }}>
                  {item.summary ?? "No summary from the source yet."}
                </p>

                <div style={{ display: "flex", flexWrap: "wrap", gap: 10, ...smallLabel, color: t.text3 }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                    <Star size={12} aria-hidden="true" />
                    {item.rating_count > 0 && item.rating_avg !== null
                      ? `${item.rating_avg.toFixed(1)} (${item.rating_count})`
                      : "No ratings"}
                  </span>
                  {item.stars !== null && (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                      <Github size={12} aria-hidden="true" /> {item.stars.toLocaleString("en-US")}
                    </span>
                  )}
                  <span style={{ color: item.monthly !== null ? t.greenInk : t.text3 }}>
                    {item.monthly !== null ? `From ${money(item.monthly, item.currency)}/mo` : "No verified price"}
                  </span>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: "auto", paddingTop: 2 }}>
                  <button
                    onClick={() => addTool(item)}
                    style={{
                      display: "inline-flex", alignItems: "center", gap: 5,
                      background: t.green, color: "#0a0a0a", border: "none", borderRadius: 6,
                      padding: "6px 10px", fontSize: 12, fontWeight: 500, cursor: "pointer",
                      fontFamily: "var(--font-display)",
                    }}
                  >
                    <Plus size={13} /> Add
                  </button>
                  <button
                    onClick={() => setDetail(item)}
                    style={{
                      background: "transparent", border: `1px solid ${t.border}`, color: t.text2,
                      borderRadius: 6, padding: "6px 10px", fontSize: 12, cursor: "pointer",
                    }}
                  >
                    Details
                  </button>
                  {item.website && (
                    <a
                      href={item.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Official site of ${item.name}`}
                      style={{ marginLeft: "auto", display: "inline-flex", alignItems: "center", gap: 3, fontSize: 12, color: t.text3 }}
                    >
                      Site <ArrowUpRight size={12} />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {!loading && items.length > 0 && (
        <p style={{ ...smallLabel, color: t.text3 }}>
          Showing {items.length} of {total} tools.
        </p>
      )}

      {selected.length > 0 && (
        <div
          style={{
            position: "sticky", bottom: 76, zIndex: 20,
            display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap",
            background: t.bg, border: `1px solid ${t.border2}`, borderRadius: 10,
            padding: "8px 10px", boxShadow: `0 4px 16px ${t.shadow}`,
          }}
        >
          <span style={{ fontSize: 12, color: t.text2 }}>{selected.length} selected</span>
          <button
            onClick={runCompare}
            disabled={selected.length < 2 || comparing}
            style={{
              background: t.green, color: "#0a0a0a", border: "none", borderRadius: 6,
              padding: "6px 12px", fontSize: 12, fontWeight: 500,
              cursor: selected.length < 2 ? "not-allowed" : "pointer",
              opacity: selected.length < 2 || comparing ? 0.6 : 1,
            }}
          >
            {comparing ? "Comparing…" : "Compare"}
          </button>
          <button
            onClick={() => setSelected([])}
            style={{ background: "transparent", border: "none", color: t.text3, fontSize: 12, cursor: "pointer" }}
          >
            Clear
          </button>
        </div>
      )}

      {compare && (
        <div role="dialog" aria-modal="true" aria-label="Compare software" style={overlay}>
          <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.6)" }} onClick={() => setCompare(null)} />
          <div style={{
            position: "relative", width: "100%", maxWidth: 720, maxHeight: "88vh", overflowY: "auto",
            background: t.bg, border: `1px solid ${t.border}`, borderRadius: 14, padding: 18,
          }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
              <h3 style={{ fontSize: 16, fontWeight: 500, color: t.text }}>Compare</h3>
              <button onClick={() => setCompare(null)} aria-label="Close comparison" style={{ background: "none", border: "none", color: t.text3, cursor: "pointer", padding: 4 }}>
                <X size={16} />
              </button>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", minWidth: 480, borderCollapse: "collapse", fontSize: 12.5 }}>
                <thead>
                  <tr>
                    <th scope="col" style={{ textAlign: "left", padding: "8px 10px", color: t.text3, fontWeight: 400, width: 110 }}>Criterion</th>
                    {compare.items.map((item) => (
                      <th key={item.id} scope="col" style={{ textAlign: "left", padding: "8px 10px", color: t.text, fontWeight: 500 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <BrandIcon name={item.name} logoUrl={item.logo_url} website={item.website} t={t} size={24} />
                          <span>{item.name}</span>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {compare.rows.map((row) => (
                    <tr key={row.criterion} style={{ borderTop: `1px solid ${t.border}` }}>
                      <th scope="row" style={{ textAlign: "left", padding: "10px", color: t.text2, fontWeight: 400 }}>
                        {row.label}
                      </th>
                      {compare.items.map((item) => {
                        const wins = row.winnerId === item.id;
                        return (
                          <td key={item.id} style={{ padding: "10px", color: wins ? t.greenInk : t.text2, fontWeight: wins ? 500 : 400 }}>
                            {formatValue(row, item)}
                            {wins && (
                              <span style={{
                                marginLeft: 6, fontSize: 10, padding: "1px 5px", borderRadius: 4,
                                background: t.greenDim, color: t.greenInk, border: `1px solid ${t.greenBorder}`,
                              }}>
                                Leads
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                  <tr style={{ borderTop: `1px solid ${t.border}` }}>
                    <th scope="row" style={{ textAlign: "left", padding: "10px", color: t.text2, fontWeight: 400 }}>You pay now</th>
                    {compare.items.map((item) => (
                      <td key={item.id} style={{ padding: "10px", color: t.text2 }}>
                        {item.yourAmount !== null ? `${money(item.yourAmount, item.yourCurrency)} tracked` : "Not tracked"}
                      </td>
                    ))}
                  </tr>
                  <tr style={{ borderTop: `1px solid ${t.border}` }}>
                    <th scope="row" style={{ textAlign: "left", padding: "10px", color: t.text2, fontWeight: 400 }}>Links</th>
                    {compare.items.map((item) => (
                      <td key={item.id} style={{ padding: "10px" }}>
                        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                          {item.website && (
                            <a href={item.website} target="_blank" rel="noopener noreferrer" style={{ color: t.greenInk, fontSize: 12 }}>
                              Official
                            </a>
                          )}
                          <button
                            onClick={() => { addTool(item); setCompare(null); }}
                            style={{ background: "none", border: "none", color: t.text2, fontSize: 12, cursor: "pointer", padding: 0 }}
                          >
                            Add
                          </button>
                        </div>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>

            <p style={{ ...smallLabel, color: t.text3, marginTop: 12, lineHeight: 1.6 }}>
              A row only has a winner when at least two tools have real data and there is no tie.
              Prices appear only when a plan has a verified source. Ratings need at least 2 votes to lead.
            </p>
          </div>
        </div>
      )}

      {detail && (
        <div role="dialog" aria-modal="true" aria-label={`${detail.name} details`} style={overlay}>
          <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.6)" }} onClick={() => setDetail(null)} />
          <div style={{
            position: "relative", width: "100%", maxWidth: 460, maxHeight: "88vh", overflowY: "auto",
            background: t.bg, border: `1px solid ${t.border}`, borderRadius: 14, padding: 18,
          }}>
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10, marginBottom: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                <BrandIcon name={detail.name} logoUrl={detail.logo_url} website={detail.website} t={t} size={36} />
                <div style={{ minWidth: 0 }}>
                  <h3 style={{ fontSize: 17, fontWeight: 500, color: t.text }}>{detail.name}</h3>
                  <p style={{ ...smallLabel, color: t.text3, marginTop: 2 }}>
                    {detail.catalog_categories?.name ?? "Uncategorized"} · imported from {detail.source}
                  </p>
                </div>
              </div>
              <button onClick={() => setDetail(null)} aria-label="Close details" style={{ background: "none", border: "none", color: t.text3, cursor: "pointer", padding: 4 }}>
                <X size={16} />
              </button>
            </div>

            <p style={{ fontSize: 12.5, lineHeight: 1.65, color: t.text2 }}>
              {detail.summary ?? "No summary from the source yet."}
            </p>

            <dl style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "6px 12px", margin: "14px 0", fontSize: 12, color: t.text2 }}>
              <dt style={{ color: t.text3 }}>Rating</dt>
              <dd>{detail.rating_count > 0 && detail.rating_avg !== null ? `${detail.rating_avg.toFixed(1)} / 5 from ${detail.rating_count} votes` : "No ratings yet"}</dd>
              <dt style={{ color: t.text3 }}>Stars</dt>
              <dd>{detail.stars !== null ? detail.stars.toLocaleString("en-US") : "Unknown"}</dd>
              <dt style={{ color: t.text3 }}>License</dt>
              <dd>{detail.license ?? "Unknown"}</dd>
              <dt style={{ color: t.text3 }}>Checked</dt>
              <dd>{new Date(detail.fetched_at).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}</dd>
            </dl>

            <div style={{ borderTop: `1px solid ${t.border}`, paddingTop: 12, marginBottom: 12 }}>
              <p style={{ fontSize: 12, fontWeight: 500, color: t.text, marginBottom: 8 }}>Plans</p>
              {detail.catalog_plans.length === 0 ? (
                <p style={{ ...smallLabel, color: t.text3, lineHeight: 1.6 }}>
                  No verified price yet. Check the official site before subscribing.
                </p>
              ) : (
                <ul style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {detail.catalog_plans.map((plan) => (
                    <li key={plan.id} style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 12, color: t.text2 }}>
                      <span>{plan.name} · {plan.billing_period}</span>
                      <span style={{ color: t.text, fontWeight: 500 }}>{money(plan.price, plan.currency)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", marginBottom: 14 }}>
              <span style={{ fontSize: 12, color: t.text3, marginRight: 2 }}>Rate</span>
              {[1, 2, 3, 4, 5].map((score) => (
                <button
                  key={score}
                  onClick={() => rate(score)}
                  disabled={!canRate}
                  aria-label={`Rate ${detail.name} ${score} out of 5`}
                  title={canRate ? undefined : "Sign in to rate"}
                  style={{ background: "none", border: "none", padding: 2, cursor: canRate ? "pointer" : "not-allowed", color: canRate ? t.amber : t.text3, opacity: canRate ? 1 : 0.5 }}
                >
                  <Star size={16} />
                </button>
              ))}
            </div>

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button
                onClick={() => { addTool(detail); setDetail(null); }}
                style={{ background: t.green, color: "#0a0a0a", border: "none", borderRadius: 6, padding: "8px 12px", fontSize: 12, fontWeight: 500, cursor: "pointer" }}
              >
                Add to subscriptions
              </button>
              {detail.website && (
                <a
                  href={detail.website} target="_blank" rel="noopener noreferrer"
                  style={{ display: "inline-flex", alignItems: "center", gap: 4, border: `1px solid ${t.border}`, borderRadius: 6, padding: "8px 12px", fontSize: 12, color: t.text2 }}
                >
                  Official site <ArrowUpRight size={12} />
                </a>
              )}
              <a
                href={detail.source_url} target="_blank" rel="noopener noreferrer"
                style={{ display: "inline-flex", alignItems: "center", gap: 4, border: `1px solid ${t.border}`, borderRadius: 6, padding: "8px 12px", fontSize: 12, color: t.text3 }}
              >
                Source
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
