"use client";

import { useState } from "react";
import { Tag, Plus, X, RefreshCw, Mail, CheckCircle2, XCircle, Wallet, ArrowUpRight } from "lucide-react";
import { useSubscriptions } from "@/contexts/subscription-context";
import type { T } from "@/app/(app)/dashboard/dashboard-constants";

export function SettingsView({
  t,
  toast,
  onNav,
}: {
  t: T;
  toast: (m: string, tp: "success" | "error" | "info" | "warning") => void;
  onNav?: (id: string, tab?: string) => void;
}) {
  const { customCategories, addCustomCategory, deleteCustomCategory } = useSubscriptions();
  const [catInput, setCatInput] = useState("");
  const [smtpTesting, setSmtpTesting] = useState(false);
  const [smtpStatus, setSmtpStatus] = useState<{ ok: boolean; message: string } | null>(null);

  const addCat = () => {
    const v = catInput.trim();
    if (!v) return;
    if (customCategories.some((c) => c.name.toLowerCase() === v.toLowerCase())) {
      toast("That category already exists", "info");
      return;
    }
    addCustomCategory({ name: v, color: "#22c55e", icon: "Tag" });
    setCatInput("");
    toast("Category added", "success");
  };

  const removeCat = (id: string, name: string) => {
    deleteCustomCategory(id);
    toast(`${name} removed`, "info");
  };

  const testSmtp = async () => {
    setSmtpTesting(true);
    setSmtpStatus(null);
    try {
      const res = await fetch("/api/smtp/test", { method: "POST" });
      const data = await res.json();
      setSmtpStatus({ ok: data.ok ?? res.ok, message: data.message || data.error || "Unknown result" });
    } catch {
      setSmtpStatus({ ok: false, message: "Request failed. Check your network connection." });
    } finally {
      setSmtpTesting(false);
    }
  };

  const sel: React.CSSProperties = {
    background: t.surface2, border: `1px solid ${t.border}`, borderRadius: 8,
    padding: "9px 13px", fontSize: 13, color: t.text,
    fontFamily: "var(--font-mono)", cursor: "pointer", outline: "none",
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18, maxWidth: 680, margin: "0 auto", width: "100%" }}>
      <div>
        <h2 style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 500, color: t.text, letterSpacing: 0, textAlign: "center" }}>
          Settings
        </h2>
        <p style={{ fontSize: 11.5, color: t.text3, fontFamily: "var(--font-mono)", marginTop: 3, lineHeight: 1.5, textAlign: "center" }}>
          Manage custom categories and email SMTP settings
        </p>
      </div>

      {/* Custom categories */}
      <div style={{ background: t.surface, border: `1px solid ${t.border}`, borderRadius: 12, padding: 22 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
          <Tag size={14} className="text-muted-foreground" aria-hidden="true" />
          <span style={{ fontSize: 14, fontWeight: 500, color: t.text, fontFamily: "var(--font-display)" }}>
            Custom Categories
          </span>
        </div>
        <p style={{ fontSize: 12, color: t.text3, fontFamily: "var(--font-mono)", marginBottom: 14, lineHeight: 1.5 }}>
          Create your own subscription categories alongside the defaults
        </p>
        <style>{`@media(max-width:480px){.cat-add-row{flex-direction:column!important}.cat-add-row button{width:100%!important;justify-content:center!important}}`}</style>
        <div className="cat-add-row" style={{ display: "flex", gap: 10, marginBottom: 14 }}>
          <input
            value={catInput}
            onChange={(e) => setCatInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addCat()}
            placeholder="Category name…"
            aria-label="New category name"
            style={{ ...sel, flex: 1, minWidth: 0, minHeight: 38 }}
          />
          <button
            onClick={addCat}
            aria-label="Add category"
            style={{
              background: t.green, color: "#000", border: "none", borderRadius: 8,
              minHeight: 38, padding: "0 13px 0 7px", fontSize: 13, fontWeight: 500,
              cursor: "pointer", fontFamily: "var(--font-display)", lineHeight: 1,
              display: "flex", alignItems: "center", justifyContent: "center", gap: 7,
            }}
          >
            <span style={{ display: "flex", width: 22, height: 22, borderRadius: 5, background: "rgba(0,0,0,0.12)", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <Plus size={14} strokeWidth={1.7} aria-hidden="true" />
            </span>
            Add
          </button>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {customCategories.map((c) => (
            <div
              key={c.id}
              style={{ display: "flex", alignItems: "center", gap: 6, background: t.surface2, border: `1px solid ${t.border}`, borderRadius: 6, padding: "5px 10px" }}
            >
              <span style={{ fontSize: 12, color: t.text2, fontFamily: "var(--font-mono)" }}>{c.name}</span>
              <button
                onClick={() => removeCat(c.id, c.name)}
                aria-label={`Remove ${c.name} category`}
                style={{ background: "none", border: "none", cursor: "pointer", color: t.text3, padding: 1, display: "flex" }}
              >
                <X size={11} aria-hidden="true" />
              </button>
            </div>
          ))}
          {customCategories.length === 0 && (
            <span style={{ fontSize: 12, color: t.text3, fontFamily: "var(--font-mono)" }}>
              No custom categories yet
            </span>
          )}
        </div>
      </div>

      {/* Vault settings */}
      <div style={{ background: t.surface, border: `1px solid ${t.border}`, borderRadius: 12, padding: 22 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
          <Wallet size={14} className="text-muted-foreground" aria-hidden="true" />
          <span style={{ fontSize: 14, fontWeight: 500, color: t.text, fontFamily: "var(--font-display)" }}>
            Vault &amp; Personal Expenses
          </span>
        </div>
        <p style={{ fontSize: 12, color: t.text3, fontFamily: "var(--font-mono)", marginBottom: 14, lineHeight: 1.5 }}>
          Your vault has its own monthly budget, default currency and private expense records, kept separate from subscriptions.
        </p>
        <button
          onClick={() => onNav?.("vault", "settings")}
          style={{
            background: t.surface2, color: t.text, border: `1px solid ${t.border2}`, borderRadius: 8,
            padding: "10px 16px", fontSize: 13, fontWeight: 500, cursor: "pointer",
            fontFamily: "var(--font-display)", display: "flex", alignItems: "center", gap: 8,
            transition: "background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease",
          }}
          onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderColor = t.green; (e.currentTarget as HTMLElement).style.color = t.green; }}
          onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = t.border2; (e.currentTarget as HTMLElement).style.color = t.text; }}
        >
          Configure vault <ArrowUpRight size={13} aria-hidden="true" />
        </button>
      </div>

      {/* SMTP Connection Test */}
      <div style={{ background: t.surface, border: `1px solid ${t.border}`, borderRadius: 12, padding: 22 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
          <Mail size={14} className="text-muted-foreground" aria-hidden="true" />
          <span style={{ fontSize: 14, fontWeight: 500, color: t.text, fontFamily: "var(--font-display)" }}>
            Email (SMTP)
          </span>
        </div>
        <p style={{ fontSize: 12, color: t.text3, fontFamily: "var(--font-mono)", marginBottom: 14, lineHeight: 1.5 }}>
          SMTP credentials are configured via environment variables on the server (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM). Use the button below to verify the connection.
        </p>
        <button
          onClick={testSmtp}
          disabled={smtpTesting}
          style={{
            background: t.surface2, color: t.text, border: `1px solid ${t.border2}`, borderRadius: 8,
            padding: "10px 18px", fontSize: 13, fontWeight: 500, fontFamily: "var(--font-display)",
            cursor: smtpTesting ? "not-allowed" : "pointer",
            display: "flex", alignItems: "center", gap: 7, opacity: smtpTesting ? 0.7 : 1,
            transition: "background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease",
          }}
          onMouseEnter={(e) => { if (!smtpTesting) { (e.currentTarget as HTMLElement).style.borderColor = t.green; (e.currentTarget as HTMLElement).style.color = t.green; } }}
          onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = t.border2; (e.currentTarget as HTMLElement).style.color = t.text; }}
        >
          {smtpTesting
            ? <><RefreshCw size={13} style={{ animation: "spin 1s linear infinite" }} /> Testing…</>
            : <><Mail size={13} /> Test SMTP Connection</>
          }
        </button>
        {smtpStatus && (
          <div style={{
            marginTop: 12, display: "flex", alignItems: "flex-start", gap: 9,
            background: smtpStatus.ok ? t.greenDim : `${t.red}11`,
            border: `1px solid ${smtpStatus.ok ? t.greenBorder : `${t.red}33`}`,
            borderRadius: 8, padding: "10px 14px",
          }}>
            {smtpStatus.ok
              ? <CheckCircle2 size={14} color={t.greenInk} style={{ flexShrink: 0, marginTop: 1 }} />
              : <XCircle size={14} color={t.red} style={{ flexShrink: 0, marginTop: 1 }} />
            }
            <span style={{ fontSize: 12, color: smtpStatus.ok ? t.green : t.red, fontFamily: "var(--font-mono)", lineHeight: 1.5 }}>
              {smtpStatus.message}
            </span>
          </div>
        )}
      </div>

    </div>
  );
}
