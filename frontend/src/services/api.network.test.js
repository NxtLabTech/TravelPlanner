import { afterEach, describe, expect, it, vi } from "vitest";
import { getTrips } from "./api.js";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("API network errors", () => {
  it("shows a friendly message when the network request fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("Failed to fetch"))
    );

    await expect(getTrips()).rejects.toThrow(
      "Cannot reach the server. Check your connection and try again."
    );
  });

  it("preserves error messages returned by the API", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        json: vi.fn().mockResolvedValue({ error: "Trip not found" }),
      })
    );

    await expect(getTrips()).rejects.toThrow("Trip not found");
  });
});