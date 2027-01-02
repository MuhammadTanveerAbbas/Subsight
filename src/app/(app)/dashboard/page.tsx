"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/contexts/auth-context";
import { useSubscriptions } from "@/contexts/subscription-context";
import { useToast } from "@/hooks/use-toast";
import { applyTokens } from "@/lib/design-tokens";
import {
  Sun, Moon, Plus,
  LayoutDashboard, CreditCard, Sparkles, Download,
  Settings, User, Receipt, MoreHorizontal, ChevronRight, Wallet,
  ChartNoAxesCombined, CalendarDays, Compass, History,
} from "lucide-react";
import { Sidebar } from "@/components/admin-panel/sidebar";
import { useSidebar } from "@/hooks/use-sidebar";
import { useStore } from "@/hooks/use-store";
import {
  DARK, LIGHT, NAV_GROUPS, NAV_BOTTOM, NAV_ALL,
  type TK, type T, type Sub, type SubStatus,
} from "./dashboard-constants";

const VALID_TABS = new Set(NAV_ALL.map((n) => n.id));

import { PlanView }      from "./views/plan-view";
import { CalendarView }  from "./views/calendar-view";
import { OverviewView }  from "./views/overview-view";
import { SubsView }      from "./views/subs-view";
import { AISummaryView } from "./views/ai-summary-view";
import { AddView, type AddPrefill } from "./views/add-view";
import { ExportView }    from "./views/export-view";
import { SettingsView }  from "./views/settings-view";
import { ProfileView }   from "./views/profile-view";
import { VaultView }     from "./views/vault-view";
import { DiscoverView, type CatalogAddPrefill } from "./views/discover-view";
import { UpdatesView }   from "./views/updates-view";
import BillingPage       from "./billing/page";

/* ── Skeleton loader component ────────────────────────────────────────── */
function Skeleton({ w = "100%", h = 16, r = 6 }: { w?: string | number; h?: number; r?: number }) {
  return (
    <div
      style={{
        width: w,
        height: h,
        borderRadius: r,
        background: "linear-gradient(90deg,var(--surface2) 25%,var(--surface3) 50%,var(--surface2) 75%)",
        backgroundSize: "200% 100%",
        animation: "shimmer 1.4s infinite linear",
        flexShrink: 0,
      }}
    />
  );
}

