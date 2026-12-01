import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import TripDetailsPage from "./TripDetailsPage.jsx";
import { deleteTrip, getActivities, getTrip } from "../services/api.js";

vi.mock("../services/api.js");

const sampleTrip = {
  id: 1,
  name: "Goa Trip",
  destination: "Goa",
  start_date: "2026-11-10",
  end_date: "2026-11-14",
  budget: 20000,
  status: "upcoming",
  description: "Beach vacation",
};

function renderPage() {
  render(
    <MemoryRouter initialEntries={["/trips/1"]}>
      <Routes>
        <Route path="/" element={<p>Trips Home</p>} />
        <Route path="/trips/:id" element={<TripDetailsPage />} />
      </Routes>
    </MemoryRouter>
  );
}

describe("TripDetailsPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    getTrip.mockResolvedValue(sampleTrip);
    getActivities.mockResolvedValue([]);
    vi.spyOn(window, "confirm").mockReturnValue(true);
  });

  it("shows a friendly error, keeps the trip visible, and allows retrying when delete fails", async () => {
    deleteTrip
      .mockRejectedValueOnce(new Error("Network error"))
      .mockResolvedValueOnce({ message: "Trip deleted" });

    renderPage();
    expect(await screen.findByText("Goa Trip")).toBeInTheDocument();

    const deleteButton = screen.getByRole("button", { name: "Delete trip" });
    await userEvent.click(deleteButton);

    expect(await screen.findByText("Unable to delete the trip. Please try again.")).toBeInTheDocument();
    expect(screen.getByText("Goa Trip")).toBeInTheDocument();
    expect(deleteButton).toBeEnabled();

    await userEvent.click(deleteButton);

    await waitFor(() => expect(deleteTrip).toHaveBeenCalledTimes(2));
    expect(await screen.findByText("Trips Home")).toBeInTheDocument();
  });

  it("does not delete the trip if confirmation is cancelled", async () => {
    window.confirm.mockReturnValue(false);
    renderPage();

    expect(await screen.findByText("Goa Trip")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Delete trip" }));

    expect(deleteTrip).not.toHaveBeenCalled();
    expect(screen.getByText("Goa Trip")).toBeInTheDocument();
  });
});
