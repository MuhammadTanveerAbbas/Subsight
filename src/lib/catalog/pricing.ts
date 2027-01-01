export type BillingPeriod = "monthly" | "yearly" | "one-time" | "free";

export type PlanLike = {
  price: number;
  currency: string;
  billing_period: BillingPeriod;
};

/** A one-time price has no honest monthly equivalent. */
export function monthlyPrice(plan: PlanLike): number | null {
  if (!Number.isFinite(plan.price) || plan.price < 0) return null;
  switch (plan.billing_period) {
    case "free":
      return 0;
    case "monthly":
      return round2(plan.price);
    case "yearly":
      return round2(plan.price / 12);
    default:
      return null;
  }
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Cheapest comparable monthly price, per currency.
 * Currencies are never mixed, so no exchange rate is invented.
 */
export function cheapestMonthly(
  plans: PlanLike[],
): { amount: number; currency: string } | null {
  const byCurrency = new Map<string, number>();
  for (const plan of plans) {
    const monthly = monthlyPrice(plan);
    if (monthly === null) continue;
    const current = byCurrency.get(plan.currency);
    if (current === undefined || monthly < current) {
      byCurrency.set(plan.currency, monthly);
    }
  }
  if (byCurrency.size === 0) return null;
  const currency = byCurrency.has("USD") ? "USD" : [...byCurrency.keys()].sort()[0]!;
  return { amount: byCurrency.get(currency)!, currency };
}

export type CompareItem = {
  id: string;
  name: string;
  monthly: number | null;
  currency: string | null;
  ratingAvg: number | null;
  ratingCount: number;
  stars: number | null;
  planCount: number;
};

type CompareCriteria = "price" | "rating" | "popularity" | "plans";

export type CompareRow = {
  criterion: CompareCriteria;
  label: string;
  /** Lowest price wins. Every other criterion is highest wins. */
  direction: "lower" | "higher";
  winnerId: string | null;
  values: Record<string, number | null>;
};

const CRITERIA: Array<{
  criterion: CompareCriteria;
  label: string;
  direction: "lower" | "higher";
  read: (item: CompareItem) => number | null;
}> = [
  { criterion: "price", label: "Monthly price", direction: "lower", read: (i) => i.monthly },
  {
    criterion: "rating",
    label: "User rating",
    direction: "higher",
    // A single 5-star vote is not a winner. Require real evidence.
    read: (i) => (i.ratingCount >= 2 ? i.ratingAvg : null),
  },
  { criterion: "popularity", label: "GitHub stars", direction: "higher", read: (i) => i.stars },
  { criterion: "plans", label: "Plan options", direction: "higher", read: (i) => i.planCount },
];

/** One winner per criterion. A criterion with no data has no winner. */
export function compareRows(items: CompareItem[]): CompareRow[] {
  return CRITERIA.map(({ criterion, label, direction, read }) => {
    const values: Record<string, number | null> = {};
    for (const item of items) values[item.id] = read(item);

    const known = items
      .map((item) => ({ id: item.id, value: values[item.id] }))
      .filter((entry): entry is { id: string; value: number } => entry.value !== null);

    let winnerId: string | null = null;
    if (known.length > 1) {
      const best = known.reduce((a, b) =>
        direction === "lower" ? (b.value < a.value ? b : a) : (b.value > a.value ? b : a),
      );
      const tied = known.filter((entry) => entry.value === best.value);
      // A tie is not a win.
      winnerId = tied.length === 1 ? best.id : null;
    }
    return { criterion, label, direction, winnerId, values };
  });
}

export function leadCount(rows: CompareRow[], id: string): number {
  return rows.filter((row) => row.winnerId === id).length;
}
