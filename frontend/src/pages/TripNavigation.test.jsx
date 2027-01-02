import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App.jsx";
import { createTrip, getTrip, updateTrip } from "../services/api.js";

vi.mock("../services/api.js");

vi.mock("./TripsPage.jsx", () => ({
  default: () => <h1>Trips home</h1>,
}));

vi.mock("./TripDetailsPage.jsx", () => ({
  default: () => <h1>Trip details</h1>,
}));

const trip = {
  id: 1,
  name: "Goa Vacation",
  destination: "Goa",
  start_date: "2027-05-10",
  end_date: "2027-05-15",
  budget: 20000,
  description: "",
};

function createDeferred() {
  let resolve;

  const promise = new Promise((res) => {
    resolve = res;
  });

  return { promise, resolve };
}

function renderPage(path) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>
  );
}

async function fillTripForm(user) {
  await user.type(screen.getByLabelText("Trip name"), trip.name);
  await user.type(screen.getByLabelText("Destination"), trip.destination);
  await user.type(screen.getByLabelText("Start date"), trip.start_date);
  await user.type(screen.getByLabelText("End date"), trip.end_date);
  await user.type(screen.getByLabelText(/Budget/), String(trip.budget));
}

describe("Trip navigation after submission", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    getTrip.mockResolvedValue(trip);
  });

  it("redirects to trip details after successful creation", async () => {
    const user = userEvent.setup();
    createTrip.mockResolvedValue(trip);

    renderPage("/trips/new");

    await fillTripForm(user);
    await user.click(screen.getByRole("button", { name: "Create trip" }));

    expect(await screen.findByText("Trip details")).toBeInTheDocument();
  });

  it("stays on home when leaving during trip creation", async () => {
    const user = userEvent.setup();
    const request = createDeferred();

    createTrip.mockReturnValue(request.promise);

    renderPage("/trips/new");

    await fillTripForm(user);
    await user.click(screen.getByRole("button", { name: "Create trip" }));

    expect(createTrip).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("link", { name: "TravelPlanner" }));

    expect(await screen.findByText("Trips home")).toBeInTheDocument();

    await act(async () => {
      request.resolve(trip);
      await request.promise;
    });

    expect(screen.getByText("Trips home")).toBeInTheDocument();
    expect(screen.queryByText("Trip details")).not.toBeInTheDocument();
  });

  it("redirects to trip details after successful editing", async () => {
    const user = userEvent.setup();
    updateTrip.mockResolvedValue(trip);

    renderPage("/trips/1/edit");

    const name = await screen.findByLabelText("Trip name");
    await user.clear(name);
    await user.type(name, "Goa Summer Vacation");

    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByText("Trip details")).toBeInTheDocument();
  });

  it("stays on home when leaving during trip editing", async () => {
    const user = userEvent.setup();
    const request = createDeferred();

    updateTrip.mockReturnValue(request.promise);

    renderPage("/trips/1/edit");

    const name = await screen.findByLabelText("Trip name");
    await user.clear(name);
    await user.type(name, "Goa Summer Vacation");

    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(updateTrip).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("link", { name: "TravelPlanner" }));

    expect(await screen.findByText("Trips home")).toBeInTheDocument();

    await act(async () => {
      request.resolve(trip);
      await request.promise;
    });

    expect(screen.getByText("Trips home")).toBeInTheDocument();
    expect(screen.queryByText("Trip details")).not.toBeInTheDocument();
  });
});
