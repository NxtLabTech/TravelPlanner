import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import TripsPage from "./TripsPage.jsx";
import { getTrips } from "../services/api.js";

vi.mock("../services/api.js");

const goaTrip = {
  id: 1,
  name: "Goa Trip",
  destination: "Goa",
  start_date: "2026-11-10",
  end_date: "2026-11-14",
  budget: 20000,
  status: "upcoming",
};

/** Build the paginated envelope the API now returns. */
function makeEnvelope(trips, { page = 1, limit = 10, total } = {}) {
  const t = total ?? trips.length;
  return {
    trips,
    page,
    limit,
    total: t,
    total_pages: Math.max(1, Math.ceil(t / limit)),
  };
}

function renderPage() {
  render(
    <MemoryRouter>
      <TripsPage />
    </MemoryRouter>
  );
}

describe("TripsPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  // ---------------------------------------------------------------------------
  // Existing behaviour
  // ---------------------------------------------------------------------------

  it("lists trips with their details", async () => {
    getTrips.mockResolvedValue(makeEnvelope([goaTrip]));
    renderPage();

    expect(await screen.findByText("Goa Trip")).toBeInTheDocument();
    expect(screen.getByText("₹20,000")).toBeInTheDocument();
    expect(screen.getByText("upcoming")).toBeInTheDocument();
  });

  it("shows a message when no trips are found", async () => {
    getTrips.mockResolvedValue(makeEnvelope([]));
    renderPage();
    expect(await screen.findByText("No trips found.")).toBeInTheDocument();
  });

  it("shows the error when loading fails", async () => {
    getTrips.mockRejectedValue(new Error("Database error"));
    renderPage();
    expect(await screen.findByText("Database error")).toBeInTheDocument();
  });

  it("asks the API for matching trips when searching and filtering", async () => {
    getTrips.mockResolvedValue(makeEnvelope([]));
    renderPage();

    await userEvent.type(screen.getByLabelText("Search trips"), "goa");
    await userEvent.selectOptions(screen.getByLabelText("Filter by status"), "ongoing");

    await waitFor(() =>
      expect(getTrips).toHaveBeenLastCalledWith(
        expect.objectContaining({ search: "goa", status: "ongoing" })
      )
    );
  });

  // ---------------------------------------------------------------------------
  // Pagination controls
  // ---------------------------------------------------------------------------

  it("shows Page 1 of N and trip count", async () => {
    getTrips.mockResolvedValue(makeEnvelope([goaTrip], { total: 25 }));
    renderPage();

    expect(await screen.findByText(/Page 1 of 3/)).toBeInTheDocument();
    expect(screen.getByText(/25 trips/)).toBeInTheDocument();
  });

  it("disables Previous on the first page", async () => {
    getTrips.mockResolvedValue(makeEnvelope([goaTrip], { page: 1, total: 1 }));
    renderPage();

    await screen.findByText("Goa Trip");
    expect(screen.getByRole("button", { name: "Previous page" })).toBeDisabled();
  });

  it("disables Next on the last page", async () => {
    getTrips.mockResolvedValue(makeEnvelope([goaTrip], { page: 1, total: 1 }));
    renderPage();

    await screen.findByText("Goa Trip");
    expect(screen.getByRole("button", { name: "Next page" })).toBeDisabled();
  });

  it("clicking Next advances the page and re-fetches", async () => {
    // Page 1
    getTrips.mockResolvedValueOnce(makeEnvelope([goaTrip], { page: 1, total: 15 }));
    // Page 2
    const page2Trip = { ...goaTrip, id: 11, name: "Manali Trip" };
    getTrips.mockResolvedValueOnce(makeEnvelope([page2Trip], { page: 2, total: 15 }));

    renderPage();
    await screen.findByText("Goa Trip");

    await userEvent.click(screen.getByRole("button", { name: "Next page" }));

    expect(await screen.findByText("Manali Trip")).toBeInTheDocument();
    expect(getTrips).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 }));
  });

  it("clicking Previous goes back a page", async () => {
    // Start on page 2 by clicking Next first
    getTrips
      .mockResolvedValueOnce(makeEnvelope([goaTrip], { page: 1, total: 15 }))
      .mockResolvedValueOnce(makeEnvelope([{ ...goaTrip, name: "Page 2 Trip" }], { page: 2, total: 15 }))
      .mockResolvedValueOnce(makeEnvelope([goaTrip], { page: 1, total: 15 }));

    renderPage();
    await screen.findByText("Goa Trip");

    await userEvent.click(screen.getByRole("button", { name: "Next page" }));
    await screen.findByText("Page 2 Trip");

    await userEvent.click(screen.getByRole("button", { name: "Previous page" }));
    expect(await screen.findByText("Goa Trip")).toBeInTheDocument();
    expect(getTrips).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1 }));
  });

  it("resets to page 1 when search changes", async () => {
    // First call: page 2 scenario
    getTrips
      .mockResolvedValueOnce(makeEnvelope([goaTrip], { page: 1, total: 15 }))
      .mockResolvedValueOnce(makeEnvelope([{ ...goaTrip, name: "P2" }], { page: 2, total: 15 }))
      .mockResolvedValue(makeEnvelope([], { page: 1, total: 0 }));

    renderPage();
    await screen.findByText("Goa Trip");

    // Go to page 2
    await userEvent.click(screen.getByRole("button", { name: "Next page" }));
    await screen.findByText("P2");

    // Type in search → page should reset to 1
    await userEvent.type(screen.getByLabelText("Search trips"), "x");
    await waitFor(() =>
      expect(getTrips).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1 }))
    );
  });
});
