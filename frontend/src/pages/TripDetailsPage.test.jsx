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
  end_date: "2026-11-12",
  budget: 20000,
  description: "Beach weekend",
  status: "upcoming",
};

function renderDetailsPage() {
  render(
    <MemoryRouter initialEntries={["/trips/1"]}>
      <Routes>
        <Route path="/trips/:id" element={<TripDetailsPage />} />
        <Route path="/" element={<p>Trips Dashboard</p>} />
      </Routes>
    </MemoryRouter>
  );
}

describe("TripDetailsPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("renders trip metadata, opens activity modal, and closes on Escape", async () => {
    getTrip.mockResolvedValue(sampleTrip);
    getActivities.mockResolvedValue([]);
    renderDetailsPage();

    expect(await screen.findByRole("heading", { name: "Goa Trip" })).toBeInTheDocument();
    expect(screen.getByText("₹20,000")).toBeInTheDocument();
    expect(screen.getByText("Beach weekend")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Add activity" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows confirmation dialog before deleting a trip", async () => {
    getTrip.mockResolvedValue(sampleTrip);
    getActivities.mockResolvedValue([]);
    deleteTrip.mockResolvedValue({ message: "Trip deleted" });
    renderDetailsPage();

    await screen.findByRole("heading", { name: "Goa Trip" });
    await userEvent.click(screen.getByRole("button", { name: "Delete trip" }));

    const dialog = screen.getByRole("alertdialog");
    expect(dialog).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(deleteTrip).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "Delete trip" }));
    const confirmButtons = screen.getAllByRole("button", { name: "Delete trip" });
    await userEvent.click(confirmButtons[confirmButtons.length - 1]);

    await waitFor(() => expect(deleteTrip).toHaveBeenCalledWith("1"));
    expect(await screen.findByText("Trips Dashboard")).toBeInTheDocument();
  });

  it("shows error alert when loading trip fails", async () => {
    getTrip.mockRejectedValue(new Error("Trip not found"));
    getActivities.mockResolvedValue([]);
    renderDetailsPage();

    expect(await screen.findByText("Trip not found")).toBeInTheDocument();
  });
});
