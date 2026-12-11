import { describe, expect, it } from "vitest";
import {
  buildActivitiesCsv,
  formatBudget,
  formatDate,
  slugifyTripName,
} from "./format.js";

describe("formatDate", () => {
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

describe("activities CSV", () => {
  it("exports a header-only CSV when the trip has no activities", () => {
    expect(buildActivitiesCsv([])).toBe(
      "\uFEFFActivity,Date,Time,Location,Notes"
    );
  });

  it("escapes CSV fields and preserves activity order", () => {
    const csv = buildActivitiesCsv([
      {
        title: 'Museum, "Art" & Cafe',
        date: "2026-11-10",
        time: "10:00",
        location: "New York",
        notes: "Line one\nLine two",
      },
    ]);

    expect(csv).toBe(
      "\uFEFFActivity,Date,Time,Location,Notes\r\n" +
      "\"Museum, \"\"Art\"\" & Cafe\",2026-11-10,10:00,New York,\"Line one\nLine two\""
    );
  });

  it("creates a safe filename slug", () => {
    expect(slugifyTripName("Paris Adventure 2025!")).toBe("paris-adventure-2025");
    expect(slugifyTripName("")).toBe("trip");
  });
});
