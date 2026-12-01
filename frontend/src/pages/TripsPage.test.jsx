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

  it("sorts trips immediately by start date and name without refetching", async () => {
    const sampleTrips = [
      { ...goaTrip, id: 1, name: "beach Escape", start_date: "2026-12-10", end_date: "2026-12-14" },
      { ...goaTrip, id: 2, name: "Alpine Trek", start_date: "2026-10-05", end_date: "2026-10-09" },
      { ...goaTrip, id: 3, name: "Coastal Drive", start_date: "2026-11-15", end_date: "2026-11-18" },
    ];
    getTrips.mockResolvedValue(sampleTrips);
    renderPage();

    await screen.findByText("beach Escape");

    const renderedNames = () =>
      screen.getAllByRole("link").slice(1).map((link) => link.querySelector("p").textContent);

    expect(renderedNames()).toEqual(["Alpine Trek", "Coastal Drive", "beach Escape"]);

    await userEvent.selectOptions(screen.getByLabelText("Sort trips"), "date_desc");
    expect(renderedNames()).toEqual(["beach Escape", "Coastal Drive", "Alpine Trek"]);

    await userEvent.selectOptions(screen.getByLabelText("Sort trips"), "name_asc");
    expect(renderedNames()).toEqual(["Alpine Trek", "beach Escape", "Coastal Drive"]);

    await userEvent.selectOptions(screen.getByLabelText("Sort trips"), "name_desc");
    expect(renderedNames()).toEqual(["Coastal Drive", "beach Escape", "Alpine Trek"]);

    expect(getTrips).toHaveBeenCalledTimes(1);
  });

  it("handles sorting when trips list is empty", async () => {
    getTrips.mockResolvedValue([]);
    renderPage();

    expect(await screen.findByText("No trips found.")).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText("Sort trips"), "name_desc");
    expect(screen.getByText("No trips found.")).toBeInTheDocument();
  });
});
