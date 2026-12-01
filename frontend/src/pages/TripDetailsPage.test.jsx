import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import TripDetailsPage from "./TripDetailsPage.jsx";
import {
  createActivity,
  deleteActivity,
  getActivities,
  getTrip,
  updateActivity,
} from "../services/api.js";

vi.mock("../services/api.js");

const trip = {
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
  id: 10,
  title: "Visit Baga Beach",
  date: "2026-11-10",
  time: "10:00",
  location: "Baga Beach",
  notes: "",
};

function createDeferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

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
    getTrip.mockResolvedValue(trip);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("shows Adding... while creating an activity and prevents duplicate submits", async () => {
    const deferred = createDeferred();
    getActivities.mockResolvedValueOnce([]).mockResolvedValueOnce([sampleActivity]);
    createActivity.mockReturnValue(deferred.promise);

    renderPage();
    await screen.findByText("Goa Trip");

    await userEvent.click(screen.getByRole("button", { name: "Add activity" }));
    await userEvent.type(screen.getByLabelText("Activity title"), "Visit Baga Beach");
    await userEvent.type(screen.getByLabelText("Date"), "2026-11-10");
    await userEvent.click(screen.getByRole("button", { name: "Add activity" }));

    const addingButton = screen.getByRole("button", { name: "Adding..." });
    expect(addingButton).toBeDisabled();
    await userEvent.click(addingButton);
    expect(createActivity).toHaveBeenCalledTimes(1);

    deferred.resolve(sampleActivity);
    expect(await screen.findByText("Visit Baga Beach")).toBeInTheDocument();
  });

  it("shows Saving... while editing an activity and restores button if saving fails", async () => {
    const deferred = createDeferred();
    getActivities.mockResolvedValue([sampleActivity]);
    updateActivity.mockReturnValue(deferred.promise);

    renderPage();
    await screen.findByText("Visit Baga Beach");

    await userEvent.click(screen.getByRole("button", { name: "Edit" }));
    await userEvent.click(screen.getByRole("button", { name: "Save activity" }));

    const savingButton = screen.getByRole("button", { name: "Saving..." });
    expect(savingButton).toBeDisabled();
    await userEvent.click(savingButton);
    expect(updateActivity).toHaveBeenCalledTimes(1);

    deferred.reject(new Error("Failed to update activity"));
    expect(await screen.findByText("Failed to update activity")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save activity" })).toBeEnabled();
  });

  it("shows Deleting... while deleting an activity and restores button on failure", async () => {
    const deferred = createDeferred();
    getActivities.mockResolvedValue([sampleActivity]);
    deleteActivity.mockReturnValue(deferred.promise);
    vi.spyOn(window, "confirm").mockReturnValue(true);

    renderPage();
    await screen.findByText("Visit Baga Beach");

    await userEvent.click(screen.getByRole("button", { name: "Delete" }));

    const deletingButton = screen.getByRole("button", { name: "Deleting..." });
    expect(deletingButton).toBeDisabled();
    expect(screen.getByRole("button", { name: "Edit" })).toBeDisabled();

    await userEvent.click(deletingButton);
    expect(deleteActivity).toHaveBeenCalledTimes(1);

    deferred.reject(new Error("Unable to delete activity"));
    expect(await screen.findByText("Unable to delete activity")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("button", { name: "Delete" })).toBeEnabled());
    expect(screen.getByRole("button", { name: "Edit" })).toBeEnabled();
  });
});
