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
  description: "Weekend trip",
  status: "upcoming",
};

function renderPage() {
  render(
    <MemoryRouter initialEntries={["/trips/1"]}>
      <Routes>
        <Route path="/" element={<p>Trips list</p>} />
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
  });

  it("asks for confirmation before deleting and keeps trip when cancelled", async () => {
    renderPage();
    expect(await screen.findByText("Goa Trip")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Delete trip" }));
    expect(
      screen.getByText(
        "Are you sure you want to delete this trip? All activities associated with this trip will also be deleted."
      )
    ).toBeInTheDocument();
    expect(deleteTrip).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(deleteTrip).not.toHaveBeenCalled();
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(screen.getByText("Goa Trip")).toBeInTheDocument();
  });

  it("deletes the trip and navigates home when confirmed", async () => {
    deleteTrip.mockResolvedValue({ message: "Trip deleted" });
    renderPage();
    expect(await screen.findByText("Goa Trip")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Delete trip" }));
    await userEvent.click(screen.getByRole("button", { name: "Delete" }));

    await waitFor(() => expect(deleteTrip).toHaveBeenCalledWith("1"));
    expect(await screen.findByText("Trips list")).toBeInTheDocument();
  });

  it("shows an error and keeps the trip visible when deletion fails", async () => {
    deleteTrip.mockRejectedValue(new Error("Failed to delete trip"));
    renderPage();
    expect(await screen.findByText("Goa Trip")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Delete trip" }));
    await userEvent.click(screen.getByRole("button", { name: "Delete" }));

    expect(await screen.findByText("Failed to delete trip")).toBeInTheDocument();
    expect(screen.getByText("Goa Trip")).toBeInTheDocument();
  });
});
