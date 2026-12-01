import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import ActivityForm from "./ActivityForm.jsx";

function createDeferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("ActivityForm", () => {
  it("shows Adding... and disables buttons while adding, then restores after completion", async () => {
    const deferred = createDeferred();
    const onSubmit = vi.fn(() => deferred.promise);
    render(
      <ActivityForm
        minDate="2026-11-10"
        maxDate="2026-11-14"
        submitLabel="Add activity"
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />
    );

    await userEvent.type(screen.getByLabelText("Activity title"), "Visit Baga Beach");
    await userEvent.type(screen.getByLabelText("Date"), "2026-11-10");

    const submitButton = screen.getByRole("button", { name: "Add activity" });
    await userEvent.click(submitButton);

    const addingButton = screen.getByRole("button", { name: "Adding..." });
    expect(addingButton).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();

    await userEvent.click(addingButton);
    expect(onSubmit).toHaveBeenCalledTimes(1);

    deferred.resolve();
    await waitFor(() => expect(screen.getByRole("button", { name: "Add activity" })).toBeEnabled());
    expect(screen.getByRole("button", { name: "Cancel" })).toBeEnabled();
  });

  it("shows Saving... when editing an existing activity and restores on error", async () => {
    const deferred = createDeferred();
    const onSubmit = vi.fn(() => deferred.promise);
    render(
      <ActivityForm
        initialActivity={{
          id: 1,
          title: "Visit Baga Beach",
          date: "2026-11-10",
          time: "10:00",
          location: "Goa",
          notes: "",
        }}
        minDate="2026-11-10"
        maxDate="2026-11-14"
        submitLabel="Save activity"
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />
    );

    await userEvent.click(screen.getByRole("button", { name: "Save activity" }));

    const savingButton = screen.getByRole("button", { name: "Saving..." });
    expect(savingButton).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();

    deferred.reject(new Error("Failed to save activity"));

    expect(await screen.findByText("Failed to save activity")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save activity" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeEnabled();
  });
});
