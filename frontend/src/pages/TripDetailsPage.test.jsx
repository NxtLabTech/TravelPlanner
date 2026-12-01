import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import TripDetailsPage from "./TripDetailsPage.jsx";
import { deleteActivity, getActivities, getTrip } from "../services/api.js";

vi.mock("../services/api.js");

const sampleTrip = {
  id: 1,
  name: "Goa Trip",
  destination: "Goa",
  start_date: "2026-11-10",
  end_date: "2026-11-14",
  budget: 20000,
  status: "upcoming",
  description: "",
};

const sampleActivity = {
  id: 5,
  trip_id: 1,
  title: "Visit Baga Beach",
  date: "2026-11-10",
  time: "10:00",
  location: "Baga",
  notes: "",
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

describe("TripDetailsPage activity loading states", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    getTrip.mockResolvedValue(sampleTrip);
    getActivities.mockResolvedValue([sampleActivity]);
    vi.spyOn(window, "confirm").mockReturnValue(true);
  });

  it("shows Deleting..., disables the button while deleting, and restores on failure", async () => {
    let rejectDelete;
    deleteActivity.mockImplementation(
      () =>
        new Promise((_, reject) => {
          rejectDelete = reject;
        })
    );

    renderPage();
    expect(await screen.findByText("Visit Baga Beach")).toBeInTheDocument();

    const deleteButton = screen.getByRole("button", { name: "Delete" });
    await userEvent.click(deleteButton);

    const deletingButton = screen.getByRole("button", { name: "Deleting..." });
    expect(deletingButton).toBeDisabled();
    expect(deleteActivity).toHaveBeenCalledTimes(1);

    rejectDelete(new Error("Delete failed"));

    expect(await screen.findByText("Delete failed")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Delete" })).toBeEnabled();
  });
});
