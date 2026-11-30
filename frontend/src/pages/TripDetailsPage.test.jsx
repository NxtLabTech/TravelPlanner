import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import TripDetailsPage from "./TripDetailsPage.jsx";
import { deleteTrip, getActivities, getTrip } from "../services/api.js";

vi.mock("../services/api.js");

const goaTrip = {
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

describe("TripDetailsPage delete confirmation", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    getTrip.mockResolvedValue(goaTrip);
    getActivities.mockResolvedValue([]);
  });

  it("shows confirmation modal before deleting and keeps trip unchanged on cancel", async () => {
    renderPage();

    expect(await screen.findByRole("heading", { name: "Goa Trip" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Delete trip" }));

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(
      screen.getByText(
        'Are you sure you want to delete "Goa Trip"? All activities associated with this trip will also be deleted.'
      )
    ).toBeInTheDocument();
    expect(deleteTrip).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(deleteTrip).not.toHaveBeenCalled();
    expect(screen.getByRole("heading", { name: "Goa Trip" })).toBeInTheDocument();
  });

  it("deletes the trip and navigates home when confirmed", async () => {
    deleteTrip.mockResolvedValue({ deleted: true });
    renderPage();

    expect(await screen.findByRole("heading", { name: "Goa Trip" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Delete trip" }));
    await userEvent.click(screen.getByRole("button", { name: "Delete" }));

    await waitFor(() => expect(deleteTrip).toHaveBeenCalledWith("1"));
    expect(await screen.findByText("Trips Home")).toBeInTheDocument();
  });

  it("shows an error if trip deletion fails", async () => {
    deleteTrip.mockRejectedValue(new Error("Failed to delete trip"));
    renderPage();

    expect(await screen.findByRole("heading", { name: "Goa Trip" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Delete trip" }));
    await userEvent.click(screen.getByRole("button", { name: "Delete" }));

    expect(await screen.findByText("Failed to delete trip")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Goa Trip" })).toBeInTheDocument();
  });

  it("disables modal actions while deletion is in progress", async () => {
    let resolveDelete;
    deleteTrip.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveDelete = resolve;
        })
    );
    renderPage();

    expect(await screen.findByRole("heading", { name: "Goa Trip" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Delete trip" }));
    await userEvent.click(screen.getByRole("button", { name: "Delete" }));

    expect(screen.getByRole("button", { name: "Deleting..." })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
    expect(deleteTrip).toHaveBeenCalledTimes(1);

    resolveDelete({ deleted: true });
    expect(await screen.findByText("Trips Home")).toBeInTheDocument();
  });
});
