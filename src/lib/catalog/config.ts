/**
 * Keyless source targets. Each name is a real package, repository or search
 * that a public API answers. Keep the run small: GitHub allows 60 requests
 * per hour without a token.
 */
export const CATALOG_TARGETS = {
  npm: ["next", "react", "stripe", "tailwindcss", "supabase", "zustand"],
  pypi: ["fastapi", "django", "pandas"],
  crates: ["serde", "tokio"],
  github: ["vercel/next.js", "supabase/supabase", "shadcn-ui/ui"],
  wikidata: ["Notion", "Figma", "Slack"],
  hackernews: ["subscription tracker"],
} as const;

/** Hard cap on rows handled by one sync run. */
export const SYNC_LIMIT = 40;
