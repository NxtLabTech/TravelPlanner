import { describe, expect, it } from "vitest";
import { formatBudget, formatDate } from "./format.js";

describe("formatDate", () => {
  it.each([
    ["0001-01-01", "1 Jan 1"],
    ["0004-02-29", "29 Feb 4"],
    ["0099-12-31", "31 Dec 99"],
    ["0100-01-01", "1 Jan 100"],
    ["2000-02-29", "29 Feb 2000"],
    ["2024-02-29", "29 Feb 2024"],
  ])("formats %s using its original calendar year", (date, expected) => {
    expect(formatDate(date)).toBe(expected);
  });

  it("formats an ISO date without shifting the day", () => {
    expect(formatDate("2026-11-10")).toBe("10 Nov 2026");
    expect(formatDate("2026-01-01")).toBe("1 Jan 2026");
  });
});

describe("formatBudget", () => {
  it("adds the currency symbol and digit grouping", () => {
    expect(formatBudget(20000)).toBe("₹20,000");
    expect(formatBudget(0)).toBe("₹0");
  });
});
