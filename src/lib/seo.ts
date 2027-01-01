export const SITE_URL = "https://subsight-tracker.vercel.app";
export const SITE_NAME = "Subsight";
export const AUTHOR_NAME = "Muhammad Tanveer Abbas";
export const AUTHOR_URL = "https://muhammadtanveerabbas.vercel.app";
export const GITHUB_URL = "https://github.com/MuhammadTanveerAbbas/Subsight-Tracker";

/** Seven word description used across metadata, social card and README. */
const SITE_TAGLINE = "Track every subscription and personal expense together";

export const SITE_DESCRIPTION =
  "Subsight tracks recurring subscriptions and personal spending in one place, with a renewal calendar, spending forecasts and AI insights. Free and open source.";

const PERSON_ID = `${SITE_URL}/#person`;
const WEBSITE_ID = `${SITE_URL}/#website`;
const APP_ID = `${SITE_URL}/#app`;

export function pageMetadata({
  title,
  description,
  path,
  noindex = false,
}: {
  title: string;
  description: string;
  path: string;
  noindex?: boolean;
}): import("next").Metadata {
  const url = path === "/" ? SITE_URL : `${SITE_URL}${path}`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      locale: "en_US",
      url,
      siteName: SITE_NAME,
      title,
      description,
    },
    twitter: {
      card: "summary_large_image",
      site: "@m_tanveerabbas",
      creator: "@m_tanveerabbas",
      title,
      description,
    },
    ...(noindex
      ? { robots: { index: false, follow: false, googleBot: { index: false, follow: false } } }
      : {}),
  };
}

export function structuredDataGraph() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": WEBSITE_ID,
        url: SITE_URL,
        name: SITE_NAME,
        description: SITE_TAGLINE,
        inLanguage: "en",
        publisher: { "@id": PERSON_ID },
      },
      {
        "@type": "Person",
        "@id": PERSON_ID,
        name: AUTHOR_NAME,
        url: AUTHOR_URL,
        sameAs: [
          GITHUB_URL,
          "https://github.com/muhammadtanveerabbas",
          "https://x.com/m_tanveerabbas",
          "https://linkedin.com/in/muhammadtanveerabbas",
        ],
      },
      {
        "@type": "SoftwareApplication",
        "@id": APP_ID,
        name: SITE_NAME,
        description: SITE_DESCRIPTION,
        url: SITE_URL,
        applicationCategory: "FinanceApplication",
        operatingSystem: "Web",
        isAccessibleForFree: true,
        image: `${SITE_URL}/opengraph-image.png`,
        author: { "@id": PERSON_ID },
        publisher: { "@id": PERSON_ID },
        offers: [
          {
            "@type": "Offer",
            name: "Free",
            price: "0",
            priceCurrency: "USD",
            description: "Every feature is available to every user at no cost.",
          },
          {
            "@type": "Offer",
            name: "Subsight Pro",
            price: "9",
            priceCurrency: "USD",
            description: "Optional supporter plan with a 7-day free trial and a Pro badge.",
          },
        ],
        featureList: [
          "Subscription tracking",
          "Renewal calendar and email reminders",
          "Spending forecast and simulation mode",
          "Analytics and export to JSON, CSV, PDF and ICS",
          "AI auto-fill and spending summary",
          "Custom categories and multi-currency support",
          "Self-hostable with Supabase Row Level Security",
        ],
      },
    ],
  };
}

export function serializeStructuredData(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
