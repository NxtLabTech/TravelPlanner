import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import ActivityForm from "./ActivityForm.jsx";

function renderForm(onSubmit, submitLabel = "Add activity") {
  render(
    <ActivityForm
      submitLabel={submitLabel}
      onSubmit={onSubmit}
      onCancel={vi.fn()}
    />
  );
}

describe("ActivityForm", () => {
  it("prevents duplicate submissions with a synchronous request guard", async () => {
    let finishSubmit;
    const onSubmit = vi.fn(
      () =>
        new Promise((resolve) => {
          finishSubmit = resolve;
        })
    );
    renderForm(onSubmit);

    await userEvent.type(screen.getByLabelText("Activity title"), "Beach");
    await userEvent.type(screen.getByLabelText("Date"), "2026-11-10");

    const form = screen.getByRole("button", { name: "Add activity" }).closest("form");
    fireEvent.submit(form);
    fireEvent.submit(form);

    expect(onSubmit).toHaveBeenCalledOnce();
    await act(async () => finishSubmit());
  });

  it("shows the appropriate loading state and disables submission while saving", async () => {
    let finishSubmit;
    const onSubmit = vi.fn(
      () =>
        new Promise((resolve) => {
          finishSubmit = resolve;
        })
    );
    renderForm(onSubmit);

    await userEvent.type(screen.getByLabelText("Activity title"), "Beach");
    await userEvent.type(screen.getByLabelText("Date"), "2026-11-10");
    await userEvent.click(screen.getByRole("button", { name: "Add activity" }));

    expect(screen.getByRole("button", { name: "Adding..." })).toBeDisabled();
    expect(onSubmit).toHaveBeenCalledOnce();

    await act(async () => finishSubmit());
    expect(screen.getByRole("button", { name: "Add activity" })).toBeEnabled();
  });

  it("shows a saving state when editing an activity", async () => {
    let finishSubmit;
    const onSubmit = vi.fn(
      () =>
        new Promise((resolve) => {
          finishSubmit = resolve;
        })
    );
    renderForm(onSubmit, "Save activity");

    await userEvent.type(screen.getByLabelText("Activity title"), "Beach");
    await userEvent.type(screen.getByLabelText("Date"), "2026-11-10");
    await userEvent.click(screen.getByRole("button", { name: "Save activity" }));

    expect(screen.getByRole("button", { name: "Saving..." })).toBeDisabled();
    await act(async () => finishSubmit());
    expect(screen.getByRole("button", { name: "Save activity" })).toBeEnabled();
  });

  it("restores the save button and shows an error when the request fails", async () => {
    const onSubmit = vi.fn().mockRejectedValue(new Error("Could not save activity"));
    renderForm(onSubmit, "Save activity");

    await userEvent.type(screen.getByLabelText("Activity title"), "Beach");
    await userEvent.type(screen.getByLabelText("Date"), "2026-11-10");
    await userEvent.click(screen.getByRole("button", { name: "Save activity" }));

    expect(await screen.findByText("Could not save activity")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save activity" })).toBeEnabled();
  });
});
