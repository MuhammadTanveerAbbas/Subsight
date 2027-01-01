"use client";

import { useState } from "react";
import { X, RefreshCw, Save, ToggleLeft, ToggleRight, Sparkles, AlertCircle } from "lucide-react";
import { updateSubscription as updateSubscriptionApi } from "@/lib/subscriptions-api";
import { useSubscriptions } from "@/contexts/subscription-context";
import { BILLING_CYCLE_LABELS, BILLING_CYCLES } from "@/lib/types";
import { fetchWithTimeout } from "@/lib/fetch-client";
import type { Sub, SubStatus } from "@/app/(app)/dashboard/dashboard-types";
import type { T } from "@/app/(app)/dashboard/dashboard-constants";

function InputRow({
  label,
  value,
  onChange,
  type = "text",
  placeholder = "",
  t,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
  t: T;
}) {
  const base: React.CSSProperties = {
    width: "100%",
    background: t.surface2,
    border: `1px solid ${t.border}`,
    borderRadius: 8,
    padding: "10px 13px",
    fontSize: 13,
    color: t.text,
    fontFamily: "var(--font-mono)",
    outline: "none",
    transition: "border-color 0.2s",
  };
  return (
    <div>
      <label
        style={{
          fontSize: 12,
          color: t.text3,
          fontFamily: "var(--font-mono)",
          letterSpacing: 0,
          display: "block",
          marginBottom: 5,
        }}
      >
        {label}
      </label>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        type={type}
        placeholder={placeholder}
        style={base}
        onFocus={(e) =>
          ((e.target as HTMLInputElement).style.borderColor = t.greenBorder)
        }
        onBlur={(e) =>
          ((e.target as HTMLInputElement).style.borderColor = t.border)
        }
      />
    </div>
  );
}

function SelectRow({
  label,
  value,
  onChange,
  options,
  labels,
  t,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
  labels?: Record<string, string>;
  t: T;
}) {
  return (
    <div>
      <label
        style={{
          fontSize: 12,
          color: t.text3,
          fontFamily: "var(--font-mono)",
          letterSpacing: 0,
          display: "block",
          marginBottom: 5,
        }}
      >
        {label}
      </label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        style={{
          width: "100%",
          background: t.surface2,
          border: `1px solid ${t.border}`,
          borderRadius: 8,
          padding: "9px 13px",
          fontSize: 13,
          color: t.text,
          fontFamily: "var(--font-mono)",
          outline: "none",
          cursor: "pointer",
        }}
      >
        {options.map((o) => (
          <option key={o} value={o}>{labels?.[o] || o}</option>
        ))}
      </select>
    </div>
  );
}

