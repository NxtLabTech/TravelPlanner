import { afterEach, expect, it, vi } from "vitest";
import { deleteTrip } from "./api";

afterEach(() => vi.unstubAllGlobals());

it("shows a clear message when deleting a trip fails", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
    ok: false,
    json: () => Promise.reject(new Error("no body")),
  }));

  await expect(deleteTrip(1)).rejects.toThrow("Could not delete the trip. Please try again.");
});
