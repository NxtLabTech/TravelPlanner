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
    await userEvent.click(screen.getByRole("button", { name: "Ongoing" }));

    await waitFor(() => expect(getTrips).toHaveBeenLastCalledWith({ search: "goa", status: "ongoing" }));
    expect(await screen.findByText("No matching ongoing trips found.")).toBeInTheDocument();
  });

  it("renders quick status filter buttons with All Trips selected by default", async () => {
    getTrips.mockResolvedValue([]);
    renderPage();

    expect(screen.getByRole("button", { name: "All Trips" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Upcoming" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: "Ongoing" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: "Completed" })).toHaveAttribute("aria-pressed", "false");
    expect(await screen.findByText("No trips found.")).toBeInTheDocument();
  });

  it("updates the selected filter, queries the API, and shows contextual empty states", async () => {
    getTrips.mockResolvedValue([]);
    renderPage();

    const upcomingButton = screen.getByRole("button", { name: "Upcoming" });
    await userEvent.click(upcomingButton);
    await waitFor(() => expect(getTrips).toHaveBeenLastCalledWith({ search: "", status: "upcoming" }));
    expect(upcomingButton).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "All Trips" })).toHaveAttribute("aria-pressed", "false");
    expect(await screen.findByText("No upcoming trips found.")).toBeInTheDocument();

    const completedButton = screen.getByRole("button", { name: "Completed" });
    await userEvent.click(completedButton);
    await waitFor(() => expect(getTrips).toHaveBeenLastCalledWith({ search: "", status: "completed" }));
    expect(completedButton).toHaveAttribute("aria-pressed", "true");
    expect(upcomingButton).toHaveAttribute("aria-pressed", "false");
    expect(await screen.findByText("No completed trips found.")).toBeInTheDocument();

    const allTripsButton = screen.getByRole("button", { name: "All Trips" });
    await userEvent.click(allTripsButton);
    await waitFor(() => expect(getTrips).toHaveBeenLastCalledWith({ search: "", status: "" }));
    expect(allTripsButton).toHaveAttribute("aria-pressed", "true");
    expect(await screen.findByText("No trips found.")).toBeInTheDocument();
  });
});
