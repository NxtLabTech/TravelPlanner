import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import TripDetailsPage from "./TripDetailsPage.jsx";
import { deleteTrip, getActivities, getTrip } from "../services/api.js";

vi.mock("../services/api.js");

const trip = {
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
    <MemoryRouter initialEntries={["/trips/1"]}>
      <Routes>
        <Route path="/trips/:id" element={<TripDetailsPage />} />
        <Route path="/" element={<h1>All trips</h1>} />
      </Routes>
    </MemoryRouter>
  );
}

describe("Trip deletion", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    getTrip.mockResolvedValue(trip);
    getActivities.mockResolvedValue([]);
  });

  it("does not delete when confirmation is cancelled", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(false);
    renderPage();

    await screen.findByText("Goa Trip");
    await userEvent.click(screen.getByRole("button", { name: "Delete trip" }));

    expect(deleteTrip).not.toHaveBeenCalled();
  });

  it("deletes after confirmation", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    deleteTrip.mockResolvedValue({});
    renderPage();

    await screen.findByText("Goa Trip");
    await userEvent.click(screen.getByRole("button", { name: "Delete trip" }));

    await waitFor(() => expect(deleteTrip).toHaveBeenCalledWith("1"));
    expect(await screen.findByText("All trips")).toBeInTheDocument();
  });

  it("shows an error if deletion fails", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    deleteTrip.mockRejectedValue(new Error("Could not delete trip"));
    renderPage();

    await screen.findByText("Goa Trip");
    await userEvent.click(screen.getByRole("button", { name: "Delete trip" }));

    expect(await screen.findByText("Could not delete trip")).toBeInTheDocument();
  });
});