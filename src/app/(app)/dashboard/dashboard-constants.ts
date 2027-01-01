import { DARK as DARK_THEME, LIGHT as LIGHT_THEME } from "@/app/(marketing)/marketing-constants";

export const DARK = { ...DARK_THEME, navBg: "rgba(12,12,12,0.95)" } as const;
export const LIGHT = { ...LIGHT_THEME, navBg: "rgba(240,240,238,0.95)" } as const;

export type T = typeof DARK | typeof LIGHT;
export type { TK, SubStatus, Sub } from "./dashboard-types";

import {
  LayoutDashboard, CreditCard, Sparkles, Download,
  Settings, User, Plus, Wallet, ChartNoAxesCombined, CalendarDays,
  Compass, History, Receipt,
} from "lucide-react";

export interface NavItem {
  id: string;
  label: string;
  Icon: React.ElementType;
  color: string;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

/* Sidebar is split into named categories. Each group gets its own header
   when expanded and a divider when collapsed. */
export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Dashboard",
    items: [
      { id: "overview",      label: "Overview",         Icon: LayoutDashboard, color: "text-muted-foreground" },
      { id: "plan",          label: "Plan",             Icon: ChartNoAxesCombined, color: "text-muted-foreground" },
      { id: "calendar",      label: "Calendar",         Icon: CalendarDays, color: "text-muted-foreground" },
    ],
  },
  {
    label: "Catalog",
    items: [
      { id: "discover", label: "Discover", Icon: Compass, color: "text-muted-foreground" },
      { id: "updates",  label: "Updates",  Icon: History, color: "text-muted-foreground" },
    ],
  },
  {
    label: "Subscriptions",
    items: [
      { id: "subscriptions", label: "All Subscriptions", Icon: CreditCard, color: "text-muted-foreground" },
      { id: "add",           label: "Add New",           Icon: Plus, color: "text-muted-foreground" },
    ],
  },
  {
    label: "Tools",
    items: [
      { id: "ai-summary",    label: "AI Summary",       Icon: Sparkles, color: "text-muted-foreground" },
      { id: "vault",         label: "Vault",            Icon: Wallet, color: "text-muted-foreground" },
      { id: "export",        label: "Export",           Icon: Download, color: "text-muted-foreground" },
    ],
  },
];

export const NAV_BOTTOM: NavItem[] = [
  { id: "billing",  label: "Billing",  Icon: Receipt, color: "text-muted-foreground" },
  { id: "settings", label: "Settings", Icon: Settings, color: "text-muted-foreground" },
  { id: "profile",  label: "Profile",  Icon: User, color: "text-muted-foreground" },
];

export const NAV_ALL: NavItem[] = [
  ...NAV_GROUPS.flatMap((g) => g.items),
  ...NAV_BOTTOM,
];

export const MOBILE_MORE_IDS = [
  "discover", "updates", "plan", "calendar", "ai-summary", "export", "billing", "settings", "profile",
] as const;
