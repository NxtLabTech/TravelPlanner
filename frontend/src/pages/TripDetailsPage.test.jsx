import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import TripDetailsPage from "./TripDetailsPage.jsx";
import { getActivities, getTrip } from "../services/api.js";

vi.mock("../services/api.js");

function renderDetails(initialEntry = "/trips/1") {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/trips/:id" element={<TripDetailsPage />} />
      </Routes>
    </MemoryRouter>
  );
}

describe("TripDetailsPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("displays the trip timezone", async () => {
    getTrip.mockResolvedValue({
      id: 1,
      name: "NYC Trip",
      destination: "New York",
      start_date: "2026-11-10",
      end_date: "2026-11-14",
      budget: 20000,
      timezone: "America/New_York",
      status: "upcoming",
      description: "",
    });
    getActivities.mockResolvedValue([]);

    renderDetails();

    expect(await screen.findByText("NYC Trip")).toBeInTheDocument();
    expect(screen.getByText("Timezone")).toBeInTheDocument();
    expect(screen.getByText("America/New_York")).toBeInTheDocument();
  });

  it("falls back to UTC when trip timezone is missing", async () => {
    getTrip.mockResolvedValue({
      id: 1,
      name: "Goa Trip",
      destination: "Goa",
      start_date: "2026-11-10",
      end_date: "2026-11-14",
      budget: 20000,
      status: "upcoming",
      description: "",
    });
    getActivities.mockResolvedValue([]);

    renderDetails();

    expect(await screen.findByText("Goa Trip")).toBeInTheDocument();
    expect(screen.getByText("UTC")).toBeInTheDocument();
  });
});
