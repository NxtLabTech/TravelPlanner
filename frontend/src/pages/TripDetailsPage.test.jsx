
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import TripDetailsPage from "./TripDetailsPage.jsx";
import { getTrip, getActivities, deleteTrip } from "../services/api.js";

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
    <MemoryRouter initialEntries={["/trips/1"]}>
      <Routes>
        <Route path="/trips/:id" element={<TripDetailsPage />} />
      </Routes>
    </MemoryRouter>
  );
}

describe("TripDetailsPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(window, "confirm").mockReturnValue(true);
  });

  it("keeps the trip visible and shows an error when deletion fails", async () => {
    getTrip.mockResolvedValue(goaTrip);
    getActivities.mockResolvedValue([]);
    deleteTrip.mockRejectedValue(new Error("Unable to delete trip"));

    renderPage();

    expect(await screen.findByText("Goa Trip")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Delete trip" }));

    expect(
    await screen.findByText("Unable to delete the trip. Please try again.")
    ).toBeInTheDocument();
    expect(screen.getByText("Goa Trip")).toBeInTheDocument();

    await waitFor(() => {
      expect(deleteTrip).toHaveBeenCalledWith("1");
    });
  });
});