export function EditModal({
  sub,
  onSave,
  onClose,
  t,
}: {
  sub: Sub;
  onSave: (s: Sub) => void;
  onClose: () => void;
  t: T;
}) {
  const [form, setForm] = useState<Sub>({ ...sub });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiProgress, setAiProgress] = useState(0);
  const [aiSuccess, setAiSuccess] = useState(false);
  const { refetchSubscriptions, customCategories } = useSubscriptions();
  const f =
    <K extends keyof Sub>(k: K) =>
    (v: Sub[K]) =>
      setForm((p) => ({ ...p, [k]: v }));

  const validCategories = Array.from(new Set([
    "Streaming", "Productivity", "Cloud", "Design",
    "Development", "Music", "Finance", "Education",
    "Lifestyle", "Communication", "Health", "Other",
    ...customCategories.map((c) => c.name),
  ]));

  const aiAutofill = async () => {
    if (!form.name.trim()) return;
    setAiLoading(true);
    setAiSuccess(false);
    setError(null);
    setAiProgress(0);
    const ticker = setInterval(() => setAiProgress((p) => Math.min(p + 12, 88)), 350);
    try {
      const res = await fetchWithTimeout("/api/ai/autofill", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: form.name }),
        timeoutMs: 30_000,
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "AI autofill failed");
      }
      const data = await res.json();
      const aiCategory = data.category || "";
      const resolvedCategory = validCategories.includes(aiCategory) ? aiCategory : "";
      setForm((p) => ({
        ...p,
        category:  resolvedCategory || p.category,
        amount:    data.amount != null ? (parseFloat(String(data.amount)) || p.amount) : p.amount,
        provider:  data.provider    || p.provider,
        cycle:     data.billingCycle || p.cycle,
        autoRenew: data.autoRenew   ?? p.autoRenew,
        currency:  data.currency    || p.currency,
        // Fill notes with description only if notes are currently empty
        notes:     (!p.notes && data.description) ? data.description : p.notes,
      }));
      setAiProgress(100);
      setAiSuccess(true);
      setTimeout(() => setAiSuccess(false), 3000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "AI autofill unavailable");
    } finally {
      clearInterval(ticker);
      setTimeout(() => setAiProgress(0), 600);
      setAiLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      await updateSubscriptionApi(form.id, {
        name: form.name,
        category: form.category,
        amount: form.amount,
        billingCycle: form.cycle,
        provider: form.provider,
        notes: form.notes,
        autoRenew: form.autoRenew,
        currency: form.currency,
        status: form.status,
        cancelByDate: form.cancelByDate ?? null,
        cancelState: form.cancelState ?? "none",
        reminderEnabled: form.reminderEnabled ?? false,
        reminderDaysBefore: form.reminderDaysBefore ?? 3,
      });
      await refetchSubscriptions();
      onSave(form);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save changes");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 500,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "rgba(0,0,0,0.6)",
          }}
        onClick={onClose}
      />
      <div
        style={{
          position: "relative",
          zIndex: 1,
          background: t.surface,
          border: `1px solid ${t.border}`,
          borderRadius: 14,
          padding: "28px 28px",
          width: "100%",
          maxWidth: 520,
          maxHeight: "90vh",
          overflowY: "auto",
          boxShadow: `0 32px 80px ${t.shadow}`,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 24,
          }}
        >
          <div>
            <h2
              style={{
                fontFamily: "var(--font-display)",
                fontSize: 19,
                fontWeight: 500,
                color: t.text,
                letterSpacing: 0,
              }}
            >
              Edit Subscription
            </h2>
            <p
              style={{
                fontSize: 11,
                color: t.text3,
                fontFamily: "var(--font-mono)",
                marginTop: 2,
              }}
            >
              Update details for {sub.name}
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              background: "none",
              border: "none",
              color: t.text3,
              cursor: "pointer",
              padding: 4,
            }}
          >
            <X size={18} />
          </button>
        </div>
        {error && (
          <div
            role="alert"
            style={{
              background: t.redDim,
              border: `1px solid ${t.red}44`,
              borderRadius: 8,
              padding: "10px 14px",
              marginBottom: 16,
              fontSize: 12,
              color: t.red,
              fontFamily: "var(--font-mono)",
              display: "flex",
              alignItems: "flex-start",
              gap: 8,
              lineHeight: 1.5,
            }}
          >
            <AlertCircle size={13} style={{ flexShrink: 0, marginTop: 1 }} />
            {error}
          </div>
        )}
        {aiSuccess && (
          <div
            role="status"
            style={{
              background: t.greenDim,
              border: `1px solid ${t.greenBorder}`,
              borderRadius: 8,
              padding: "10px 14px",
              marginBottom: 16,
              fontSize: 12,
              color: t.greenInk,
              fontFamily: "var(--font-mono)",
            }}
          >
            ✓ AI autofill applied successfully
          </div>
        )}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Name + AI Fill */}
          <div>
            <label
              style={{
                fontSize: 12,
                color: t.text3,
                fontFamily: "var(--font-mono)",
                letterSpacing: 0,
                display: "block",
                marginBottom: 5,
              }}
            >
              Subscription Name *
            </label>
            <div style={{ display: "flex", gap: 8 }}>
              <input
                value={form.name}
                onChange={(e) => f("name")(e.target.value)}
                placeholder="e.g. Netflix"
                style={{
                  flex: 1,
                  background: t.surface2,
                  border: `1px solid ${t.border}`,
                  borderRadius: 8,
                  padding: "10px 13px",
                  fontSize: 13,
                  color: t.text,
                  fontFamily: "var(--font-mono)",
                  outline: "none",
                  transition: "border-color 0.2s",
                }}
                onFocus={(e) => ((e.target as HTMLInputElement).style.borderColor = t.greenBorder)}
                onBlur={(e)  => ((e.target as HTMLInputElement).style.borderColor = t.border)}
              />
              <button
                onClick={aiAutofill}
                disabled={!form.name.trim() || saving || aiLoading}
                aria-label="AI auto-fill subscription details"
                style={{
                  background: aiLoading ? t.surface3 : t.greenDim,
                  border: `1px solid ${aiLoading ? t.border2 : t.greenBorder}`,
                  borderRadius: 8,
                  padding: "0 14px",
                  cursor: form.name.trim() && !saving && !aiLoading ? "pointer" : "not-allowed",
                  color: aiLoading ? t.text3 : t.green,
                  opacity: !form.name.trim() ? 0.5 : 1,
                  flexShrink: 0,
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  fontSize: 12,
                  fontFamily: "var(--font-mono)",
                  fontWeight: 500,
                  transition: "background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease",
                  position: "relative",
                  overflow: "hidden",
                  minWidth: 86,
                }}
              >
                {aiLoading && aiProgress > 0 && (
                  <span
                    style={{
                      position: "absolute",
                      bottom: 0,
                      left: 0,
                      height: 2,
                      width: `${aiProgress}%`,
                      background: t.green,
                      transition: "width 0.3s ease",
                      borderRadius: 1,
                    }}
                  />
                )}
                {aiLoading
                  ? <><RefreshCw size={13} style={{ animation: "spin 1s linear infinite" }} /> AI Fill</>
                  : <><Sparkles size={13} /> AI Fill</>
                }
              </button>
            </div>
          </div>
          <div
            style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}
          >
            <div>
              <label
                style={{
                  fontSize: 12,
                  color: t.text3,
                  fontFamily: "var(--font-mono)",
                  letterSpacing: 0,
                  display: "block",
                  marginBottom: 5,
                }}
              >
                Amount *
              </label>
              <div style={{ display: "flex", gap: 6 }}>
                <select
                  value={form.currency}
                  onChange={(e) => f("currency")(e.target.value)}
                  style={{
                    background: t.surface2,
                    border: `1px solid ${t.border}`,
                    borderRadius: 8,
                    padding: "9px 10px",
                    fontSize: 12,
                    color: t.text,
                    fontFamily: "var(--font-mono)",
                    cursor: "pointer",
                    outline: "none",
                    flexShrink: 0,
                    width: "auto",
                  }}
                >
                  {["USD", "EUR", "GBP", "PKR", "CAD", "AUD"].map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
                <input
                  value={String(form.amount)}
                  onChange={(e) =>
                    f("amount")(parseFloat(e.target.value) || 0)
                  }
                  type="number"
                  step="0.01"
                  style={{
                    flex: 1,
                    background: t.surface2,
                    border: `1px solid ${t.border}`,
                    borderRadius: 8,
                    padding: "10px 13px",
                    fontSize: 13,
                    color: t.text,
                    fontFamily: "var(--font-mono)",
                    outline: "none",
                  }}
                />
              </div>
            </div>
            <SelectRow
              label="Billing Cycle"
              value={form.cycle}
              onChange={(v) => f("cycle")(v)}
              options={BILLING_CYCLES.map((c) => c)}
              labels={BILLING_CYCLE_LABELS}
              t={t}
            />
          </div>
          <div
            style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}
          >
            <SelectRow
              label="Category"
              value={form.category}
              onChange={(v) => f("category")(v)}
              options={validCategories}
              t={t}
            />
            <SelectRow
              label="Status"
              value={form.status}
              onChange={(v) => f("status")(v as SubStatus)}
              options={["active", "inactive", "warning", "renewal_passed"]}
              t={t}
            />
          </div>
          <InputRow
            label="Provider"
            value={form.provider}
            onChange={(v) => f("provider")(v)}
            placeholder="e.g. Netflix Inc."
            t={t}
          />
          <div>
            <label
              style={{
                fontSize: 12,
                color: t.text3,
                fontFamily: "var(--font-mono)",
                letterSpacing: 0,
                display: "block",
                marginBottom: 5,
              }}
            >
              Notes
            </label>
            <textarea
              value={form.notes}
              onChange={(e) => f("notes")(e.target.value)}
              rows={2}
              placeholder="Optional notes..."
              style={{
                width: "100%",
                background: t.surface2,
                border: `1px solid ${t.border}`,
                borderRadius: 8,
                padding: "10px 13px",
                fontSize: 13,
                color: t.text,
                fontFamily: "var(--font-mono)",
                outline: "none",
                resize: "vertical",
                transition: "border-color 0.2s",
              }}
              onFocus={(e) =>
                ((e.target as HTMLTextAreaElement).style.borderColor =
                  t.greenBorder)
              }
              onBlur={(e) =>
                ((e.target as HTMLTextAreaElement).style.borderColor = t.border)
              }
            />
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              background: t.surface2,
              border: `1px solid ${t.border}`,
              borderRadius: 8,
              padding: "12px 14px",
            }}
          >
            <div>
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 500,
                  color: t.text,
                  fontFamily: "var(--font-display)",
                }}
              >
                Auto Renew
              </div>
              <div
                style={{
                  fontSize: 11,
                  color: t.text3,
                  fontFamily: "var(--font-mono)",
                  marginTop: 1,
                }}
              >
                Automatically renews each billing cycle
              </div>
            </div>
            <button
              onClick={() => f("autoRenew")(!form.autoRenew)}
              style={{
                background: "none",
                border: "none",
                cursor: "pointer",
                color: form.autoRenew ? t.green : t.text3,
              }}
            >
              {form.autoRenew ? (
                <ToggleRight size={28} />
              ) : (
                <ToggleLeft size={28} />
              )}
            </button>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              background: t.surface2,
              border: `1px solid ${t.border}`,
              borderRadius: 8,
              padding: "12px 14px",
            }}
          >
            <div>
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 500,
                  color: t.text,
                  fontFamily: "var(--font-display)",
                }}
              >
                Renewal reminder
              </div>
              <div
                style={{
                  fontSize: 11,
                  color: t.text3,
                  fontFamily: "var(--font-mono)",
                  marginTop: 1,
                }}
              >
                Email before each renewal or cancel-by date (requires SMTP)
              </div>
            </div>
            <button
              type="button"
              onClick={() => f("reminderEnabled")(!form.reminderEnabled)}
              aria-label={form.reminderEnabled ? "Disable renewal reminder" : "Enable renewal reminder"}
              aria-pressed={!!form.reminderEnabled}
              style={{
                background: "none",
                border: "none",
                cursor: "pointer",
                color: form.reminderEnabled ? t.green : t.text3,
              }}
            >
              {form.reminderEnabled ? <ToggleRight size={28} /> : <ToggleLeft size={28} />}
            </button>
          </div>
          {form.reminderEnabled && (
            <SelectRow
              label="Remind me before"
              value={String(form.reminderDaysBefore ?? 3)}
              onChange={(v) => f("reminderDaysBefore")(Number(v) as 1 | 3 | 7 | 14)}
              options={["1", "3", "7", "14"]}
              labels={{ "1": "1 day before", "3": "3 days before", "7": "7 days before", "14": "14 days before" }}
              t={t}
            />
          )}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div>
              <label
                htmlFor="cancel-by"
                style={{ fontSize: 12, color: t.text3, fontFamily: "var(--font-display)", display: "block", marginBottom: 4 }}
              >
                Cancel by
              </label>
              <input
                id="cancel-by"
                type="date"
                value={form.cancelByDate ?? ""}
                onChange={(e) => f("cancelByDate")(e.target.value || null)}
                style={{
                  width: "100%", background: t.surface2, border: `1px solid ${t.border}`,
                  borderRadius: 8, padding: "10px 12px", fontSize: 13, color: t.text, outline: "none",
                }}
              />
            </div>
            <div>
              <label
                htmlFor="cancel-state"
                style={{ fontSize: 12, color: t.text3, fontFamily: "var(--font-display)", display: "block", marginBottom: 4 }}
              >
                Cancellation state
              </label>
              <select
                id="cancel-state"
                value={form.cancelState ?? "none"}
                onChange={(e) => f("cancelState")(e.target.value as Sub["cancelState"])}
                style={{
                  width: "100%", background: t.surface2, border: `1px solid ${t.border}`,
                  borderRadius: 8, padding: "10px 12px", fontSize: 13, color: t.text, outline: "none",
                }}
              >
                <option value="none">None</option>
                <option value="planned">Planned</option>
                <option value="canceled">Canceled</option>
              </select>
            </div>
          </div>
          <div>
            <div style={{ fontSize: 12, color: t.text3, fontFamily: "var(--font-display)", marginBottom: 8 }}>
              Price history
            </div>
            {(form.priceHistory ?? []).length === 0 ? (
              <div style={{ fontSize: 12, color: t.text3 }}>No recorded price changes</div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                {form.priceHistory?.map((point, i) => (
                  <div key={`${point.recordedAt}-${i}`} style={{ display: "flex", gap: 12, fontSize: 12, color: t.text2, fontVariantNumeric: "tabular-nums" }}>
                    <span>{point.currency} {Number(point.amount).toFixed(2)}</span>
                    <span style={{ color: t.text3 }}>{point.recordedAt.slice(0, 10)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        <div style={{ display: "flex", gap: 10, marginTop: 24 }}>
          <button
            onClick={handleSave}
            disabled={saving || !form.name}
            style={{
              flex: 1,
              background: t.green,
              color: "#000",
              border: "none",
              borderRadius: 8,
              padding: "12px",
              fontSize: 13,
              fontWeight: 500,
              fontFamily: "var(--font-display)",
              cursor: saving || !form.name ? "not-allowed" : "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 7,
              opacity: !form.name ? 0.6 : 1,
            }}
          >
            {saving ? (
              <>
                <RefreshCw
                  size={13}
                  style={{ animation: "spin 1s linear infinite" }}
                />{" "}
                Saving...
              </>
            ) : (
              <>
                <Save size={13} /> Save Changes
              </>
            )}
          </button>
          <button
            onClick={onClose}
            style={{
              background: "transparent",
              color: t.text2,
              border: `1px solid ${t.border2}`,
              borderRadius: 8,
              padding: "12px 20px",
              fontSize: 13,
              fontFamily: "var(--font-display)",
              cursor: "pointer",
            }}
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
