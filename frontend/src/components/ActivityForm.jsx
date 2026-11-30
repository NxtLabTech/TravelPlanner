import { useRef, useState } from "react";

const emptyActivity = { title: "", date: "", time: "", location: "", notes: "" };

const inputClass = "mt-1 w-full rounded border border-gray-300 bg-white px-3 py-2";

// minDate / maxDate are the trip's start and end dates.
export default function ActivityForm({ initialActivity = emptyActivity, minDate, maxDate, submitLabel, onSubmit, onCancel }) {
  const [activity, setActivity] = useState(initialActivity);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const submittingRef = useRef(false);

  const isEditing = Boolean(initialActivity.id);
  const defaultLabel = isEditing ? "Save activity" : "Add activity";
  const loadingLabel = isEditing ? "Saving..." : "Adding...";

  function handleChange(event) {
    setActivity({ ...activity, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submittingRef.current || saving) return;
    submittingRef.current = true;
    setError("");
    setSaving(true);
    try {
      await onSubmit(activity);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
      submittingRef.current = false;
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded border border-gray-200 bg-white p-4">
      {error && <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <label className="block text-sm font-medium">
        Activity title
        <input name="title" value={activity.title} onChange={handleChange} required className={inputClass} />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          Date
          <input
            type="date"
            name="date"
            value={activity.date}
            min={minDate}
            max={maxDate}
            onChange={handleChange}
            required
            className={inputClass}
          />
        </label>
        <label className="block text-sm font-medium">
          Time
          <input type="time" name="time" value={activity.time} onChange={handleChange} className={inputClass} />
        </label>
      </div>

      <label className="block text-sm font-medium">
        Location
        <input name="location" value={activity.location} onChange={handleChange} className={inputClass} />
      </label>

      <label className="block text-sm font-medium">
        Notes
        <textarea name="notes" value={activity.notes} onChange={handleChange} rows="2" className={inputClass} />
      </label>

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={saving}
          aria-busy={saving}
          className="rounded bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {saving ? loadingLabel : (submitLabel || defaultLabel)}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="rounded border border-gray-300 px-4 py-2 text-sm disabled:opacity-50"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
