import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import DestinationMap from "./DestinationMap.jsx";

describe("DestinationMap", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("geocodes the destination and renders an interactive map iframe with a marker", async () => {
    fetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        results: [{ name: "Hyderabad", latitude: 17.385, longitude: 78.4867 }],
      }),
    });

    render(<DestinationMap destination="Hyderabad" />);

    const iframe = await screen.findByTitle("Map of Hyderabad");
    expect(iframe).toBeInTheDocument();
    expect(iframe.getAttribute("src")).toContain("marker=17.385,78.4867");
    expect(iframe.className).toContain("w-full");
  });

  it("handles unknown destinations gracefully", async () => {
    fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ results: [] }),
    });

    render(<DestinationMap destination="AtlantisUnknownCity" />);

    expect(await screen.findByText("Map location could not be found for this destination.")).toBeInTheDocument();
  });

  it("handles geocoding network errors gracefully", async () => {
    fetch.mockRejectedValue(new Error("Network failure"));

    render(<DestinationMap destination="Goa" />);

    expect(await screen.findByText("Map location could not be found for this destination.")).toBeInTheDocument();
  });
});
