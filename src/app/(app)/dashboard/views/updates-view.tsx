"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, History, RefreshCw } from "lucide-react";

import type { T } from "../dashboard-constants";
import { fetchWithTimeout } from "@/lib/fetch-client";

type UpdateRow = {
  id: string;
  kind: string;
  title: string;
  body: string | null;
  source_url: string | null;
  created_at: string;
  catalog_software: { id: string; slug: string; name: string } | null;
};

const KIND_LABEL: Record<string, string> = {
  launch: "New",
  price: "Price",
  spec: "Details",
  link: "Link",
  rating: "Rating",
};

function when(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Unknown date";
  return date.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

export function UpdatesView({ t }: { t: T }) {
  const [items, setItems] = useState<UpdateRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetchWithTimeout("/api/catalog/updates?limit=30", { timeoutMs: 15_000 });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not load updates");
        if (!cancelled) setItems(data.items ?? []);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Could not load updates");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 500, color: t.text, fontFamily: "var(--font-display)" }}>
            Catalog updates
          </h2>
          <p style={{ fontSize: 11, color: t.text3, marginTop: 4 }}>
            Real changes from the open sources the catalog imports.
          </p>
        </div>
        <button
          onClick={() => setReloadKey((key) => key + 1)}
          aria-label="Refresh updates"
          style={{
            display: "flex", alignItems: "center", gap: 6,
            background: "transparent", border: `1px solid ${t.border}`, borderRadius: 8,
            padding: "7px 10px", color: t.text2, cursor: "pointer", fontSize: 12,
          }}
        >
          <RefreshCw size={13} /> Refresh
        </button>
      </div>

      {error && (
        <div role="alert" style={{ border: `1px solid ${t.red}44`, background: t.redDim, color: t.red, borderRadius: 8, padding: 12, fontSize: 12.5 }}>
          {error}
        </div>
      )}

      {loading ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {[0, 1, 2].map((i) => (
            <div key={i} style={{ height: 64, borderRadius: 10, border: `1px solid ${t.border}`, background: t.surface, opacity: 0.6 }} />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div style={{ border: `1px dashed ${t.border}`, borderRadius: 12, padding: "40px 20px", textAlign: "center" }}>
          <History size={22} style={{ color: t.text3, margin: "0 auto 10px" }} aria-hidden="true" />
          <p style={{ fontSize: 14, fontWeight: 500, color: t.text }}>No updates yet</p>
          <p style={{ fontSize: 11, color: t.text3, marginTop: 4, maxWidth: 340, marginInline: "auto", lineHeight: 1.6 }}>
            The first catalog sync will record launches and detail changes here.
          </p>
        </div>
      ) : (
        <ol style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {items.map((item) => (
            <li
              key={item.id}
              style={{
                display: "flex", gap: 12, alignItems: "flex-start",
                background: t.surface, border: `1px solid ${t.border}`,
                borderRadius: 10, padding: 12,
              }}
            >
              <span
                style={{
                  flexShrink: 0, fontSize: 10.5, padding: "2px 7px", borderRadius: 4,
                  background: t.surface2, color: t.text2, fontFamily: "var(--font-mono)",
                }}
              >
                {KIND_LABEL[item.kind] ?? item.kind}
              </span>
              <div style={{ minWidth: 0, flex: 1 }}>
                <p style={{ fontSize: 13, fontWeight: 500, color: t.text, lineHeight: 1.4 }}>
                  {item.title}
                </p>
                {item.body && (
                  <p style={{ fontSize: 11.5, color: t.text2, marginTop: 2, lineHeight: 1.5 }}>
                    {item.body}
                  </p>
                )}
                <p style={{ fontSize: 10.5, color: t.text3, marginTop: 4 }}>
                  {item.catalog_software?.name ? `${item.catalog_software.name} · ` : ""}
                  {when(item.created_at)}
                </p>
              </div>
              {item.source_url && (
                <a
                  href={item.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Open source"
                  style={{ flexShrink: 0, color: t.text3, padding: 2 }}
                >
                  <ArrowUpRight size={14} />
                </a>
              )}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
