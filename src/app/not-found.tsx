import type { Metadata } from "next";
import Link from "next/link";
import { Ghost, Home, ArrowRight } from "lucide-react";

export const metadata: Metadata = {
  title: "Page not found",
  description: "The page you are looking for does not exist or may have moved.",
};

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 bg-background px-5 text-foreground">
      <div className="flex items-center justify-center rounded-2xl border border-border bg-card p-6">
        <Ghost className="h-14 w-14 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
      </div>

      <div className="flex flex-col items-center gap-2 text-center">
        <p className="font-mono text-6xl font-medium leading-none text-foreground">404</p>
        <h1 className="font-headline text-lg font-medium">Page not found</h1>
        <p className="max-w-sm text-sm leading-6 text-muted-foreground">
          The page you are looking for does not exist or may have moved.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          <Home className="h-4 w-4" aria-hidden="true" />
          Go home
        </Link>
        <Link
          href="/pricing"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border bg-card px-5 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
        >
          View pricing
          <ArrowRight className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
        </Link>
      </div>
    </main>
  );
}
