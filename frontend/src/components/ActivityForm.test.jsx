import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import ActivityForm from "./ActivityForm.jsx";

describe("ActivityForm", () => {
  it("constrains the date input to trip start and end dates and submits valid values", async () => {
    const onSubmit = vi.fn().mockResolvedValue();
    render(
      <ActivityForm
        minDate="2026-11-10"
        maxDate="2026-11-14"
        submitLabel="Add activity"
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />
    );

    const dateInput = screen.getByLabelText("Date");
    expect(dateInput).toHaveAttribute("min", "2026-11-10");
    expect(dateInput).toHaveAttribute("max", "2026-11-14");

    await userEvent.type(screen.getByLabelText("Activity title"), "Visit Baga Beach");
    await userEvent.type(dateInput, "2026-11-10");
    await userEvent.type(screen.getByLabelText("Time"), "10:00");
    await userEvent.type(screen.getByLabelText("Location"), "Baga Beach");
    await userEvent.click(screen.getByRole("button", { name: "Add activity" }));

    expect(onSubmit).toHaveBeenCalledWith({
      title: "Visit Baga Beach",
      date: "2026-11-10",
      time: "10:00",
      location: "Baga Beach",
      notes: "",
    });
  });

  it("shows 400 validation feedback and marks the invalid date input", async () => {
    const onSubmit = vi.fn().mockRejectedValue(new Error("Activity date must be within the trip dates"));
    render(
      <ActivityForm
        minDate="2026-11-10"
        maxDate="2026-11-14"
        submitLabel="Add activity"
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />
    );

    await userEvent.type(screen.getByLabelText("Activity title"), "Late flight");
    await userEvent.type(screen.getByLabelText("Date"), "2026-11-10");
    await userEvent.click(screen.getByRole("button", { name: "Add activity" }));

    expect(await screen.findByText("Activity date must be within the trip dates")).toBeInTheDocument();
    expect(screen.getByLabelText("Date")).toHaveAttribute("aria-invalid", "true");
  });
});
