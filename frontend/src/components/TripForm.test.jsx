import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import TripForm from "./TripForm.jsx";

function renderForm(onSubmit, draftKey) {
  return render(
    <MemoryRouter>
      <TripForm submitLabel="Create trip" onSubmit={onSubmit} cancelTo="/" draftKey={draftKey} />
    </MemoryRouter>
  );
}

async function fillForm() {
  await userEvent.type(screen.getByLabelText("Trip name"), "Goa Trip");
  await userEvent.type(screen.getByLabelText("Destination"), "Goa");
  await userEvent.type(screen.getByLabelText("Start date"), "2026-11-10");
  await userEvent.type(screen.getByLabelText("End date"), "2026-11-14");
  await userEvent.type(screen.getByLabelText(/Budget/), "20000");
}

describe("TripForm", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("submits the entered values with a numeric budget", async () => {
    const onSubmit = vi.fn().mockResolvedValue();
    renderForm(onSubmit);

    await fillForm();
    await userEvent.click(screen.getByRole("button", { name: "Create trip" }));

    expect(onSubmit).toHaveBeenCalledWith({
      name: "Goa Trip",
      destination: "Goa",
      start_date: "2026-11-10",
      end_date: "2026-11-14",
      budget: 20000,
      description: "",
    });
  });

  it("restores an unsaved draft after the form is reloaded", async () => {
    const onSubmit = vi.fn().mockResolvedValue();
    const { unmount } = renderForm(onSubmit, "new-trip-draft");

    await fillForm();
    unmount();
    renderForm(onSubmit, "new-trip-draft");

    expect(screen.getByLabelText("Trip name")).toHaveValue("Goa Trip");
    expect(screen.getByLabelText("Destination")).toHaveValue("Goa");
    expect(screen.getByLabelText("Start date")).toHaveValue("2026-11-10");
    expect(screen.getByLabelText("End date")).toHaveValue("2026-11-14");
    expect(screen.getByLabelText(/Budget/)).toHaveValue(20000);
  });

  it("clears the saved draft after successful submission", async () => {
    const onSubmit = vi.fn().mockResolvedValue();
    renderForm(onSubmit, "new-trip-draft");

    await fillForm();
    await userEvent.click(screen.getByRole("button", { name: "Create trip" }));

    expect(window.localStorage.getItem("new-trip-draft")).toBeNull();
  });

  it("shows the error returned by the server", async () => {
    const onSubmit = vi.fn().mockRejectedValue(new Error("End date cannot be before start date"));
    renderForm(onSubmit);

    await fillForm();
    await userEvent.click(screen.getByRole("button", { name: "Create trip" }));

    expect(await screen.findByText("End date cannot be before start date")).toBeInTheDocument();
  });
});
