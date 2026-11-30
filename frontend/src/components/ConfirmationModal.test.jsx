import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import ConfirmationModal from "./ConfirmationModal.jsx";

describe("ConfirmationModal", () => {
  it("renders nothing when closed", () => {
    render(
      <ConfirmationModal
        open={false}
        title="Delete trip"
        message="Are you sure?"
        onCancel={vi.fn()}
        onConfirm={vi.fn()}
      />
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("renders title, message, and action buttons when open", () => {
    render(
      <ConfirmationModal
        open
        title="Delete trip"
        message="All activities associated with this trip will also be deleted."
        onCancel={vi.fn()}
        onConfirm={vi.fn()}
      />
    );

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("Delete trip")).toBeInTheDocument();
    expect(screen.getByText("All activities associated with this trip will also be deleted.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Delete" })).toBeInTheDocument();
  });

  it("calls onCancel on Cancel click, Escape key, and backdrop click", async () => {
    const onCancel = vi.fn();
    render(
      <ConfirmationModal
        open
        title="Delete trip"
        message="Are you sure?"
        onCancel={onCancel}
        onConfirm={vi.fn()}
      />
    );

    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await userEvent.keyboard("{Escape}");
    await userEvent.click(screen.getByRole("dialog").parentElement);

    expect(onCancel).toHaveBeenCalledTimes(3);
  });

  it("calls onConfirm when Delete is clicked", async () => {
    const onConfirm = vi.fn();
    render(
      <ConfirmationModal
        open
        title="Delete trip"
        message="Are you sure?"
        onCancel={vi.fn()}
        onConfirm={onConfirm}
      />
    );

    await userEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("disables controls and ignores Escape/backdrop dismissal while loading", async () => {
    const onCancel = vi.fn();
    render(
      <ConfirmationModal
        open
        loading
        title="Delete trip"
        message="Are you sure?"
        onCancel={onCancel}
        onConfirm={vi.fn()}
      />
    );

    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Deleting..." })).toBeDisabled();

    await userEvent.keyboard("{Escape}");
    await userEvent.click(screen.getByRole("dialog").parentElement);

    expect(onCancel).not.toHaveBeenCalled();
  });
});
