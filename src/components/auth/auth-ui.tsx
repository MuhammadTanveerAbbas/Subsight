"use client";

import {
  useId,
  useState,
  type ElementType,
  type ReactNode,
} from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  ChartNoAxesCombined,
  Eye,
  EyeOff,
  Moon,
  RefreshCw,
  Sparkles,
  Sun,
} from "lucide-react";
import { useTheme } from "@/components/ThemeProvider";

/* The project defines --font-display and --font-mono through next/font.
   These helpers keep every auth page on the same two families. */
const authDisplay = {
  fontFamily: "var(--font-display), system-ui, sans-serif",
} as const;
const authMono = {
  fontFamily: "var(--font-mono), ui-monospace, monospace",
} as const;

/** Theme switch floats at the top right of the form column. */
function AuthThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const nextTheme = theme === "dark" ? "light" : "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${nextTheme} theme`}
      title={`Switch to ${nextTheme} theme`}
      className="absolute right-4 top-4 z-50 flex h-8 w-8 items-center justify-center rounded-md transition-colors duration-150 hover:bg-[var(--surface2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--green-border)] sm:right-6 sm:top-6"
      style={{
        background: "transparent",
        border: "1px solid var(--border)",
        color: "var(--text2)",
      }}
    >
      {theme === "dark" ? <Sun size={16} strokeWidth={1.5} /> : <Moon size={16} strokeWidth={1.5} />}
    </button>
  );
}

const PANEL_POINTS = [
  {
    Icon: CalendarDays,
    title: "Every renewal on one calendar",
    body: "See what charges next, before it does.",
  },
  {
    Icon: ChartNoAxesCombined,
    title: "Your monthly spend, at a glance",
    body: "One total instead of a spreadsheet.",
  },
  {
    Icon: Sparkles,
    title: "AI summaries",
    body: "Plain answers about where your money goes.",
  },
] as const;

