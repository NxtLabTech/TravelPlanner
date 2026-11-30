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

describe("TripsPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("lists trips with their details", async () => {
    getTrips.mockResolvedValue({
      trips: [goaTrip],
      page: 1,
      limit: 10,
      total: 1,
      total_pages: 1,
    });
    renderPage();

    expect(await screen.findByText("Goa Trip")).toBeInTheDocument();
    expect(screen.getByText("₹20,000")).toBeInTheDocument();
    expect(screen.getByText("upcoming")).toBeInTheDocument();
    expect(screen.getByText("Page 1 of 1")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
  });

  it("shows a message when no trips are found", async () => {
    getTrips.mockResolvedValue({
      trips: [],
      page: 1,
      limit: 10,
      total: 0,
      total_pages: 0,
    });
    renderPage();
    expect(await screen.findByText("No trips found.")).toBeInTheDocument();
  });

  it("shows the error when loading fails", async () => {
    getTrips.mockRejectedValue(new Error("Database error"));
    renderPage();
    expect(await screen.findByText("Database error")).toBeInTheDocument();
  });

  it("asks the API for matching trips when searching and filtering", async () => {
    getTrips.mockResolvedValue({
      trips: [],
      page: 1,
      limit: 10,
      total: 0,
      total_pages: 0,
    });
    renderPage();

    await userEvent.type(screen.getByLabelText("Search trips"), "goa");
    await userEvent.selectOptions(screen.getByLabelText("Filter by status"), "ongoing");

    await waitFor(() =>
      expect(getTrips).toHaveBeenLastCalledWith({ search: "goa", status: "ongoing", page: 1, limit: 10 })
    );
  });

  it("navigates between pages with Previous and Next buttons", async () => {
    const manaliTrip = { ...goaTrip, id: 2, name: "Manali Trip", destination: "Manali" };
    getTrips
      .mockResolvedValueOnce({
        trips: [goaTrip],
        page: 1,
        limit: 10,
        total: 11,
        total_pages: 2,
      })
      .mockResolvedValueOnce({
        trips: [manaliTrip],
        page: 2,
        limit: 10,
        total: 11,
        total_pages: 2,
      })
      .mockResolvedValueOnce({
        trips: [goaTrip],
        page: 1,
        limit: 10,
        total: 11,
        total_pages: 2,
      });

    renderPage();
    expect(await screen.findByText("Goa Trip")).toBeInTheDocument();
    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Next" })).toBeEnabled();

    await userEvent.click(screen.getByRole("button", { name: "Next" }));

    expect(await screen.findByText("Manali Trip")).toBeInTheDocument();
    expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();
    expect(getTrips).toHaveBeenLastCalledWith({ search: "", status: "", page: 2, limit: 10 });
    expect(screen.getByRole("button", { name: "Previous" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();

    await userEvent.click(screen.getByRole("button", { name: "Previous" }));

    expect(await screen.findByText("Goa Trip")).toBeInTheDocument();
    expect(getTrips).toHaveBeenLastCalledWith({ search: "", status: "", page: 1, limit: 10 });
  });

  it("resets to page 1 when search or status changes", async () => {
    getTrips.mockResolvedValue({
      trips: [goaTrip],
      page: 1,
      limit: 10,
      total: 20,
      total_pages: 2,
    });

    renderPage();
    expect(await screen.findByText("Goa Trip")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() =>
      expect(getTrips).toHaveBeenLastCalledWith({ search: "", status: "", page: 2, limit: 10 })
    );

    await userEvent.type(screen.getByLabelText("Search trips"), "goa");
    await waitFor(() =>
      expect(getTrips).toHaveBeenLastCalledWith({ search: "goa", status: "", page: 1, limit: 10 })
    );
  });
});
