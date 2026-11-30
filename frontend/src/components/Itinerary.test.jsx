import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import Itinerary from "./Itinerary.jsx";

const activities = [
  {
    id: 1, title: "Beach", date: "2026-11-10", time: "10:00",
    duration_minutes: 120, end_time: "12:00", location: "Baga", notes: "",
  },
  {
    id: 2, title: "Dinner", date: "2026-11-10", time: "20:00",
    duration_minutes: null, end_time: null, location: "", notes: "",
  },
  {
    id: 3, title: "Fort visit", date: "2026-11-11", time: "",
    duration_minutes: null, end_time: null, location: "", notes: "",
  },
];

describe("Itinerary", () => {
  it("shows a message when there are no activities", () => {
    render(<Itinerary activities={[]} />);
    expect(screen.getByText("No activities yet.")).toBeInTheDocument();
  });

  it("groups activities under one heading per date", () => {
    render(<Itinerary activities={activities} />);
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(2);
    expect(screen.getByRole("heading", { name: "10 Nov 2026" })).toBeInTheDocument();
    expect(screen.getByText("Fort visit")).toBeInTheDocument();
  });

  it("shows the time range and duration of an activity", () => {
    render(<Itinerary activities={activities} />);
    expect(screen.getByText("10:00–12:00")).toBeInTheDocument();
    expect(screen.getByText("Duration: 2 hours")).toBeInTheDocument();
  });

  it("shows only the start time when there is no duration", () => {
    render(<Itinerary activities={activities} />);
    expect(screen.getByText("20:00")).toBeInTheDocument();
    expect(screen.getAllByText(/^Duration:/)).toHaveLength(1);
  });

  it("shows the next-day date when an activity crosses midnight and ignores zero duration", () => {
    render(
      <Itinerary
        activities={[
          {
            id: 4, title: "Night Cruise", date: "2026-11-10", time: "23:00",
            duration_minutes: 120, end_time: "01:00", end_date: "2026-11-11", location: "", notes: "",
          },
          {
            id: 5, title: "Check-in", date: "2026-11-11", time: "14:00",
            duration_minutes: 0, end_time: null, end_date: null, location: "", notes: "",
          },
        ]}
      />
    );
    expect(screen.getByText("23:00–01:00 (11 Nov 2026)")).toBeInTheDocument();
    expect(screen.getByText("Duration: 2 hours")).toBeInTheDocument();
    expect(screen.queryByText("0")).not.toBeInTheDocument();
  });

  it("calls onEdit and onDelete with the activity", async () => {
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    render(<Itinerary activities={activities} onEdit={onEdit} onDelete={onDelete} />);

    await userEvent.click(screen.getAllByText("Edit")[0]);
    await userEvent.click(screen.getAllByText("Delete")[1]);

    expect(onEdit).toHaveBeenCalledWith(activities[0]);
    expect(onDelete).toHaveBeenCalledWith(activities[1]);
  });
});