/** Brand column on desktop, a compact brand row on mobile, form on the right. */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div
      className="min-h-screen w-full lg:grid lg:grid-cols-2"
      style={{ background: "var(--bg)", color: "var(--text)" }}
    >
      <aside
        className="hidden border-r p-10 lg:flex lg:flex-col lg:justify-between xl:p-14"
        style={{ background: "#0a0a0a", borderColor: "var(--border)", color: "#ffffff" }}
        aria-label="About Subsight"
      >
        <Link href="/" className="inline-flex w-fit items-center gap-2.5" aria-label="Subsight home">
          <Image src="/images/logo.png" alt="" width={28} height={28} className="rounded-md" loading="eager" />
          <span className="text-[17px] font-medium">Subsight</span>
        </Link>

        <div className="max-w-[340px] py-10">
          <h2 className="text-[28px] font-medium leading-[1.12] tracking-[-0.02em] xl:text-[32px]">
            Every subscription. One clear view.
          </h2>
          <p className="mt-3 text-[13px] leading-relaxed" style={{ color: "rgba(255,255,255,0.6)" }}>
            Track renewals, monthly spend and cancellations without a spreadsheet.
          </p>
          <ul className="mt-8 space-y-4">
            {PANEL_POINTS.map(({ Icon, title, body }) => (
              <li key={title} className="flex gap-3.5">
                <span
                  className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md"
                  style={{ background: "rgba(255,255,255,0.06)", color: "#4ade80" }}
                >
                  <Icon size={16} strokeWidth={1.5} aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-[13px] font-medium">{title}</span>
                  <span className="mt-0.5 block text-[12px] leading-relaxed" style={{ color: "rgba(255,255,255,0.48)" }}>
                    {body}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-[11px]" style={{ color: "rgba(255,255,255,0.32)" }}>
          © 2026 Subsight
        </p>
      </aside>

      <main className="relative flex min-h-screen flex-col items-center justify-center px-4 py-14 sm:px-6 lg:min-h-0 lg:px-10">
        <AuthThemeToggle />
        <div className="w-full min-w-0 max-w-[380px]">
          <Link href="/" className="mb-8 inline-flex items-center gap-2 lg:hidden" aria-label="Subsight home">
            <Image src="/images/logo.png" alt="" width={26} height={26} className="rounded-md" loading="eager" />
            <span className="text-[16px] font-medium" style={authDisplay}>
              Subsight
            </span>
          </Link>
          {children}
        </div>
      </main>
    </div>
  );
}

/** One form column for every auth screen. The page itself is the surface. */
export function AuthCard({ children }: { children: ReactNode }) {
  return <div className="w-full">{children}</div>;
}

/** Left aligned title and helper line used above every form. */
export function FormHeading({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="mb-5">
      <h1
        className="text-[22px] font-medium leading-tight tracking-[-0.02em]"
        style={{ ...authDisplay, color: "var(--text)" }}
      >
        {title}
      </h1>
      <p className="mt-1.5 text-[12.5px] leading-relaxed" style={{ ...authDisplay, color: "var(--text2)" }}>
        {subtitle}
      </p>
    </div>
  );
}

type FieldProps = {
  label: string;
  type?: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  autoComplete?: string;
  inputMode?: "text" | "email" | "numeric";
};

/** Labelled input with inline error, focus ring and a working reveal toggle. */
export function AuthField({
  label,
  type = "text",
  placeholder,
  value,
  onChange,
  error,
  autoComplete,
  inputMode,
}: FieldProps) {
  const id = useId();
  const [show, setShow] = useState(false);
  const isPassword = type === "password";
  const errorId = `${id}-error`;

  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1.5 block text-[12px] font-medium"
        style={{ ...authDisplay, color: "var(--text2)" }}
      >
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={isPassword ? (show ? "text" : "password") : type}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          inputMode={inputMode}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="block w-full rounded-md px-2.5 py-2.5 text-[16px] transition-[border-color,box-shadow] duration-150 focus:outline-none sm:py-2 sm:text-[13.5px]"
          style={{
            ...authDisplay,
            paddingRight: isPassword ? 40 : 10,
            background: "var(--surface)",
            color: "var(--text)",
            border: `1px solid ${error ? "var(--red)" : "var(--border)"}`,
          }}
          onFocus={(e) => {
            const input = e.currentTarget;
            input.style.borderColor = error ? "var(--red)" : "var(--green)";
            input.style.boxShadow = error
              ? "0 0 0 2px var(--red-dim)"
              : "0 0 0 2px var(--green-border)";
          }}
          onBlur={(e) => {
            const input = e.currentTarget;
            input.style.borderColor = error ? "var(--red)" : "var(--border)";
            input.style.boxShadow = "none";
          }}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShow((value) => !value)}
            aria-label={show ? "Hide password" : "Show password"}
            aria-pressed={show}
            className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md sm:h-8 sm:w-8 transition-colors duration-150 hover:bg-[var(--surface2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--green-border)]"
            style={{ color: "var(--text3)" }}
          >
            {show ? <EyeOff size={16} strokeWidth={1.5} /> : <Eye size={16} strokeWidth={1.5} />}
          </button>
        )}
      </div>
      {error && (
        <p
          id={errorId}
          role="alert"
          className="mt-1 flex items-start gap-1.5 text-[11.5px] leading-snug"
          style={{ ...authDisplay, color: "var(--red)" }}
        >
          <AlertCircle size={14} strokeWidth={1.5} className="mt-px shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

const primaryButtonClass =
  "flex h-10 w-full items-center justify-center gap-2 rounded-md px-3 text-[13px] font-medium transition-colors duration-150 sm:h-9 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--green-border)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)]";

/** Shared primary button. Disabled only while work is in progress. */
export function PrimaryButton({
  onClick,
  type = "button",
  loading = false,
  disabled = false,
  children,
}: {
  onClick?: () => void;
  type?: "button" | "submit";
  loading?: boolean;
  disabled?: boolean;
  children: ReactNode;
}) {
  const inactive = loading || disabled;
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={inactive}
      className={primaryButtonClass}
      style={{
        ...authDisplay,
        background: "var(--green)",
        color: "#0a0a0a",
        cursor: inactive ? "not-allowed" : "pointer",
        opacity: inactive ? 0.6 : 1,
      }}
      onMouseEnter={(e) => {
        if (!inactive) e.currentTarget.style.background = "var(--green2)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = "var(--green)";
      }}
    >
      {loading ? <RefreshCw size={15} strokeWidth={1.5} className="animate-spin" /> : null}
      {children}
    </button>
  );
}

export function SubmitButton({
  label,
  loading,
  disabled,
  onClick,
}: {
  label: string;
  loading: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <PrimaryButton onClick={onClick} loading={loading} disabled={disabled}>
      {loading ? "Loading…" : label}
      {!loading && <ArrowRight size={15} strokeWidth={1.5} />}
    </PrimaryButton>
  );
}

function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  );
}

