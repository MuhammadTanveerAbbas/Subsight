import { 
  Film, 
  Music, 
  Tv, 
  Briefcase, 
  Gamepad2, 
  ShoppingCart, 
  Heart, 
  HelpCircle, 
  Laptop, 
  Clapperboard, 
  Book, 
  Newspaper,
  BookOpen,
  BrainCircuit,
  Building,
  Cloud,
  Code,
  Dumbbell,
  Globe,
  GraduationCap,
  Home,
  MonitorPlay,
  Podcast,
  Rocket,
  Server,
  Shield,
  Smartphone,
  Store,
  Utensils,
  Wifi,
  Zap,
} from "lucide-react";

export const BILLING_CYCLES = ["daily", "weekly", "monthly", "quarterly", "annually", "one-time"] as const;

export const BILLING_CYCLE_LABELS: Record<string, string> = {
  daily: "Daily",
  weekly: "Weekly",
  monthly: "Monthly",
  quarterly: "Quarterly",
  annually: "Annually",
  "one-time": "One-time",
};
export type BillingCycle = (typeof BILLING_CYCLES)[number];

export const CURRENCIES = ["USD", "EUR", "GBP", "JPY", "CAD", "AUD"] as const;
export type Currency = (typeof CURRENCIES)[number];

// Kept for backwards compatibility for existing subscriptions
export const CATEGORY_ICONS: Record<string, React.ElementType> = {
  entertainment: Clapperboard,
  music: Music,
  streaming: Tv,
  software: Laptop,
  gaming: Gamepad2,
  shopping: ShoppingCart,
  health: Heart,
  business: Briefcase,
  finance: Book,
  news: Newspaper,
  bookOpen: BookOpen,
  brain: BrainCircuit,
  building: Building,
  cloud: Cloud,
  code: Code,
  fitness: Dumbbell,
  domain: Globe,
  education: GraduationCap,
  home: Home,
  monitorPlay: MonitorPlay,
  podcast: Podcast,
  startup: Rocket,
  hosting: Server,
  security: Shield,
  mobile: Smartphone,
  ecommerce: Store,
  food: Utensils,
  internet: Wifi,
  utilities: Zap,
  default: HelpCircle,
};

const ICON_CATEGORIES: Record<string, Record<string, React.ElementType>> = {
  "Entertainment": {
    streaming: Tv,
    music: Music,
    gaming: Gamepad2,
    movies: Film,
    podcast: Podcast,
    news: Newspaper,
    books: BookOpen,
    video: MonitorPlay,
  },
  "Productivity & Software": {
    software: Laptop,
    code: Code,
    cloud: Cloud,
    hosting: Server,
    security: Shield,
    ai: BrainCircuit,
  },
  "Finance & Business": {
    business: Briefcase,
    finance: Book,
    startup: Rocket,
    company: Building,
    ecommerce: Store,
  },
  "Lifestyle & Health": {
    health: Heart,
    fitness: Dumbbell,
    shopping: ShoppingCart,
    food: Utensils,
    education: GraduationCap,
    home: Home,
    internet: Wifi,
    mobile: Smartphone,
    utilities: Zap,
    domain: Globe,
  },
  "Other": {
    default: HelpCircle,
  }
};


export interface Subscription {
  id: string;
  name: string;
  provider: string;
  category: string;
  icon: keyof typeof CATEGORY_ICONS;
  startDate: string; // ISO string for date
  billingCycle: BillingCycle;
  amount: number;
  currency: Currency;
  notes: string;
  activeStatus: boolean;
  autoRenew: boolean;
  reminderEnabled?: boolean;
  reminderDaysBefore?: 1 | 3 | 7 | 14;
  nextRenewalDate?: string | null; // ISO date (YYYY-MM-DD) or null
  lastReminderSent?: string | null;
  cancelByDate?: string | null;
  cancelState?: "none" | "planned" | "canceled";
  usageCount?: number;
  lastUsed?: string;
}

export interface SpendingGoal {
  id: string;
  type: 'monthly' | 'annual';
  amount: number;
  currency: Currency;
  category?: string;
}

export interface CustomCategory {
  id: string;
  name: string;
  color: string;
  icon: string;
}

interface CurrencyRate {
  [key: string]: number;
}

type SubscriptionFormData = Omit<Subscription, "id">;

/* ── Vault (personal expense tracker) ─────────────────────────────────── */

export const VAULT_CATEGORIES = [
  "Housing", "Food", "Transport", "Shopping", "Health", "Entertainment",
  "Travel", "Education", "Utilities", "Other",
] as const;
export type VaultCategory = (typeof VAULT_CATEGORIES)[number];

// One accent leads; every other category is a neutral step of the ramp.
export const VAULT_CATEGORY_COLORS: Record<string, string> = {
  Housing: "#6b7280",
  Food: "#9ca3af",
  Transport: "#4b5563",
  Shopping: "#d1d5db",
  Health: "#374151",
  Entertainment: "#e5e7eb",
  Travel: "#1f2937",
  Education: "#22c55e",
  Utilities: "#64748b",
  Other: "#6b7280",
};

export interface VaultItem {
  id: string;
  name: string;
  category: string;
  amount: number;
  currency: string;
  purchaseDate: string;
  notes: string;
  createdAt: string;
}

export interface VaultSettings {
  monthlyBudget: number;
  currency: string;
}

export type VaultTab = "items" | "analytics" | "settings";
