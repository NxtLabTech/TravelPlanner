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
        <Route path="/" element={<p>Trips list</p>} />
      </Routes>
    </MemoryRouter>
  );
}

describe("TripDetailsPage - deleting a trip", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    getTrip.mockResolvedValue(trip);
    getActivities.mockResolvedValue([]);
  });

  it("keeps the trip visible, shows an error, and allows retrying when deletion fails", async () => {
    deleteTrip.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    renderPage();

    await userEvent.click(await screen.findByRole("button", { name: "Delete trip" }));

    expect(await screen.findByText("Unable to delete the trip. Please try again.")).toBeInTheDocument();
    expect(screen.getByText("Goa Trip")).toBeInTheDocument();
    expect(screen.queryByText("Trips list")).not.toBeInTheDocument();

    // Retry succeeds: error is cleared and the user is taken back to the list.
    deleteTrip.mockResolvedValueOnce(null);
    await userEvent.click(screen.getByRole("button", { name: "Delete trip" }));

    await waitFor(() => expect(deleteTrip).toHaveBeenCalledTimes(2));
    expect(await screen.findByText("Trips list")).toBeInTheDocument();
  });
});
