import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import ExpensesSection from "./ExpensesSection.jsx";

const sampleExpenses = [
  {
    id: 1,
    trip_id: 1,
    title: "Hotel",
    amount: 5000,
    category: "Accommodation",
    date: "2026-11-10",
    notes: "2 nights",
  },
  {
    id: 2,
    trip_id: 1,
    title: "Taxi",
    amount: 800,
    category: "Transport",
    date: "2026-11-11",
    notes: "",
  },
];

describe("ExpensesSection", () => {
  it("displays existing expenses and total spent", () => {
    render(<ExpensesSection expenses={sampleExpenses} budget={20000} onSave={vi.fn()} onDelete={vi.fn()} />);

    expect(screen.getByText("Hotel")).toBeInTheDocument();
    expect(screen.getByText("Taxi")).toBeInTheDocument();
    expect(screen.getByText("₹5,800")).toBeInTheDocument();
  });

  it("submits a new expense and shows validation errors from the server", async () => {
    const onSave = vi
      .fn()
      .mockRejectedValueOnce(new Error("Amount must be greater than zero"))
      .mockResolvedValueOnce();

    render(<ExpensesSection expenses={[]} budget={20000} onSave={onSave} onDelete={vi.fn()} />);

    await userEvent.click(screen.getByRole("button", { name: "Add expense" }));
    await userEvent.type(screen.getByLabelText("Expense title"), "Dinner");
    await userEvent.type(screen.getByLabelText(/Amount/), "600");
    await userEvent.selectOptions(screen.getByLabelText("Category"), "Food");
    await userEvent.type(screen.getByLabelText("Date"), "2026-11-10");

    await userEvent.click(screen.getByRole("button", { name: "Add expense" }));
    expect(await screen.findByText("Amount must be greater than zero")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Add expense" }));
    expect(onSave).toHaveBeenLastCalledWith(null, {
      title: "Dinner",
      amount: 600,
      category: "Food",
      date: "2026-11-10",
      notes: "",
    });
  });

  it("supports editing and deleting an expense", async () => {
    const onSave = vi.fn().mockResolvedValue();
    const onDelete = vi.fn();

    render(<ExpensesSection expenses={sampleExpenses} budget={20000} onSave={onSave} onDelete={onDelete} />);

    await userEvent.click(screen.getAllByRole("button", { name: "Edit" })[0]);
    const titleInput = screen.getByLabelText("Expense title");
    await userEvent.clear(titleInput);
    await userEvent.type(titleInput, "Resort");
    await userEvent.click(screen.getByRole("button", { name: "Save expense" }));

    expect(onSave).toHaveBeenCalledWith(1, {
      title: "Resort",
      amount: 5000,
      category: "Accommodation",
      date: "2026-11-10",
      notes: "2 nights",
    });

    await userEvent.click(screen.getAllByRole("button", { name: "Delete" })[1]);
    expect(onDelete).toHaveBeenCalledWith(sampleExpenses[1]);
  });
});
