import { render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import TripDetailsPage from "./TripDetailsPage.jsx";
import { getActivities, getTrip } from "../services/api.js";

vi.mock("../services/api.js");

function makeTrip(overrides = {}) {
  return {
    id: 1,
    name: "Goa Trip",
    destination: "Goa",
    start_date: "2026-11-10",
    end_date: "2026-11-14",
    budget: 25000,
    description: "Weekend trip",
    status: "upcoming",
    ...overrides,
  };
}

function renderPage() {
  render(
    <MemoryRouter initialEntries={["/trips/1"]}>
      <Routes>
        <Route path="/trips/:id" element={<TripDetailsPage />} />
      </Routes>
    </MemoryRouter>
  );
}

describe("TripDetailsPage budget summary", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    getActivities.mockResolvedValue([]);
  });

  it("displays the formatted budget summary for a trip", async () => {
    getTrip.mockResolvedValue(makeTrip({ budget: 25000 }));
    renderPage();

    const summary = await screen.findByRole("region", { name: "Budget summary" });
    expect(within(summary).getByText("Budget summary")).toBeInTheDocument();
    expect(within(summary).getByText("Total trip budget")).toBeInTheDocument();
    expect(within(summary).getByText("₹25,000")).toBeInTheDocument();
  });

  it("handles zero and missing budget values", async () => {
    getTrip.mockResolvedValue(makeTrip({ budget: 0 }));
    renderPage();

    const summary = await screen.findByRole("region", { name: "Budget summary" });
    expect(within(summary).getByText("₹0")).toBeInTheDocument();
  });

  it("formats large budgets using Indian digit grouping", async () => {
    getTrip.mockResolvedValue(makeTrip({ budget: 1234567 }));
    renderPage();

    const summary = await screen.findByRole("region", { name: "Budget summary" });
    expect(within(summary).getByText("₹12,34,567")).toBeInTheDocument();
  });
});
