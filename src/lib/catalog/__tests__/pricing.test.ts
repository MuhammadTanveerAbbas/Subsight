import { describe, expect, it } from "vitest";

import { cheapestMonthly, compareRows, leadCount, monthlyPrice } from "../pricing";

describe("monthlyPrice", () => {
  it("normalizes a yearly plan to a month", () => {
    expect(monthlyPrice({ price: 120, currency: "USD", billing_period: "yearly" })).toBe(10);
  });
  it("keeps a monthly plan as is", () => {
    expect(monthlyPrice({ price: 9.99, currency: "USD", billing_period: "monthly" })).toBe(9.99);
  });
  it("treats free as zero", () => {
    expect(monthlyPrice({ price: 0, currency: "USD", billing_period: "free" })).toBe(0);
  });
  it("does not invent a monthly value for a one-time price", () => {
    expect(monthlyPrice({ price: 99, currency: "USD", billing_period: "one-time" })).toBeNull();
  });
  it("rejects negative and non-finite prices", () => {
    expect(monthlyPrice({ price: -1, currency: "USD", billing_period: "monthly" })).toBeNull();
    expect(monthlyPrice({ price: Number.NaN, currency: "USD", billing_period: "monthly" })).toBeNull();
  });
});

describe("cheapestMonthly", () => {
  it("picks the cheapest plan", () => {
    expect(
      cheapestMonthly([
        { price: 20, currency: "USD", billing_period: "monthly" },
        { price: 120, currency: "USD", billing_period: "yearly" },
      ]),
    ).toEqual({ amount: 10, currency: "USD" });
  });
  it("never mixes currencies", () => {
    const result = cheapestMonthly([
      { price: 5, currency: "EUR", billing_period: "monthly" },
      { price: 20, currency: "USD", billing_period: "monthly" },
    ]);
    expect(result?.currency).toBe("USD");
  });
  it("returns null when nothing is comparable", () => {
    expect(cheapestMonthly([{ price: 50, currency: "USD", billing_period: "one-time" }])).toBeNull();
  });
});

const base = {
  monthly: 10,
  currency: "USD",
  ratingAvg: 4.5,
  ratingCount: 5,
  stars: 100,
  planCount: 2,
};

describe("compareRows", () => {
  it("gives price to the cheaper tool", () => {
    const rows = compareRows([
      { ...base, id: "a", name: "A" },
      { ...base, id: "b", name: "B", monthly: 5 },
    ]);
    expect(rows.find((r) => r.criterion === "price")?.winnerId).toBe("b");
  });

  it("has no winner on a tie", () => {
    const rows = compareRows([
      { ...base, id: "a", name: "A" },
      { ...base, id: "b", name: "B" },
    ]);
    expect(rows.find((r) => r.criterion === "price")?.winnerId).toBeNull();
  });

  it("needs at least two rating votes to lead", () => {
    const oneVote = compareRows([
      { ...base, id: "a", name: "A", ratingCount: 1, ratingAvg: 5 },
      { ...base, id: "b", name: "B", ratingCount: 4, ratingAvg: 4 },
    ]);
    expect(oneVote.find((r) => r.criterion === "rating")?.winnerId).toBeNull();

    const realVotes = compareRows([
      { ...base, id: "a", name: "A", ratingCount: 2, ratingAvg: 5 },
      { ...base, id: "b", name: "B", ratingCount: 4, ratingAvg: 4 },
    ]);
    expect(realVotes.find((r) => r.criterion === "rating")?.winnerId).toBe("a");
  });

  it("has no winner when only one tool has data", () => {
    const rows = compareRows([
      { ...base, id: "a", name: "A", stars: null },
      { ...base, id: "b", name: "B", stars: 10 },
    ]);
    expect(rows.find((r) => r.criterion === "popularity")?.winnerId).toBeNull();
  });

  it("counts leads per tool", () => {
    const rows = compareRows([
      { ...base, id: "a", name: "A", monthly: 1, stars: 500 },
      { ...base, id: "b", name: "B", monthly: 9, stars: 5 },
    ]);
    expect(leadCount(rows, "a")).toBe(2);
  });
});