function LoadingSkeleton({ t }: { t: T }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20,
      ...({
        "--surface": t.surface,
        "--surface2": t.surface2,
        "--surface3": t.surface3,
        "--border": t.border,
        "--border2": t.border2,
      } as React.CSSProperties)
    }}>
      {/* KPI row: same grid + class as the overview so the four boxes sit in one row */}
      <div className="kpi-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))", gap: 14 }}>
        {[0,1,2,3].map(i => (
          <div key={i} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, padding: "20px 22px", display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <Skeleton w="45%" h={10} />
              <Skeleton w={32} h={32} r={8} />
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <Skeleton w="55%" h={26} r={6} />
              <Skeleton w="70%" h={10} />
            </div>
          </div>
        ))}
      </div>

      {/* Chart row: same class and shape as the real cards, no fixed height */}
      <div className="chart-2col" style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 14, minWidth: 0 }}>
        <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, padding: "20px 22px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <Skeleton w={130} h={12} />
              <Skeleton w={175} h={9} />
            </div>
            <Skeleton w={76} h={24} r={6} />
          </div>
          <Skeleton w="100%" h={180} r={8} />
        </div>

        <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, padding: "20px 22px" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 14 }}>
            <Skeleton w={100} h={12} />
            <Skeleton w={120} h={9} />
          </div>
          <div style={{ display: "flex", justifyContent: "center", height: 120, alignItems: "center" }}>
            <Skeleton w={108} h={108} r={54} />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 5, marginTop: 8 }}>
            {[0,1,2,3,4].map(i => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 7 }}>
                <Skeleton w={7} h={7} r={2} />
                <Skeleton w={`${[60,48,55,42,50][i]}%`} h={9} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent subscriptions table placeholder */}
      <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, overflow: "hidden" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "15px 20px", borderBottom: "1px solid var(--border)" }}>
          <Skeleton w={130} h={12} />
          <Skeleton w={60} h={10} />
        </div>
        <div style={{ overflowX: "auto" }}>
          <div style={{ minWidth: 480 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 24, padding: "11px 16px", background: "var(--surface2)", borderBottom: "1px solid var(--border)" }}>
              <div style={{ flex: 2 }}><Skeleton w="60%" h={9} /></div>
              <div style={{ flex: 1.4 }}><Skeleton w="55%" h={9} /></div>
              <div style={{ flex: 1.4 }}><Skeleton w="50%" h={9} /></div>
              <div style={{ flex: 1.6 }}><Skeleton w="60%" h={9} /></div>
              <div style={{ flex: 1 }}><Skeleton w="45%" h={9} /></div>
            </div>
            {[0,1,2,3,4].map(i => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 24, padding: "11px 16px", borderBottom: i < 4 ? "1px solid var(--border)" : "none" }}>
                <div style={{ flex: 2 }}><Skeleton w="75%" h={11} /></div>
                <div style={{ flex: 1.4 }}><Skeleton w="65%" h={10} /></div>
                <div style={{ flex: 1.4 }}><Skeleton w="60%" h={11} /></div>
                <div style={{ flex: 1.6 }}><Skeleton w="70%" h={10} /></div>
                <div style={{ flex: 1 }}><Skeleton w={54} h={18} r={9} /></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [emailSent, setEmailSent] = useState(false);
  const { user, profile, loading: authLoading, signOut, refreshProfile } = useAuth();
  const { subscriptions, loading: subsLoading, refetchSubscriptions } = useSubscriptions();
  const { toast: shadcnToast } = useToast();
  const [themeKey, setThemeKey] = useState<TK>("light");
  const [themeReady, setThemeReady] = useState(false);
  const [active, setActive] = useState("overview");
  const [vaultTab, setVaultTab] = useState<"items" | "analytics" | "settings">("items");
  const [moreOpen, setMoreOpen] = useState(false);
  const [addPrefill, setAddPrefill] = useState<AddPrefill | null>(null);
  const [subs, setSubs] = useState<Sub[]>([]);
  const sidebar = useStore(useSidebar, (x) => x);
  const sidebarOpen = sidebar ? sidebar.getOpenState() : true;
  const t = themeKey === "dark" ? DARK : LIGHT;

  const loading = authLoading || subsLoading;

  const showToast = useCallback(
    (msg: string, type: "success" | "error" | "info" | "warning" = "success") => {
      shadcnToast({
        // Pass the type directly as the variant toast.tsx handles all four
        variant: type as "success" | "error" | "info" | "warning",
        description: msg,
      });
    },
    [shadcnToast],
  );


  /* ── Theme: read the stored value before applying tokens, so the
        skeleton paints in the right theme on the first frame ─────────── */
  useEffect(() => {
    const stored = localStorage.getItem("subsight-theme");
    const initial: TK = stored === "dark" ? "dark" : "light";
    setThemeKey(initial);
    applyTokens(initial);
    setThemeReady(true);
  }, []);

  useEffect(() => {
    if (!themeReady) return;
    localStorage.setItem("subsight-theme", themeKey);
    applyTokens(themeKey);
  }, [themeKey, themeReady]);

  /* ── Map Supabase subscriptions ➜ local Sub shape ─────────────────── */
  useEffect(() => {
    if (!subscriptions || subscriptions.length === 0) { setSubs([]); return; }
    const mappedSubs = subscriptions.map((raw) => {
      const s = raw as unknown as {
        id: string; name: string; category: string | null; amount: number;
        billingCycle: string | null; nextRenewalDate: string | null;
        activeStatus: boolean | null; autoRenew: boolean | null;
        currency: string | null; provider: string | null; notes: string | null;
        reminderEnabled?: boolean; reminderDaysBefore?: number | null;
        cancelByDate?: string | null; cancelState?: "none" | "planned" | "canceled" | null;
      };
      return {
      id: s.id,
      name: s.name,
      category: s.category || "Other",
      amount: Number(s.amount),
      cycle: s.billingCycle || "monthly",
      nextDate: s.nextRenewalDate || "",
      status: (s.activeStatus ? "active" : "inactive") as SubStatus,
      autoRenew: s.autoRenew ?? true,
      currency: s.currency || "USD",
      provider: s.provider || "",
      notes: s.notes || "",
        cancelByDate: s.cancelByDate ?? null,
        cancelState: s.cancelState ?? "none",
        reminderEnabled: s.reminderEnabled ?? false,
        reminderDaysBefore: (s.reminderDaysBefore as Sub["reminderDaysBefore"]) ?? 3,
      };
    });
    setSubs(mappedSubs);
  }, [subscriptions]);

  /* ── URL param handling ───────────────────────────────────────────── */
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tab = params.get("tab");
    if (tab) {
      const resolved = tab === "analytics" ? "overview" : tab;
      if (VALID_TABS.has(resolved)) setActive(resolved);
    }
    const checkout = params.get("checkout");
    if (tab || checkout) window.history.replaceState({}, "", "/dashboard");

    if (checkout === "canceled") {
      showToast("Checkout canceled. No charge was made.", "info");
    } else if (checkout === "success") {
      let cancelled = false;
      (async () => {
        for (let attempt = 0; attempt < 8; attempt++) {
          const updated = await refreshProfile();
          if (cancelled) return;
          if (updated?.subscription_tier === "pro") {
            showToast("Welcome to Subsight Pro", "success");
            return;
          }
          await new Promise((resolve) => setTimeout(resolve, 1500));
        }
        if (!cancelled) {
          showToast("Payment received. Your Pro badge may take a moment to appear.", "info");
        }
      })();
      return () => {
        cancelled = true;
      };
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const navTo = useCallback((id: string, tab?: string) => {
    setActive(id);
    if (id !== "add") setAddPrefill(null);
    if (id === "vault") {
      setVaultTab(tab === "analytics" || tab === "settings" ? tab : "items");
    }
    setMoreOpen(false);
  }, []);

  /* ── Render view with skeleton loader ─────────────────────────────── */
  const renderView = () => {
    const independent = active === "discover" || active === "updates";
    if (loading && !independent) return <LoadingSkeleton t={t} />;
    switch (active) {
      case "plan":          return <PlanView t={t} subs={subs} />;
      case "calendar":      return <CalendarView t={t} subs={subs} />;
      case "overview":      return <OverviewView t={t} subs={subs} onNav={navTo} />;
      case "subscriptions": return <SubsView t={t} subs={subs} setSubs={setSubs} onAdd={() => navTo("add")} toast={showToast} />;
      case "ai-summary":    return <AISummaryView t={t} subs={subs} />;
      case "discover":      return (
        <DiscoverView
          t={t}
          canRate={!!user}
          onAdd={(prefill: CatalogAddPrefill) => { setAddPrefill(prefill); navTo("add"); }}
          toast={showToast}
        />
      );
      case "updates":       return <UpdatesView t={t} />;
      case "add":           return <AddView t={t} initial={addPrefill ?? undefined} onSuccess={async () => { await refetchSubscriptions(); navTo("subscriptions"); }} toast={showToast} />;
      case "vault":         return <VaultView t={t} toast={showToast} initialTab={vaultTab} />;
      case "export":        return <ExportView t={t} subs={subs} toast={showToast} onNav={navTo} />;
      case "settings":      return <SettingsView t={t} toast={showToast} onNav={navTo} />;
      case "billing":       return <BillingPage t={t} toast={showToast} />;
      case "profile":       return <ProfileView t={t} toast={showToast} onNav={navTo} />;
      default:              return <OverviewView t={t} subs={subs} onNav={navTo} />;
    }
  };

  const activeMonthly = subs.filter((s) => s.status === "active").reduce((a, s) => a + s.amount, 0);
  const activeLabel = NAV_ALL.find((n) => n.id === active)?.label || "Dashboard";


  /* ── Bottom nav items for mobile ──────────────────────────────────── */
  /* Primary 4 tabs + an "Add" FAB-style centre button */
  const MOB_PRIMARY = [
    { id: "overview",      label: "Home",   Icon: LayoutDashboard, color: "text-muted-foreground" },
    { id: "subscriptions", label: "Subs",   Icon: CreditCard, color: "text-muted-foreground" },
    { id: "add",           label: "Add",    Icon: Plus, color: "text-muted-foreground" },
    { id: "vault",         label: "Vault",  Icon: Wallet, color: "text-muted-foreground" },
    { id: "more",          label: "More",   Icon: MoreHorizontal, color: "text-muted-foreground" },
  ] as const;

  /* Items that appear in the More sheet */
  const MOB_MORE = [
    { id: "discover",   label: "Discover",   Icon: Compass, color: "text-muted-foreground" },
    { id: "updates",    label: "Updates",    Icon: History, color: "text-muted-foreground" },
    { id: "plan",       label: "Plan",       Icon: ChartNoAxesCombined, color: "text-muted-foreground" },
    { id: "calendar",   label: "Calendar",   Icon: CalendarDays, color: "text-muted-foreground" },
    { id: "ai-summary", label: "AI summary", Icon: Sparkles, color: "text-muted-foreground" },
    { id: "export",     label: "Export",     Icon: Download, color: "text-muted-foreground" },
    { id: "billing",    label: "Billing",    Icon: Receipt, color: "text-muted-foreground" },
    { id: "settings",   label: "Settings",   Icon: Settings, color: "text-muted-foreground" },
    { id: "profile",    label: "Profile",    Icon: User, color: "text-muted-foreground" },
  ] as const;

  /* Is the active tab one of the "More" items? */
  const moreIsActive = MOB_MORE.some((m) => m.id === active);

  return (
    <div
      style={{
        display: "flex",
        minHeight: "100vh",
        background: t.bg,
        color: t.text,
        fontFamily: "var(--font-display)",
        transition: "background 0.3s, color 0.3s",
      }}
    >
      <style>{`
        *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
        @keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
        @keyframes shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}
        @keyframes slideUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
        @keyframes slideInUp{from{opacity:0;transform:translateY(100%)}to{opacity:1;transform:translateY(0)}}
        @keyframes fadeIn{from{opacity:0}to{opacity:1}}
        @keyframes dropdownSlideDown{from{opacity:0;transform:translateY(-6px) scale(0.98)}to{opacity:1;transform:translateY(0) scale(1)}}
        a{color:inherit;text-decoration:none}
        input,select,textarea{color-scheme:${themeKey};font-family:var(--font-mono),'Courier New',monospace}
        button:focus-visible{outline:2px solid var(--green);outline-offset:2px}
        a:focus-visible{outline:2px solid var(--green);outline-offset:2px}
        @media(max-width:1023px){
          .main-pad{padding-bottom:88px!important}
          .mob-bottom-nav{display:flex!important}
          .mob-logo{display:block!important}
          .topbar-add-btn{display:none!important}
        }
        @media(max-width:820px){ .kpi-grid{grid-template-columns:1fr 1fr!important} }
        @media(max-width:768px){
          .main-pad{padding:16px 16px 88px!important}
          .add-grid{grid-template-columns:1fr!important}
          .header-pad{padding:0 16px!important}
          .email-verify-banner{display:none!important}
        }
        @media(max-width:900px){ .cal-layout{grid-template-columns:1fr!important} }
        @media(max-width:640px){
          .chart-2col{grid-template-columns:1fr!important}
          .ana-2col{grid-template-columns:1fr!important}
          .add-inner-grid{grid-template-columns:1fr!important}
          .billing-stat-grid{grid-template-columns:1fr!important}
        }
        @media(max-width:480px){
          .kpi-grid{grid-template-columns:1fr!important}
          .main-pad{padding:12px 12px 88px!important}
        }
      `}</style>

      {/* ── Desktop Sidebar (shadcn-ui-sidebar, adapted) ─────────────── */}
      <Sidebar
        groups={NAV_GROUPS}
        bottomItems={NAV_BOTTOM.filter((item) => item.id !== "profile")}
        active={active}
        onNavigate={navTo}
        onSignOut={signOut}
      />

      {/* ── More Sheet Overlay (mobile) ──────────────────────────────── */}
      {moreOpen && (
        <div
          style={{ position: "fixed", inset: 0, zIndex: 300 }}
          role="dialog"
          aria-modal="true"
          aria-label="More navigation"
        >
          {/* Backdrop */}
          <div
            style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.55)" }}
            onClick={() => setMoreOpen(false)}
          />
          {/* Sheet */}
          <div
            style={{
              position: "absolute",
              bottom: 64,
              left: 12,
              right: 12,
              background: t.surface,
              border: `1px solid ${t.border}`,
              borderRadius: 16,
              padding: "8px",
              zIndex: 301,
              boxShadow: `0 2px 8px ${t.shadow}`,
              animation: "slideInUp 0.22s cubic-bezier(0.16,1,0.3,1)",
            }}
          >
            {/* Sheet handle */}
            <div style={{ display: "flex", justifyContent: "center", marginBottom: 6 }}>
              <div style={{ width: 36, height: 4, borderRadius: 2, background: t.border2 }} />
            </div>
            <div style={{ fontSize: 12, fontWeight: 500, color: t.text3, fontFamily: "var(--font-display)", padding: "8px 12px 4px" }}>
              More
            </div>
            {MOB_MORE.map((item) => {
              const isActive = active === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => { navTo(item.id); }}
                  style={{
                    width: "100%",
                    minHeight: 44,
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: "11px 12px",
                    background: isActive ? t.surface2 : "transparent",
                    border: "none",
                    borderRadius: 8,
                    cursor: "pointer",
                    color: isActive ? t.greenInk : t.text2,
                    transition: "background-color 0.15s ease, color 0.15s ease",
                    textAlign: "left",
                  }}
                  onMouseEnter={(e) => { if (!isActive) (e.currentTarget as HTMLElement).style.background = t.surface2; }}
                  onMouseLeave={(e) => { if (!isActive) (e.currentTarget as HTMLElement).style.background = "transparent"; }}
                >
                  <span
                    style={{
                      display: "flex", alignItems: "center", justifyContent: "center",
                      width: 20, height: 20, flexShrink: 0,
                    }}
                  >
                    <item.Icon size={16} strokeWidth={1.5} className={item.color} />
                  </span>
                  <span style={{ flex: 1, fontSize: 14, fontWeight: isActive ? 500 : 400, fontFamily: "var(--font-display)" }}>
                    {item.label}
                  </span>
                  <ChevronRight size={16} strokeWidth={1.5} color={t.text3} />
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Main Content ─────────────────────────────────────────────── */}
      <div
        className={`main-content-wrap transition-[margin-left] ease-in-out duration-300 ${sidebarOpen ? "lg:ml-60" : "lg:ml-[72px]"}`}
        style={{
          flex: 1,
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          minWidth: 0,
        }}
      >
        {/* Topbar */}
        <header
          className="header-pad"
          style={{
            height: 64,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0 28px",
            borderBottom: `1px solid ${t.border}`,
            background: t.bg,
            position: "sticky",
            top: 0,
            zIndex: 40,
            flexShrink: 0,
            gap: 8,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
            {/* Mobile logo (visible only on mobile since sidebar is hidden) */}
            <img
              src="/images/logo.png"
              className="brand-mark mob-logo"
              alt="Subsight"
              width={28}
              height={28}
              style={{ display: "none", borderRadius: 8, flexShrink: 0 }}
            />

            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontFamily: "var(--font-display)",
                  fontSize: 15,
                  fontWeight: 500,
                  color: t.text,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {activeLabel}
              </div>
              <div style={{ fontSize: 10, color: t.text3, fontFamily: "var(--font-mono)", marginTop: 1, lineHeight: 1.4 }}>
                {subs.filter((s) => s.status === "active").length} active ·{" "}
                <span style={{ color: t.greenInk }}>${activeMonthly.toFixed(2)}/mo</span>
              </div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
            {/* Pro badge */}
            {profile?.subscription_tier === "pro" && (
              <button
                onClick={() => navTo("billing")}
                title="Subsight Pro. Open billing."
                aria-label="Subsight Pro, open billing"
                style={{
                  display: "flex", alignItems: "center", gap: 5,
                  minHeight: 30, padding: "0 10px",
                  background: t.greenDim, color: t.greenInk,
                  border: `1px solid ${t.greenBorder}`, borderRadius: 999,
                  fontSize: 12, fontWeight: 500,
                  fontFamily: "var(--font-display)", cursor: "pointer",
                  flexShrink: 0,
                }}
              >
                <Sparkles size={12} strokeWidth={1.7} aria-hidden="true" />
                Pro
              </button>
            )}

            {/* Email verify banner */}
            {user && !user.emailConfirmed && (
              <div
                className="email-verify-banner"
                style={{
                  fontSize: 11, color: t.amber, background: t.amberDim,
                  border: `1px solid ${t.amber}44`, borderRadius: 8,
                  padding: "7px 12px", fontFamily: "var(--font-mono)",
                  display: "flex", alignItems: "center", gap: 8, lineHeight: 1.4,
                }}
              >
                <span>Verify email</span>
                <button
                  onClick={async () => {
                    const { createClient } = await import("@/lib/supabase/client");
                    const supabase = createClient();
                    const { error } = await supabase.auth.resend({
                      type: "signup",
                      email: user.email,
                      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
                    });
                    if (error) showToast(error.message, "error");
                    else { setEmailSent(true); showToast("Verification email sent", "success"); }
                  }}
                  disabled={emailSent}
                  style={{
                    background: "none", border: "none", color: t.amber,
                    textDecoration: "underline", cursor: emailSent ? "default" : "pointer",
                    fontFamily: "var(--font-mono)", fontSize: 11, opacity: emailSent ? 0.7 : 1,
                  }}
                >
                  {emailSent ? "Sent" : "Resend"}
                </button>
              </div>
            )}

            {/* Theme toggle */}
            <button
              onClick={() => setThemeKey(themeKey === "dark" ? "light" : "dark" as TK)}
              aria-label={`Switch to ${themeKey === "dark" ? "light" : "dark"} mode`}
              style={{
                width: 36, height: 36, border: `1px solid ${t.border2}`, borderRadius: 8,
                background: t.surface2, display: "flex", alignItems: "center",
                justifyContent: "center", cursor: "pointer",
                transition: "background-color 0.15s ease, border-color 0.15s ease", flexShrink: 0,
              }}
            >
              {themeKey === "dark" ? <Sun size={16} strokeWidth={1.5} color={t.text2} /> : <Moon size={16} strokeWidth={1.5} color={t.text2} />}
            </button>

            <button
              onClick={() => navTo("profile")}
              aria-label="Profile"
              aria-current={active === "profile" ? "page" : undefined}
              title="Profile"
              style={{
                width: 36, height: 36,
                border: `1px solid ${active === "profile" ? t.green : t.border2}`,
                borderRadius: 8,
                background: active === "profile" ? t.greenDim : t.surface2,
                display: "flex", alignItems: "center",
                justifyContent: "center", cursor: "pointer",
                transition: "background-color 0.15s ease, border-color 0.15s ease", flexShrink: 0,
              }}
            >
              <User size={16} strokeWidth={1.5} color={active === "profile" ? t.greenInk : t.text2} />
            </button>

            {/* Add button hidden on mobile (Add is in bottom bar) */}
            <button
              className="topbar-add-btn"
              onClick={() => navTo("add")}
              aria-label="Add new subscription"
              style={{
                background: t.green, color: "#000", border: "none", borderRadius: 9,
                minHeight: 36, padding: "0 13px 0 7px", fontSize: 13, fontWeight: 500,
                fontFamily: "var(--font-display)", cursor: "pointer", lineHeight: 1,
                display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                flexShrink: 0, whiteSpace: "nowrap",
                transition: "background-color 0.15s ease",
              }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = t.green2; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = t.green; }}
            >
              <span style={{ display: "flex", width: 22, height: 22, borderRadius: 5, background: "rgba(0,0,0,0.12)", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <Plus size={15} strokeWidth={1.7} />
              </span>
              Add
            </button>
          </div>
        </header>

        {/* Page content */}
        <main
          className="main-pad"
          style={{ flex: 1, padding: "28px", overflowY: "auto", overflowX: "hidden", animation: "fadeIn 0.2s ease" }}
          key={active}
        >
          {renderView()}
        </main>
      </div>

      {/* ── Mobile Bottom Nav Bar ────────────────────────────────────── */}
      <nav
        className="mob-bottom-nav"
        aria-label="Mobile navigation"
        style={{
          display: "none", /* shown via CSS on ≤768px */
          position: "fixed",
          bottom: 0,
          left: 0,
          right: 0,
          height: 64,
          zIndex: 100,
          background: t.bg,
          borderTop: `1px solid ${t.border}`,
          alignItems: "center",
          justifyContent: "space-around",
          paddingBottom: "env(safe-area-inset-bottom, 0px)",
        }}
      >
        {MOB_PRIMARY.map((item) => {
          const isAdd = item.id === "add";
          const isMore = item.id === "more";
          const isActive = isMore ? (moreOpen || moreIsActive) : (active === item.id && !moreOpen);

          return (
            <button
              key={item.id}
              onClick={() => {
                if (isMore) {
                  setMoreOpen((o) => !o);
                } else {
                  setMoreOpen(false);
                  navTo(item.id);
                }
              }}
              aria-label={item.label}
              aria-current={isActive ? "page" : undefined}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: isAdd ? 0 : 4,
                background: "none",
                border: "none",
                cursor: "pointer",
                padding: "6px 8px",
                borderRadius: 12,
                minWidth: 52,
                position: "relative",
                transition: "background-color 0.15s ease",
              }}
            >
              {isAdd ? (
                /* FAB-style Add button */
                <span
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: 44,
                    height: 44,
                    borderRadius: 12,
                    background: t.green,
                    transition: "background-color 0.15s ease",
                  }}
                >
                  <item.Icon size={16} strokeWidth={1.5} color="#000" />
                </span>
              ) : (
                <>
                  {/* Icon */}
                  <span
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      width: 32,
                      height: 32,
                      borderRadius: 8,
                      position: "relative",
                      transition: "background-color 0.15s ease",
                    }}
                  >
                    {/* Active pill indicator */}
                    {isActive && (
                      <span
                        style={{
                          position: "absolute",
                          inset: 0,
                          borderRadius: 8,
                          background: t.greenDim,
                        }}
                      />
                    )}
                    <item.Icon
                      size={16}
                      strokeWidth={1.5}
                      className={item.color}
                      style={{ position: "relative", zIndex: 1 }}
                    />
                  </span>
                  {/* Label */}
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: isActive ? 500 : 400,
                      color: isActive ? t.greenInk : t.text3,
                      fontFamily: "var(--font-display)",
                      lineHeight: 1.2,
                      transition: "color 0.15s ease",
                    }}
                  >
                    {item.label}
                  </span>
                </>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
