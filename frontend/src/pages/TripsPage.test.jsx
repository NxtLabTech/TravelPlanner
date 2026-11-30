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
    getTrips.mockResolvedValue([goaTrip]);
    renderPage();

    expect(await screen.findByText("Goa Trip")).toBeInTheDocument();
    expect(screen.getByText("₹20,000")).toBeInTheDocument();
    expect(screen.getByText("upcoming")).toBeInTheDocument();
  });

  it("shows a message when no trips are found", async () => {
    getTrips.mockResolvedValue([]);
    renderPage();
    expect(await screen.findByText("No trips found.")).toBeInTheDocument();
  });

  it("shows the error when loading fails", async () => {
    getTrips.mockRejectedValue(new Error("Database error"));
    renderPage();
    expect(await screen.findByText("Database error")).toBeInTheDocument();
  });

  it("asks the API for matching trips when searching and filtering", async () => {
    getTrips.mockResolvedValue([]);
    renderPage();

    await userEvent.type(screen.getByLabelText("Search trips"), "goa");
    await userEvent.selectOptions(screen.getByLabelText("Filter by status"), "ongoing");

    await waitFor(() => expect(getTrips).toHaveBeenLastCalledWith({ search: "goa", status: "ongoing" }));
  });

  it("sorts trips by start date and name without calling the API again", async () => {
    const trips = [
      { ...goaTrip, id: 1, name: "Paris Trip", destination: "Paris", start_date: "2027-01-22", end_date: "2027-02-01" },
      { ...goaTrip, id: 2, name: "Alps Hike", destination: "Zermatt", start_date: "2026-12-15", end_date: "2026-12-20" },
      { ...goaTrip, id: 3, name: "Tokyo Tour", destination: "Tokyo", start_date: "2026-11-10", end_date: "2026-11-18" },
    ];
    getTrips.mockResolvedValue(trips);
    renderPage();

    await screen.findByText("Paris Trip");

    const getRenderedNames = () =>
      screen.getAllByRole("link").slice(1).map((link) => link.querySelector("p").textContent);

    // Default: Start date: Earliest first
    expect(getRenderedNames()).toEqual(["Tokyo Tour", "Alps Hike", "Paris Trip"]);

    const sortSelect = screen.getByLabelText("Sort trips");

    await userEvent.selectOptions(sortSelect, "start_desc");
    expect(getRenderedNames()).toEqual(["Paris Trip", "Alps Hike", "Tokyo Tour"]);

    await userEvent.selectOptions(sortSelect, "name_asc");
    expect(getRenderedNames()).toEqual(["Alps Hike", "Paris Trip", "Tokyo Tour"]);

    await userEvent.selectOptions(sortSelect, "name_desc");
    expect(getRenderedNames()).toEqual(["Tokyo Tour", "Paris Trip", "Alps Hike"]);

    expect(getTrips).toHaveBeenCalledTimes(1);
  });
});
