import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  LayoutDashboard,
  CalendarDays,
  Bell,
  Sparkles,
  ShieldCheck,
  Download,
  Database,
  Code2,
  ArrowRight,
} from "lucide-react";
import { pageMetadata, AUTHOR_NAME, AUTHOR_URL, GITHUB_URL } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "About",
  description:
    "Subsight is a free, open source subscription and spending tracker. Learn what it does, who it is for, how it works, where your data lives and who built it.",
  path: "/about",
});

const CAPABILITIES = [
  {
    icon: LayoutDashboard,
    color: "text-icon-blue",
    title: "One dashboard for every recurring charge",
    body: "See monthly spend, active subscriptions, annual total and upcoming renewals in one view.",
  },
  {
    icon: CalendarDays,
    color: "text-icon-teal",
    title: "Renewal calendar and forecasts",
    body: "A month grid of upcoming charges, a plan view that combines subscriptions and vault spending, and simulation switches to preview changes before you cancel.",
  },
  {
    icon: Bell,
    color: "text-icon-orange",
    title: "Email reminders before charges",
    body: "Set a cancellation deadline and get an email 1, 3, 7 or 14 days before a renewal or cancel-by date when SMTP is configured.",
  },
  {
    icon: Sparkles,
    color: "text-icon-amber",
    title: "AI auto-fill and spending summary",
    body: "Type a service name to fill in price, category and billing cycle, or generate a plain-English summary of your spending. Requires a Groq API key.",
  },
  {
    icon: Download,
    color: "text-icon-green",
    title: "Your data, your format",
    body: "Export subscriptions and vault items as JSON, CSV or PDF and subscriptions as ICS, and import a Wallos JSON backup with a preview before saving.",
  },
  {
    icon: Database,
    color: "text-icon-sky",
    title: "Software catalog from open sources",
    body: "Discover and compare tools imported from npm, PyPI, crates.io, GitHub, Wikidata and Hacker News, with official links and one-click add.",
  },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-4">
          <Link href="/" className="flex items-center gap-2.5">
            <Image
              src="/images/logo.png"
              className="brand-mark"
              alt="Subsight"
              width={30}
              height={30}
              style={{ borderRadius: 8, display: "block" }}
            />
            <span className="font-headline text-[17px] font-medium">Subsight</span>
          </Link>
          <nav aria-label="Main" className="flex items-center gap-4 text-sm">
            <Link href="/pricing" className="text-muted-foreground hover:text-foreground">
              Pricing
            </Link>
            <Link
              href="/sign-up"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-primary px-4 font-medium text-primary-foreground hover:bg-primary/90"
            >
              Get started <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-5 py-16 sm:py-24">
        <p className="font-mono text-xs uppercase tracking-wide text-muted-foreground">About</p>
        <h1 className="mt-3 font-headline text-4xl font-medium leading-tight sm:text-5xl">
          About Subsight
        </h1>
        <p className="mt-5 text-base leading-7 text-muted-foreground">
          Subsight is a free, open source subscription tracker for people who want one view of
          recurring charges and personal spending. It runs on Next.js and stores your data in your
          own Supabase project, so you control the database.
        </p>

        <section className="mt-14" aria-labelledby="what">
          <h2 id="what" className="font-headline text-2xl font-medium">
            What Subsight does
          </h2>
          <p className="mt-2 text-sm leading-7 text-muted-foreground">
            Subsight records subscriptions and one-off spending, then turns them into forecasts,
            reminders and exports. Every feature is available to every user at no cost.
          </p>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2">
            {CAPABILITIES.map(({ icon: Icon, color, title, body }) => (
              <li key={title} className="rounded-xl border border-border bg-card p-5">
                <Icon className={`h-5 w-5 ${color}`} strokeWidth={1.75} aria-hidden="true" />
                <h3 className="mt-3 font-headline text-[15px] font-medium">{title}</h3>
                <p className="mt-1.5 text-[13px] leading-6 text-muted-foreground">{body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-14" aria-labelledby="who">
          <h2 id="who" className="font-headline text-2xl font-medium">
            Who is it for
          </h2>
          <p className="mt-2 text-sm leading-7 text-muted-foreground">
            Subsight is for anyone who pays for several services each month and wants to know what
            renews next, what can be cancelled, and what the total really is. It also suits people
            who prefer to self-host and keep their financial data in their own database.
          </p>
        </section>

        <section className="mt-14" aria-labelledby="how">
          <h2 id="how" className="font-headline text-2xl font-medium">
            How it works
          </h2>
          <ol className="mt-4 space-y-3 text-sm leading-7 text-muted-foreground">
            <li>
              <strong className="text-foreground">1. Create an account.</strong> Sign up with email
              and password or Google OAuth through Supabase Auth.
            </li>
            <li>
              <strong className="text-foreground">2. Add what you pay for.</strong> Enter
              subscriptions manually, or type a name and let AI auto-fill suggest details.
            </li>
            <li>
              <strong className="text-foreground">3. Track and act.</strong> Follow the dashboard,
              renewal calendar and plan view, export a copy, or plan a cancellation and receive an
              email reminder before the deadline.
            </li>
          </ol>
        </section>

        <section className="mt-14" aria-labelledby="price">
          <h2 id="price" className="font-headline text-2xl font-medium">
            Price
          </h2>
          <p className="mt-2 text-sm leading-7 text-muted-foreground">
            Subsight is free. Subsight Pro is an optional supporter plan at $9 per month after a
            7-day free trial. Pro adds a badge and funds development. It does not unlock or gate any
            feature. See the{" "}
            <Link href="/pricing" className="text-primary underline underline-offset-4">
              pricing page
            </Link>{" "}
            for the full list.
          </p>
        </section>

        <section className="mt-14" aria-labelledby="privacy">
          <h2 id="privacy" className="flex items-center gap-2 font-headline text-2xl font-medium">
            <ShieldCheck className="h-5 w-5 text-icon-teal" strokeWidth={1.75} aria-hidden="true" />
            Data and privacy
          </h2>
          <p className="mt-2 text-sm leading-7 text-muted-foreground">
            Account and subscription data lives in Supabase with Row Level Security so each user can
            only read and write their own rows. Billing fields are updated only by the signed Stripe
            webhook using a server-side service role key. The app is MIT licensed and can be
            self-hosted. Read the{" "}
            <Link href="/privacy" className="text-primary underline underline-offset-4">
              privacy policy
            </Link>{" "}
            for which services it contacts.
          </p>
        </section>

        <section className="mt-14" aria-labelledby="author">
          <h2 id="author" className="font-headline text-2xl font-medium">
            Who built it
          </h2>
          <p className="mt-2 text-sm leading-7 text-muted-foreground">
            Subsight is designed and built by{" "}
            <a
              href={AUTHOR_URL}
              className="text-primary underline underline-offset-4"
              target="_blank"
              rel="noopener"
            >
              {AUTHOR_NAME}
            </a>
            . The source code is public on{" "}
            <a
              href={GITHUB_URL}
              className="inline-flex items-center gap-1 text-primary underline underline-offset-4"
              target="_blank"
              rel="noopener"
            >
              <Code2 className="h-3.5 w-3.5" aria-hidden="true" /> GitHub
            </a>
            .
          </p>
          <p className="mt-4 text-sm leading-7 text-muted-foreground">
            Questions, bug reports and feature requests are welcome on{" "}
            <a
              href={`${GITHUB_URL}/issues`}
              className="inline-flex items-center gap-1 text-primary underline underline-offset-4"
              target="_blank"
              rel="noopener"
            >
              <Code2 className="h-3.5 w-3.5" aria-hidden="true" /> GitHub Issues
            </a>
            .
          </p>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-3 px-5 py-6 text-xs text-muted-foreground sm:flex-row">
          <p>© 2026 Subsight · MIT License</p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link href="/" className="hover:text-foreground">Home</Link>
            <Link href="/pricing" className="hover:text-foreground">Pricing</Link>
            <Link href="/privacy" className="hover:text-foreground">Privacy</Link>
            <Link href="/terms" className="hover:text-foreground">Terms</Link>
            <a
              href="https://muhammadtanveerabbas.vercel.app/"
              target="_blank"
              rel="noopener"
              className="font-medium text-foreground underline underline-offset-4"
            >
              Built by Tanveer
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
