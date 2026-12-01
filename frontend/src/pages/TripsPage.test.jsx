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

function renderPage() {
  render(
    <MemoryRouter>
      <TripsPage />
    </MemoryRouter>
  );
}

function paginated(trips, { page = 1, limit = 10, total = trips.length, total_pages } = {}) {
  return {
    trips,
    page,
    limit,
    total,
    total_pages: total_pages ?? (total > 0 ? Math.ceil(total / limit) : 0),
  };
}

describe("TripsPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("lists trips with their details", async () => {
    getTrips.mockResolvedValue(paginated([goaTrip]));
    renderPage();

    expect(await screen.findByText("Goa Trip")).toBeInTheDocument();
    expect(screen.getByText("₹20,000")).toBeInTheDocument();
    expect(screen.getByText("upcoming")).toBeInTheDocument();
  });

  it("shows a message when no trips are found", async () => {
    getTrips.mockResolvedValue(paginated([]));
    renderPage();
    expect(await screen.findByText("No trips found.")).toBeInTheDocument();
  });

  it("shows the error when loading fails", async () => {
    getTrips.mockRejectedValue(new Error("Database error"));
    renderPage();
    expect(await screen.findByText("Database error")).toBeInTheDocument();
  });

  it("asks the API for matching trips when searching and filtering", async () => {
    getTrips.mockResolvedValue(paginated([]));
    renderPage();

    await userEvent.type(screen.getByLabelText("Search trips"), "goa");
    await userEvent.selectOptions(screen.getByLabelText("Filter by status"), "ongoing");

    await waitFor(() =>
      expect(getTrips).toHaveBeenLastCalledWith({ search: "goa", status: "ongoing", page: 1, limit: 10 })
    );
  });

  it("navigates between pages and resets to page 1 on filter change", async () => {
    const page1Trip = { ...goaTrip, id: 1, name: "Page 1 Trip" };
    const page2Trip = { ...goaTrip, id: 2, name: "Page 2 Trip" };
    getTrips.mockImplementation(({ page = 1 }) =>
      Promise.resolve(
        page === 2
          ? paginated([page2Trip], { page: 2, total: 11, total_pages: 2 })
          : paginated([page1Trip], { page: 1, total: 11, total_pages: 2 })
      )
    );
    renderPage();

    expect(await screen.findByText("Page 1 Trip")).toBeInTheDocument();
    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();

    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(await screen.findByText("Page 2 Trip")).toBeInTheDocument();
    expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();

    await userEvent.click(screen.getByRole("button", { name: "Previous" }));
    expect(await screen.findByText("Page 1 Trip")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(await screen.findByText("Page 2 Trip")).toBeInTheDocument();

    await userEvent.selectOptions(screen.getByLabelText("Filter by status"), "upcoming");
    await waitFor(() =>
      expect(getTrips).toHaveBeenLastCalledWith({ search: "", status: "upcoming", page: 1, limit: 10 })
    );
  });
});
