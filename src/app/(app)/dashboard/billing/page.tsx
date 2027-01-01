"use client"

import { useState } from "react"
import { CheckCircle, CreditCard, Loader2, Sparkles } from "lucide-react"
import type { T } from "../dashboard-constants"
import { useAuth } from "@/contexts/auth-context"
import {
  PRO_PLAN_NAME,
  PRO_PRICE_LABEL,
  PRO_TRIAL_DAYS,
  formatBillingDate,
  subscriptionStatusLabel,
} from "@/lib/billing"

type ToastFn = (m: string, tp: "success" | "error" | "info" | "warning") => void

const INCLUDED_FEATURES = [
  "Unlimited subscriptions",
  "Full analytics dashboard",
  "AI spending insights",
  "AI auto-fill for subscription details",
  "Email renewal reminders",
  "Data export (CSV, JSON, PDF)",
  "Custom categories",
  "Multi-currency support",
]

async function startStripeRedirect(endpoint: string): Promise<string> {
  const res = await fetch(endpoint, { method: "POST" })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`)
  if (!data.url) throw new Error("Billing redirect URL missing")
  return data.url as string
}

function StatCard({
  t,
  icon,
  label,
  value,
}: {
  t: T
  icon: React.ReactNode
  label: string
  value: string
}) {
  return (
    <div
      className="flex items-center gap-3 rounded-xl p-4"
      style={{ background: t.surface, border: `1px solid ${t.border}` }}
    >
      <div
        className="flex size-10 shrink-0 items-center justify-center rounded-lg"
        style={{ background: t.surface2 }}
      >
        {icon}
      </div>
      <div>
        <p className="m-0 font-sans text-xs" style={{ color: t.text3 }}>
          {label}
        </p>
        <p
          className="m-0 font-display text-xl font-medium tabular-nums"
          style={{ color: t.text }}
        >
          {value}
        </p>
      </div>
    </div>
  )
}

export default function BillingPage({
  t,
  toast,
}: {
  t: T
  toast: ToastFn
}) {
  const { profile } = useAuth()
  const [action, setAction] = useState<"checkout" | "portal" | null>(null)

  const isPro = profile?.subscription_tier === "pro"
  const status = profile?.subscription_status ?? null
  const hasCustomer = !!profile?.stripe_customer_id
  const periodDate = formatBillingDate(profile?.current_period_end)
  const statusLabel = isPro ? subscriptionStatusLabel(status) : "Active"

  const redirect = async (
    kind: "checkout" | "portal",
    endpoint: string,
  ) => {
    setAction(kind)
    try {
      const url = await startStripeRedirect(endpoint)
      window.location.href = url
    } catch (err) {
      toast(
        err instanceof Error ? err.message : "Failed to open Stripe billing",
        "error",
      )
      setAction(null)
    }
  }

  return (
    <div className="mx-auto max-w-[800px] p-8">
      <div className="mb-6">
        <h1
          className="m-0 font-display text-2xl font-medium"
          style={{ color: t.text }}
        >
          Plan and billing
        </h1>
        <p
          className="m-0 mt-1 font-sans text-[13px]"
          style={{ color: t.text3 }}
        >
          Every feature is free for everyone. Pro is an optional supporter plan.
        </p>
      </div>

      <div className="billing-stat-grid mb-6 grid grid-cols-2 gap-3">
        <StatCard
          t={t}
          icon={
            <CreditCard size={16} strokeWidth={1.5} color={t.greenInk} />
          }
          label="Current plan"
          value={isPro ? PRO_PLAN_NAME : "Free"}
        />
        <StatCard
          t={t}
          icon={
            <CheckCircle size={16} strokeWidth={1.5} color={t.greenInk} />
          }
          label="Status"
          value={statusLabel}
        />
      </div>

      <div
        className="mb-4 rounded-xl p-6"
        style={{ background: t.surface, border: `1px solid ${t.border}` }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles size={15} color={t.greenInk} aria-hidden="true" />
            <h2
              className="m-0 font-display text-base font-medium"
              style={{ color: t.text }}
            >
              {PRO_PLAN_NAME}
            </h2>
          </div>
          <span
            className="rounded-full px-2.5 py-1 font-mono text-[11px]"
            style={{
              background: t.greenDim,
              border: `1px solid ${t.greenBorder}`,
              color: t.greenInk,
            }}
          >
            {isPro ? "Current plan" : "Optional support"}
          </span>
        </div>

        <p
          className="m-0 mb-4 mt-2 font-sans text-[13px] leading-relaxed"
          style={{ color: t.text2 }}
        >
          Support Subsight and get a Pro badge. Every feature stays free for
          everyone, with no feature locks.
        </p>

        <div
          className="mb-4 flex items-baseline gap-2 border-b pb-4"
          style={{ borderColor: t.border }}
        >
          <span
            className="font-display text-4xl font-medium leading-none"
            style={{ color: t.text }}
          >
            {PRO_PRICE_LABEL}
          </span>
          <span className="font-mono text-xs" style={{ color: t.text3 }}>
            / month
          </span>
        </div>

        <p
          className="m-0 font-mono text-xs leading-relaxed"
          style={{ color: t.text3 }}
        >
          {PRO_TRIAL_DAYS}-day free trial, then {PRO_PRICE_LABEL}/month. Cancel
          anytime from the billing portal.
        </p>

        {isPro && periodDate && (
          <p
            className="m-0 mt-2 font-mono text-xs"
            style={{ color: t.text3 }}
          >
            Current period ends {periodDate}
          </p>
        )}

        {isPro && status === "past_due" && (
          <p
            className="m-0 mt-2 font-mono text-xs"
            style={{ color: t.amber }}
          >
            Payment is past due. Update your payment method to avoid losing
            your Pro badge.
          </p>
        )}

        <div className="mt-5 flex flex-wrap gap-3">
          {!isPro && (
            <button
              onClick={() => redirect("checkout", "/api/stripe/checkout")}
              disabled={action !== null}
              style={{
                background: t.green,
                color: "#000",
                border: "none",
                borderRadius: 9,
                minHeight: 40,
                padding: "0 18px",
                fontSize: 13,
                fontWeight: 500,
                fontFamily: "var(--font-display)",
                cursor: action ? "not-allowed" : "pointer",
                opacity: action ? 0.7 : 1,
                display: "inline-flex",
                alignItems: "center",
                gap: 7,
              }}
            >
              {action === "checkout" && (
                <Loader2 size={14} className="animate-spin" />
              )}
              Start {PRO_TRIAL_DAYS}-day free trial
            </button>
          )}
          {hasCustomer && (
            <button
              onClick={() => redirect("portal", "/api/stripe/portal")}
              disabled={action !== null}
              style={{
                background: isPro ? t.green : t.surface2,
                color: isPro ? "#000" : t.text,
                border: isPro ? "none" : `1px solid ${t.border2}`,
                borderRadius: 9,
                minHeight: 40,
                padding: "0 18px",
                fontSize: 13,
                fontWeight: 500,
                fontFamily: "var(--font-display)",
                cursor: action ? "not-allowed" : "pointer",
                opacity: action ? 0.7 : 1,
                display: "inline-flex",
                alignItems: "center",
                gap: 7,
              }}
            >
              {action === "portal" && (
                <Loader2 size={14} className="animate-spin" />
              )}
              Manage billing
            </button>
          )}
        </div>
      </div>

      <div
        className="mb-4 rounded-xl p-6"
        style={{ background: t.surface, border: `1px solid ${t.border}` }}
      >
        <h2
          className="m-0 font-display text-base font-medium"
          style={{ color: t.text }}
        >
          Everything included
        </h2>
        <p
          className="m-0 mb-4 mt-1 font-sans text-[13px]"
          style={{ color: t.text3 }}
        >
          Every feature is available to all users at no cost, on the free plan
          and on Pro.
        </p>
        <div className="flex flex-col gap-2">
          {INCLUDED_FEATURES.map((feature) => (
            <div key={feature} className="flex items-center gap-3">
              <CheckCircle
                size={16}
                strokeWidth={1.5}
                className="shrink-0"
                style={{ color: t.greenInk }}
              />
              <span
                className="font-sans text-[13px]"
                style={{ color: t.text }}
              >
                {feature}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div
        className="rounded-xl p-6"
        style={{ background: t.surface, border: `1px solid ${t.border}` }}
      >
        <h2
          className="m-0 font-display text-base font-medium"
          style={{ color: t.text }}
        >
          About billing
        </h2>
        <p
          className="m-0 mt-2 font-sans text-[13px] leading-relaxed"
          style={{ color: t.text2 }}
        >
          Payments are processed by Stripe. Subsight never stores card details.
          You can cancel, update your payment method, or view invoices from the
          billing portal. Canceling Pro does not remove any app features.
        </p>
        {!hasCustomer && (
          <p
            className="m-0 mt-2 font-sans text-[13px] leading-relaxed"
            style={{ color: t.text3 }}
          >
            Billing portal access appears after you start a Pro subscription.
          </p>
        )}
      </div>
    </div>
  )
}
