import { useState } from "react";
import { ErrorAlert, Spinner, getInputClass } from "./FormPrimitives.jsx";

const emptyActivity = { title: "", date: "", time: "", location: "", notes: "" };

// minDate / maxDate are the trip's start and end dates.
export default function ActivityForm({
  initialActivity = emptyActivity,
  minDate,
  maxDate,
  submitLabel,
  onSubmit,
  onCancel,
}) {
  const [activity, setActivity] = useState(initialActivity);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function handleChange(event) {
    setActivity({ ...activity, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      await onSubmit(activity);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  const lowerError = error.toLowerCase();
  const hasDateError = lowerError.includes("date");
  const hasTitleError = lowerError.includes("title");
  const hasTimeError = lowerError.includes("time");

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <ErrorAlert
        message={error}
        hint="Please check dates, time format (HH:MM), and required title."
      />

      {/* Activity Title */}
      <label className="block text-xs font-semibold text-slate-800">
        Activity title
        <input
          name="title"
          value={activity.title}
          onChange={handleChange}
          required
          aria-invalid={hasTitleError ? "true" : undefined}
          placeholder="e.g. Louvre Museum Guided Tour"
          className={getInputClass(hasTitleError)}
        />
      </label>

      {/* Date & Time Grid */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-semibold text-slate-800">
            Date
            <input
              type="date"
              name="date"
              value={activity.date}
              min={minDate}
              max={maxDate}
              onChange={handleChange}
              required
              aria-invalid={hasDateError ? "true" : undefined}
              aria-describedby={minDate && maxDate ? "activity-date-range" : undefined}
              className={getInputClass(hasDateError)}
            />
          </label>
          {minDate && maxDate && (
            <p id="activity-date-range" className="text-[11px] text-slate-600 mt-1">
              Trip dates: {minDate} to {maxDate}
            </p>
          )}
        </div>

        <label className="block text-xs font-semibold text-slate-800">
          Time
          <input
            type="time"
            name="time"
            value={activity.time}
            onChange={handleChange}
            aria-invalid={hasTimeError ? "true" : undefined}
            className={getInputClass(hasTimeError)}
          />
        </label>
      </div>

      {/* Location */}
      <label className="block text-xs font-semibold text-slate-800">
        Location
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-600">
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
          <input
            name="location"
            value={activity.location}
            onChange={handleChange}
            placeholder="e.g. Rue de Rivoli, Paris"
            className={getInputClass(false, "pl-10")}
          />
        </div>
      </label>

      {/* Notes */}
      <label className="block text-xs font-semibold text-slate-800">
        Notes
        <textarea
          name="notes"
          value={activity.notes}
          onChange={handleChange}
          rows="2"
          placeholder="Add voucher confirmation, tickets, or dress code notes..."
          className="mt-1.5 w-full rounded-xl border border-slate-500 bg-white px-3.5 py-2 text-base sm:text-sm text-slate-900 placeholder:text-slate-500 shadow-xs focus:border-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-700/20 transition-all"
        />
      </label>

      {/* Action Buttons */}
      <div className="pt-3 border-t border-slate-100 flex flex-col-reverse sm:flex-row items-center justify-end gap-2.5">
        <button
          type="button"
          onClick={onCancel}
          className="touch-target w-full sm:w-auto inline-flex items-center justify-center rounded-xl border border-slate-500 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 transition-colors min-h-[44px]"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="touch-target w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-sky-700 px-5 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-sky-800 active:bg-sky-900 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 focus-visible:ring-offset-2 disabled:opacity-50 min-h-[44px]"
        >
          {saving && <Spinner className="h-3.5 w-3.5 text-white" />}
          <span>{submitLabel}</span>
        </button>
      </div>
    </form>
  );
}
