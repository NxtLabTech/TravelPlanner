import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import StatusBadge from "./StatusBadge.jsx";

describe("StatusBadge", () => {
  it("renders upcoming with informational/warning tone", () => {
    render(<StatusBadge status="upcoming" />);
    const badge = screen.getByText("upcoming").parentElement;
    expect(badge).toHaveClass("bg-amber-50", "text-amber-800");
  });

  it("renders ongoing with active/success tone", () => {
    render(<StatusBadge status="ongoing" />);
    const badge = screen.getByText("ongoing").parentElement;
    expect(badge).toHaveClass("bg-emerald-50", "text-emerald-800");
  });

  it("renders completed with muted/neutral tone", () => {
    render(<StatusBadge status="completed" />);
    const badge = screen.getByText("completed").parentElement;
    expect(badge).toHaveClass("bg-slate-100", "text-slate-700");
  });
});
