import { useRef, useState } from "react";
import { Link } from "react-router-dom";

const emptyTrip = {
  name: "",
  destination: "",
  destinations: [""],
  start_date: "",
  end_date: "",
  budget: "",
  description: "",
};

const inputClass = "mt-1 w-full rounded border border-gray-300 bg-white px-3 py-2";
const rowButtonClass =
  "rounded border border-gray-300 bg-white px-2.5 py-2 text-sm hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40";

function getInitialDestinationNames(initialTrip) {
  if (Array.isArray(initialTrip.destinations) && initialTrip.destinations.length > 0) {
    return initialTrip.destinations;
  }
  if (initialTrip.destination) {
    return [initialTrip.destination];
  }
  return [""];
}

export default function TripForm({ initialTrip = emptyTrip, submitLabel, onSubmit, cancelTo }) {
  const nextId = useRef(0);
  const [trip, setTrip] = useState(initialTrip);
  const [destinations, setDestinations] = useState(() =>
    getInitialDestinationNames(initialTrip).map((value) => ({
      id: nextId.current++,
      value,
    }))
  );
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function handleChange(event) {
    setTrip({ ...trip, [event.target.name]: event.target.value });
  }

  function handleDestinationChange(id, value) {
    setDestinations((current) =>
      current.map((item) => (item.id === id ? { ...item, value } : item))
    );
  }

  function handleAddDestination() {
    setDestinations((current) => [...current, { id: nextId.current++, value: "" }]);
  }

  function handleRemoveDestination(id) {
    setDestinations((current) => (current.length > 1 ? current.filter((item) => item.id !== id) : current));
  }

  function handleMoveDestination(index, offset) {
    const targetIndex = index + offset;
    setDestinations((current) => {
      if (targetIndex < 0 || targetIndex >= current.length) return current;
      const updated = [...current];
      [updated[index], updated[targetIndex]] = [updated[targetIndex], updated[index]];
      return updated;
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    const cleanedDestinations = destinations.map((item) => item.value.trim());
    if (cleanedDestinations.length === 0) {
      setError("At least one destination is required");
      return;
    }
    if (cleanedDestinations.some((value) => !value)) {
      setError("Destination cannot be empty");
      return;
    }

    setSaving(true);
    try {
      await onSubmit({
        name: trip.name,
        destination: cleanedDestinations[0],
        destinations: cleanedDestinations,
        start_date: trip.start_date,
        end_date: trip.end_date,
        budget: trip.budget === "" ? 0 : Number(trip.budget),
        description: trip.description,
      });
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  const routePreview = destinations.map((item) => item.value.trim()).filter(Boolean);

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <label className="block text-sm font-medium">
        Trip name
        <input name="name" value={trip.name} onChange={handleChange} required className={inputClass} />
      </label>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Destinations</legend>
        {destinations.map((destination, index) => (
          <div key={destination.id} className="flex items-center gap-2">
            <span className="w-5 shrink-0 text-center text-xs font-medium text-gray-500">
              {index + 1}
            </span>
            <input
              aria-label={`Destination ${index + 1}`}
              placeholder="e.g. Goa"
              value={destination.value}
              onChange={(event) => handleDestinationChange(destination.id, event.target.value)}
              required
              className="w-full rounded border border-gray-300 bg-white px-3 py-2"
            />
            <button
              type="button"
              onClick={() => handleMoveDestination(index, -1)}
              disabled={index === 0}
              aria-label={`Move destination ${index + 1} up`}
              className={rowButtonClass}
            >
              ↑
            </button>
            <button
              type="button"
              onClick={() => handleMoveDestination(index, 1)}
              disabled={index === destinations.length - 1}
              aria-label={`Move destination ${index + 1} down`}
              className={rowButtonClass}
            >
              ↓
            </button>
            <button
              type="button"
              onClick={() => handleRemoveDestination(destination.id)}
              disabled={destinations.length === 1}
              aria-label={`Remove destination ${index + 1}`}
              className={`${rowButtonClass} text-red-700`}
            >
              Remove
            </button>
          </div>
        ))}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={handleAddDestination}
            className="rounded border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-blue-600 hover:bg-blue-50"
          >
            + Add destination
          </button>
          {routePreview.length > 1 && (
            <p className="text-xs text-gray-600">Route: {routePreview.join(" → ")}</p>
          )}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          Start date
          <input
            type="date"
            name="start_date"
            value={trip.start_date}
            onChange={handleChange}
            required
            className={inputClass}
          />
        </label>
        <label className="block text-sm font-medium">
          End date
          <input
            type="date"
            name="end_date"
            value={trip.end_date}
            min={trip.start_date}
            onChange={handleChange}
            required
            className={inputClass}
          />
        </label>
      </div>

      <label className="block text-sm font-medium">
        Budget (₹)
        <input
          type="number"
          name="budget"
          value={trip.budget}
          onChange={handleChange}
          min="0"
          className={inputClass}
        />
      </label>

      <label className="block text-sm font-medium">
        Description
        <textarea
          name="description"
          value={trip.description}
          onChange={handleChange}
          rows="3"
          className={inputClass}
        />
      </label>

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={saving}
          className="rounded bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {submitLabel}
        </button>
        <Link to={cancelTo} className="rounded border border-gray-300 px-4 py-2 text-sm">
          Cancel
        </Link>
      </div>
    </form>
  );
}
