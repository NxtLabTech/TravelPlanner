import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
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

describe("TripDetailsPage", () => {
  it("keeps the trip and shows an error when delete fails", async () => {
    getTrip.mockResolvedValue(trip);
    getActivities.mockResolvedValue([]);
    deleteTrip.mockRejectedValue(new Error("Failed to fetch"));
    vi.spyOn(window, "confirm").mockReturnValue(true);

    render(
      <MemoryRouter initialEntries={["/trips/1"]}>
        <Routes>
          <Route path="/trips/:id" element={<TripDetailsPage />} />
        </Routes>
      </MemoryRouter>
    );

    const button = await screen.findByText("Delete trip");
    await userEvent.click(button);

    expect(await screen.findByText("Unable to delete the trip. Please try again.")).toBeInTheDocument();
    expect(screen.getByText("Goa Trip")).toBeInTheDocument();

    await userEvent.click(button);
    expect(deleteTrip).toHaveBeenCalledTimes(2);
  });
});
