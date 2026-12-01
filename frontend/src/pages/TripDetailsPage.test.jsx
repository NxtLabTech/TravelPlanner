import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import TripDetailsPage from "./TripDetailsPage.jsx";
import { getActivities, getTrip, getTripWeather } from "../services/api.js";

vi.mock("../services/api.js");

const sampleTrip = {
  id: 1,
  name: "Hyderabad Trip",
  destination: "Hyderabad",
  start_date: "2026-11-10",
  end_date: "2026-11-14",
  budget: 20000,
  status: "upcoming",
  description: "",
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

describe("TripDetailsPage weather section", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    getTrip.mockResolvedValue(sampleTrip);
    getActivities.mockResolvedValue([]);
  });

  it("shows a loading state and then renders weather details", async () => {
    let resolveWeather;
    getTripWeather.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveWeather = resolve;
        })
    );

    renderPage();
    expect(await screen.findByText("Hyderabad Trip")).toBeInTheDocument();
    expect(screen.getByText("Loading weather...")).toBeInTheDocument();

    resolveWeather({
      destination: "Hyderabad",
      temperature_c: 31,
      condition: "Clear sky",
      humidity: 48,
      wind_speed_kmh: 12,
    });

    expect(await screen.findByText("31°C")).toBeInTheDocument();
    expect(screen.getByText("Clear sky")).toBeInTheDocument();
    expect(screen.getByText("48%")).toBeInTheDocument();
    expect(screen.getByText("12 km/h")).toBeInTheDocument();
  });

  it("shows a useful message when weather information is unavailable", async () => {
    getTripWeather.mockRejectedValue(new Error("Weather API failed"));

    renderPage();
    expect(await screen.findByText("Hyderabad Trip")).toBeInTheDocument();
    expect(await screen.findByText("Weather information is currently unavailable.")).toBeInTheDocument();
  });
});
