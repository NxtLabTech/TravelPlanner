import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import ActivityForm from "./ActivityForm.jsx";

describe("ActivityForm", () => {
  it("shows Adding... and disables submit while adding, then restores on failure", async () => {
    let rejectRequest;
    const onSubmit = vi.fn(
      () =>
        new Promise((_, reject) => {
          rejectRequest = reject;
        })
    );

    render(
      <ActivityForm
        minDate="2026-11-10"
        maxDate="2026-11-14"
        submitLabel="Add activity"
        pendingLabel="Adding..."
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />
    );

    await userEvent.type(screen.getByLabelText("Activity title"), "Beach Walk");
    await userEvent.type(screen.getByLabelText("Date"), "2026-11-11");

    const submitButton = screen.getByRole("button", { name: "Add activity" });
    await userEvent.click(submitButton);

    expect(screen.getByRole("button", { name: "Adding..." })).toBeDisabled();
    expect(onSubmit).toHaveBeenCalledTimes(1);

    rejectRequest(new Error("Request failed"));

    expect(await screen.findByText("Request failed")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add activity" })).toBeEnabled();
  });

  it("shows Saving... while editing and restores button when resolved", async () => {
    let resolveRequest;
    const onSubmit = vi.fn(
      () =>
        new Promise((resolve) => {
          resolveRequest = resolve;
        })
    );

    render(
      <ActivityForm
        initialActivity={{
          id: 1,
          title: "Beach Walk",
          date: "2026-11-11",
          time: "10:00",
          location: "Baga",
          notes: "",
        }}
        minDate="2026-11-10"
        maxDate="2026-11-14"
        submitLabel="Save activity"
        pendingLabel="Saving..."
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />
    );

    await userEvent.click(screen.getByRole("button", { name: "Save activity" }));
    expect(screen.getByRole("button", { name: "Saving..." })).toBeDisabled();

    resolveRequest();

    expect(await screen.findByRole("button", { name: "Save activity" })).toBeEnabled();
  });
});
