import { describe, expect, it } from "vitest";
import { calculateEndTime, formatBudget, formatDate, formatDuration } from "./format.js";

describe("formatDate", () => {
  it("formats an ISO date without shifting the day", () => {
    expect(formatDate("2026-11-10")).toBe("10 Nov 2026");
    expect(formatDate("2026-01-01")).toBe("1 Jan 2026");
  });
});

describe("formatDuration", () => {
  it("formats minutes as hours and minutes", () => {
    expect(formatDuration(120)).toBe("2 hours");
    expect(formatDuration(60)).toBe("1 hour");
    expect(formatDuration(90)).toBe("1 hour 30 minutes");
    expect(formatDuration(45)).toBe("45 minutes");
    expect(formatDuration(61)).toBe("1 hour 1 minute");
  });

  it("returns an empty string for non-positive or non-integer durations", () => {
    expect(formatDuration(0)).toBe("");
    expect(formatDuration(null)).toBe("");
    expect(formatDuration(undefined)).toBe("");
    expect(formatDuration(-30)).toBe("");
    expect(formatDuration(1.5)).toBe("");
  });
});

describe("calculateEndTime", () => {
  it("calculates same-day end time", () => {
    expect(calculateEndTime("2026-11-10", "10:00", 120)).toEqual({
      endTime: "12:00",
      endDate: "2026-11-10",
    });
  });

  it("wraps across midnight cleanly", () => {
    expect(calculateEndTime("2026-11-10", "23:00", 120)).toEqual({
      endTime: "01:00",
      endDate: "2026-11-11",
    });
  });

  it("returns nulls when start time or duration is missing", () => {
    expect(calculateEndTime("2026-11-10", "", 120)).toEqual({ endTime: null, endDate: null });
    expect(calculateEndTime("2026-11-10", "10:00", null)).toEqual({ endTime: null, endDate: null });
  });
});

describe("formatBudget", () => {
  it("adds the currency symbol and digit grouping", () => {
    expect(formatBudget(20000)).toBe("₹20,000");
    expect(formatBudget(0)).toBe("₹0");
  });
});
