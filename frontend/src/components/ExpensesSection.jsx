import { useState } from "react";
import { formatBudget, formatDate } from "../format.js";

const CATEGORIES = ["Accommodation", "Transport", "Food", "Activities", "Shopping", "Other"];

const emptyExpense = {
  title: "",
  amount: "",
  category: "Food",
  date: "",
  notes: "",
};

const inputClass = "mt-1 w-full rounded border border-gray-300 bg-white px-3 py-2";

export default function ExpensesSection({ expenses, budget = 0, onSave, onDelete }) {
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyExpense);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const totalSpent = expenses.reduce((sum, item) => sum + Number(item.amount || 0), 0);

  function openNewForm() {
    setError("");
    setForm(emptyExpense);
    setEditing("new");
  }

  function openEditForm(expense) {
    setError("");
    setForm({
      title: expense.title,
      amount: String(expense.amount),
      category: expense.category || "Other",
      date: expense.date,
      notes: expense.notes || "",
    });
    setEditing(expense.id);
  }

  function closeForm() {
    setEditing(null);
    setForm(emptyExpense);
    setError("");
  }

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      await onSave(editing === "new" ? null : editing, {
        ...form,
        amount: form.amount === "" ? 0 : Number(form.amount),
      });
      closeForm();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section aria-labelledby="expenses-heading" className="mt-8">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="expenses-heading" className="text-xl font-semibold">
            Expenses
          </h2>
          <p className="text-sm text-gray-600">
            Total spent: <span className="font-medium text-gray-900">{formatBudget(totalSpent)}</span>
            {budget > 0 && ` / ${formatBudget(budget)} budget`}
          </p>
        </div>
        {!editing && (
          <button
            type="button"
            onClick={openNewForm}
            className="rounded bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700"
          >
            Add expense
          </button>
        )}
      </div>

      {editing && (
        <form onSubmit={handleSubmit} className="mb-5 space-y-4 rounded border border-gray-200 bg-white p-4">
          {error && <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium">
              Expense title
              <input name="title" value={form.title} onChange={handleChange} required className={inputClass} />
            </label>
            <label className="block text-sm font-medium">
              Amount (₹)
              <input
                type="number"
                name="amount"
                step="0.01"
                min="0.01"
                value={form.amount}
                onChange={handleChange}
                required
                className={inputClass}
              />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium">
              Category
              <select name="category" value={form.category} onChange={handleChange} className={inputClass}>
                {CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium">
              Date
              <input type="date" name="date" value={form.date} onChange={handleChange} required className={inputClass} />
            </label>
          </div>

          <label className="block text-sm font-medium">
            Notes
            <textarea name="notes" value={form.notes} onChange={handleChange} rows="2" className={inputClass} />
          </label>

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={saving}
              className="rounded bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {editing === "new" ? "Add expense" : "Save expense"}
            </button>
            <button type="button" onClick={closeForm} className="rounded border border-gray-300 px-4 py-2 text-sm">
              Cancel
            </button>
          </div>
        </form>
      )}

      {expenses.length === 0 ? (
        <p className="text-sm text-gray-500">No expenses recorded yet.</p>
      ) : (
        <ul className="divide-y divide-gray-200 rounded border border-gray-200 bg-white">
          {expenses.map((expense) => (
            <li key={expense.id} className="flex items-start justify-between gap-4 p-3">
              <div>
                <p className="font-medium">
                  {expense.title}
                  <span className="ml-2 rounded bg-gray-100 px-2 py-0.5 text-xs font-normal text-gray-700">
                    {expense.category}
                  </span>
                </p>
                <p className="text-sm text-gray-600">{formatDate(expense.date)}</p>
                {expense.notes && <p className="text-sm text-gray-500">{expense.notes}</p>}
              </div>
              <div className="flex shrink-0 items-center gap-4 text-sm">
                <span className="font-medium text-gray-900">{formatBudget(expense.amount)}</span>
                <button onClick={() => openEditForm(expense)} className="text-blue-600 hover:underline">
                  Edit
                </button>
                <button onClick={() => onDelete(expense)} className="text-red-600 hover:underline">
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
