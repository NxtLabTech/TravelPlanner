import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, expect, it, vi } from "vitest";
import { createActivity, deleteActivity, getActivities, getTrip, updateActivity } from "../services/api.js";
import TripDetailsPage from "./TripDetailsPage.jsx";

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

const activity = {
  id: 7,
  trip_id: trip.id,
  title: "Visit Baga Beach",
  date: trip.start_date,
  time: "",
  location: "",
  notes: "",
};

beforeEach(() => {
  vi.resetAllMocks();
  getTrip.mockResolvedValue(trip);
});

function renderPage(activities = []) {
  getActivities.mockResolvedValueOnce(activities);
  render(
    <MemoryRouter initialEntries={["/trips/1"]}>
      <Routes>
        <Route path="/trips/:id" element={<TripDetailsPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

async function openNewActivity() {
  await userEvent.click(await screen.findByRole("button", { name: "Add activity" }));
  await userEvent.type(screen.getByLabelText("Activity title"), activity.title);
  fireEvent.change(screen.getByLabelText("Date"), { target: { value: activity.date } });
}

it.each(["create", "update"])("closes the %s form when the save succeeds but refresh fails", async (action) => {
  const editing = action === "update";
  const save = editing ? updateActivity : createActivity;
  save.mockResolvedValue(activity);
  renderPage(editing ? [activity] : []);
  getActivities.mockRejectedValueOnce(new Error("Network error"));

  if (editing) {
    await userEvent.click(await screen.findByRole("button", { name: "Edit" }));
  } else {
    await openNewActivity();
  }
  await userEvent.click(screen.getByRole("button", { name: editing ? "Save activity" : "Add activity" }));

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Activity saved, but the itinerary could not be refreshed.",
  );
  expect(screen.queryByLabelText("Activity title")).not.toBeInTheDocument();
  expect(save).toHaveBeenCalledExactlyOnceWith(editing ? activity.id : "1", expect.objectContaining({
    title: activity.title,
    date: activity.date,
  }));
  expect(getActivities).toHaveBeenCalledTimes(2);
});

it("keeps the form open and allows a retry when the save itself fails", async () => {
  createActivity.mockRejectedValueOnce(new Error("Could not save activity"));
  createActivity.mockResolvedValueOnce(activity);
  renderPage();
  getActivities.mockResolvedValueOnce([activity]);
  await openNewActivity();

  await userEvent.click(screen.getByRole("button", { name: "Add activity" }));
  expect(await screen.findByText("Could not save activity")).toBeInTheDocument();
  expect(screen.getByLabelText("Activity title")).toHaveValue(activity.title);
  expect(getActivities).toHaveBeenCalledTimes(1);

  await userEvent.click(screen.getByRole("button", { name: "Add activity" }));
  expect(await screen.findByText(activity.title)).toBeInTheDocument();
  expect(screen.queryByLabelText("Activity title")).not.toBeInTheDocument();
});

it("still refreshes the itinerary after deleting an activity", async () => {
  deleteActivity.mockResolvedValue({ message: "Activity deleted" });
  renderPage([activity]);
  getActivities.mockResolvedValueOnce([]);
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
  try {
    await userEvent.click(await screen.findByRole("button", { name: "Delete" }));
    expect(deleteActivity).toHaveBeenCalledExactlyOnceWith(activity.id);
    expect(await screen.findByText(/no activities/i)).toBeInTheDocument();
  } finally {
    confirm.mockRestore();
  }
});