export function GoogleButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-10 w-full items-center justify-center gap-2 rounded-md border bg-transparent text-[12.5px] font-medium transition-colors duration-150 hover:bg-[var(--surface2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--green-border)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)]"
      style={{
        ...authDisplay,
        color: "var(--text)",
        borderColor: "var(--border)",
        cursor: "pointer",
      }}
    >
      <GoogleIcon /> Continue with Google
    </button>
  );
}

export function OrDivider() {
  return (
    <div className="flex items-center gap-3" aria-hidden="true">
      <div className="h-px flex-1" style={{ background: "var(--border)" }} />
      <span className="text-[11px]" style={{ ...authMono, color: "var(--text3)" }}>or</span>
      <div className="h-px flex-1" style={{ background: "var(--border)" }} />
    </div>
  );
}

export function ErrorBanner({ msg }: { msg: string }) {
  return (
    <div
      role="alert"
      className="mb-4 flex items-start gap-2 rounded-md p-2.5 text-[12px] leading-snug"
      style={{
        ...authDisplay,
        background: "var(--red-dim)",
        border: "1px solid color-mix(in srgb, var(--red) 27%, transparent)",
        color: "var(--red)",
      }}
    >
      <AlertCircle size={16} strokeWidth={1.5} className="mt-px shrink-0" />
      <span>{msg}</span>
    </div>
  );
}

/** Footer with a top rule, used on every auth page. */
export function AuthFooter({ children }: { children: ReactNode }) {
  return (
    <div
      className="mt-5 flex flex-col items-center gap-1.5 border-t pt-4"
      style={{ borderColor: "var(--border)" }}
    >
      {children}
    </div>
  );
}

/** Icon, title and message for success, verification and error states. */
export function StatusView({
  icon: Icon,
  title,
  description,
  tone = "success",
  children,
}: {
  icon: ElementType;
  title: string;
  description: ReactNode;
  tone?: "success" | "error";
  children?: ReactNode;
}) {
  const accent = tone === "error" ? "var(--red)" : "var(--green)";

  return (
    <div className="text-center">
      <div
        className="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-full"
        style={{
          background: tone === "error" ? "var(--red-dim)" : "var(--green-dim)",
          color: accent,
        }}
      >
        <Icon size={22} strokeWidth={1.5} aria-hidden="true" />
      </div>
      <h1
        className="text-[21px] font-medium leading-tight tracking-[-0.02em]"
        style={{ ...authDisplay, color: "var(--text)" }}
      >
        {title}
      </h1>
      <div
        className="mx-auto mt-1.5 max-w-[320px] text-[12.5px] leading-relaxed"
        style={{ ...authDisplay, color: "var(--text2)" }}
      >
        {description}
      </div>
      {children}
    </div>
  );
}

/** Primary action that is a link, used after a status view. */
export function PrimaryLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="mt-4 inline-flex h-9 items-center justify-center gap-1.5 rounded-md px-4 text-[12.5px] font-medium transition-colors duration-150 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--green-border)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)]"
      style={{ ...authDisplay, background: "var(--green)", color: "#0a0a0a" }}
    >
      {children}
    </Link>
  );
}

/** Legal line shared by every auth footer. */
export function AuthLegal({ prefix }: { prefix?: ReactNode }) {
  return (
    <p
      className="text-center text-[11px] leading-relaxed"
      style={{ ...authDisplay, color: "var(--text3)" }}
    >
      {prefix && <span className="block">{prefix}</span>}
      <span className="block">
        <Link href="/privacy" className="underline underline-offset-2 hover:text-[var(--text2)]">Privacy</Link>
        {" · "}
        <Link href="/terms" className="underline underline-offset-2 hover:text-[var(--text2)]">Terms</Link>
        {" · © 2026 Subsight"}
      </span>
    </p>
  );
}
