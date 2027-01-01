import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { Toaster } from "@/components/ui/toaster";
import { LoadingProvider } from "@/contexts/loading-context";
import { AuthProvider } from "@/contexts/auth-context";
import { ThemeProvider } from "@/components/ThemeProvider";
import { ErrorBoundary } from "@/components/error-boundary";
import { SmoothScroll } from "@/components/smooth-scroll";
import { cn } from "@/lib/utils";
import {
  SITE_URL,
  SITE_NAME,
  SITE_DESCRIPTION,
  structuredDataGraph,
  serializeStructuredData,
} from "@/lib/seo";
import "lenis/dist/lenis.css";
import "./globals.css";

const structuredData = serializeStructuredData(structuredDataGraph());

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: {
    default: "Subsight - Subscription and Spending Tracker",
    template: "%s | Subsight",
  },
  description: SITE_DESCRIPTION,
  keywords: [
    "subscription tracker",
    "manage subscriptions",
    "recurring payments",
    "budgeting tool",
    "AI insights",
    "privacy-first",
    "free",
  ],
  authors: [{ name: "Muhammad Tanveer Abbas", url: "https://muhammadtanveerabbas.vercel.app" }],
  creator: "Muhammad Tanveer Abbas",
  publisher: "Muhammad Tanveer Abbas",
  category: "finance",
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml", sizes: "any" },
      {
        url: "/favicon.ico",
        type: "image/x-icon",
        sizes: "16x16 24x24 32x32 48x48",
      },
      { url: "/favicon-32x32.png", type: "image/png", sizes: "32x32" },
    ],
    shortcut: "/favicon.ico",
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-display",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-mono",
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={cn(inter.variable, jetbrainsMono.variable)}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: `try{var t=localStorage.getItem('subsight-theme');var d=t==='dark';document.documentElement.setAttribute('data-theme',d?'dark':'light');document.documentElement.classList.toggle('dark',d)}catch(e){document.documentElement.setAttribute('data-theme','light')}` }} />
        <meta name="theme-color" content="#16a34a" />
        <meta property="og:logo" content={`${SITE_URL}/images/logo.png`} />
        <link rel="alternate" type="text/plain" href="/llms.txt" title="LLM summary" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: structuredData }}
        />
      </head>
      <body className="font-body antialiased" suppressHydrationWarning>
        <ErrorBoundary>
          <AuthProvider>
            <LoadingProvider>
              <ThemeProvider><SmoothScroll>{children}</SmoothScroll></ThemeProvider>
            </LoadingProvider>
          </AuthProvider>
        </ErrorBoundary>
        <Toaster />
      </body>
    </html>
  );
}
