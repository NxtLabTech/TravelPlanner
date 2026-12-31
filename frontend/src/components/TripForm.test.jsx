import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import TripForm from "./TripForm.jsx";

function renderForm(onSubmit, initialTrip) {
  render(
    <MemoryRouter>
      <TripForm
        initialTrip={initialTrip}
        submitLabel="Create trip"
        onSubmit={onSubmit}
        cancelTo="/"
      />
    </MemoryRouter>
  );
}

async function fillForm() {
  await userEvent.type(screen.getByLabelText("Trip name"), "Goa Trip");
  await userEvent.type(screen.getByLabelText("Destination 1"), "Goa");
  await userEvent.type(screen.getByLabelText("Start date"), "2026-11-10");
  await userEvent.type(screen.getByLabelText("End date"), "2026-11-14");
  await userEvent.type(screen.getByLabelText(/Budget/), "20000");
}

describe("TripForm", () => {
  it("submits the entered values with a numeric budget", async () => {
    const onSubmit = vi.fn().mockResolvedValue();
    renderForm(onSubmit);

    await fillForm();
    await userEvent.click(screen.getByRole("button", { name: "Create trip" }));

    expect(onSubmit).toHaveBeenCalledWith({
      name: "Goa Trip",
      destination: "Goa",
      destinations: ["Goa"],
      start_date: "2026-11-10",
      end_date: "2026-11-14",
      budget: 20000,
      description: "",
    });
  });

  it("allows adding, reordering, and removing destinations", async () => {
    const onSubmit = vi.fn().mockResolvedValue();
    renderForm(onSubmit);

    await userEvent.type(screen.getByLabelText("Trip name"), "Road Trip");
    await userEvent.type(screen.getByLabelText("Destination 1"), "Hyderabad");

    await userEvent.click(screen.getByRole("button", { name: "+ Add destination" }));
    await userEvent.type(screen.getByLabelText("Destination 2"), "Mumbai");

    await userEvent.click(screen.getByRole("button", { name: "+ Add destination" }));
    await userEvent.type(screen.getByLabelText("Destination 3"), "Goa");

    await userEvent.click(screen.getByRole("button", { name: "+ Add destination" }));
    await userEvent.type(screen.getByLabelText("Destination 4"), "Temporary");

    // Remove the temporary stop and move Goa before Mumbai
    await userEvent.click(screen.getByRole("button", { name: "Remove destination 4" }));
    await userEvent.click(screen.getByRole("button", { name: "Move destination 3 up" }));

    expect(screen.getByText("Route: Hyderabad → Goa → Mumbai")).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText("Start date"), "2026-11-10");
    await userEvent.type(screen.getByLabelText("End date"), "2026-11-14");
    await userEvent.click(screen.getByRole("button", { name: "Create trip" }));

    expect(onSubmit).toHaveBeenCalledWith({
      name: "Road Trip",
      destination: "Hyderabad",
      destinations: ["Hyderabad", "Goa", "Mumbai"],
      start_date: "2026-11-10",
      end_date: "2026-11-14",
      budget: 0,
      description: "",
    });
  });

  it("disables removing the only remaining destination", () => {
    renderForm(vi.fn());
    expect(screen.getByRole("button", { name: "Remove destination 1" })).toBeDisabled();
  });

  it("loads existing multi-destination and legacy trips for editing", () => {
    const { unmount } = render(
      <MemoryRouter>
        <TripForm
          initialTrip={{
            name: "Loop",
            destination: "Hyderabad",
            destinations: ["Hyderabad", "Goa", "Mumbai", "Hyderabad"],
            start_date: "2026-11-10",
            end_date: "2026-11-20",
            budget: 50000,
            description: "",
          }}
          submitLabel="Save changes"
          onSubmit={vi.fn()}
          cancelTo="/"
        />
      </MemoryRouter>
    );

    expect(screen.getByLabelText("Destination 1")).toHaveValue("Hyderabad");
    expect(screen.getByLabelText("Destination 2")).toHaveValue("Goa");
    expect(screen.getByLabelText("Destination 3")).toHaveValue("Mumbai");
    expect(screen.getByLabelText("Destination 4")).toHaveValue("Hyderabad");
    unmount();

    renderForm(vi.fn(), {
      name: "Legacy",
      destination: "Jaipur",
      start_date: "2026-11-10",
      end_date: "2026-11-12",
      budget: 10000,
      description: "",
    });
    expect(screen.getByLabelText("Destination 1")).toHaveValue("Jaipur");
  });

  it("shows an error if a destination contains only spaces", async () => {
    const onSubmit = vi.fn();
    renderForm(onSubmit);

    await userEvent.type(screen.getByLabelText("Trip name"), "Goa Trip");
    await userEvent.type(screen.getByLabelText("Destination 1"), "   ");
    await userEvent.type(screen.getByLabelText("Start date"), "2026-11-10");
    await userEvent.type(screen.getByLabelText("End date"), "2026-11-14");
    await userEvent.click(screen.getByRole("button", { name: "Create trip" }));

    expect(await screen.findByText("Destination cannot be empty")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("shows the error returned by the server", async () => {
    const onSubmit = vi.fn().mockRejectedValue(new Error("End date cannot be before start date"));
    renderForm(onSubmit);

    await fillForm();
    await userEvent.click(screen.getByRole("button", { name: "Create trip" }));

    expect(await screen.findByText("End date cannot be before start date")).toBeInTheDocument();
  });
});
