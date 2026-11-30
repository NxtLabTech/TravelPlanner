import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getTrip, updateTrip } from "../services/api.js";
import TripForm from "../components/TripForm.jsx";
import { ErrorAlert, Spinner } from "../components/FormPrimitives.jsx";

export default function EditTripPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [trip, setTrip] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getTrip(id).then(setTrip).catch((err) => setError(err.message));
  }, [id]);

  async function handleSubmit(updatedTrip) {
    await updateTrip(id, updatedTrip);
    navigate(`/trips/${id}`);
  }

  if (error) {
    return (
      <div className="py-8 max-w-xl mx-auto space-y-4">
        <ErrorAlert message={error} />
        <Link to={`/trips/${id}`} className="inline-flex min-h-[44px] items-center text-sm font-semibold text-sky-700 hover:underline">
          ← Back to trip
        </Link>
      </div>
    );
  }

  if (!trip) {
    return (
      <div className="py-16 text-center text-slate-600 flex items-center justify-center gap-2">
        <Spinner className="h-5 w-5 text-sky-700" />
        <span className="text-sm font-medium">Loading trip details...</span>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto py-2">
      <div className="mb-6">
        <Link
          to={`/trips/${id}`}
          className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold text-sky-700 hover:text-sky-800 hover:underline mb-2"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          <span>Back to trip</span>
        </Link>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Edit trip</h1>
        <p className="text-sm text-slate-600 mt-1">
          Modify trip name, destination, timeline, budget, or notes.
        </p>
      </div>
      <TripForm
        initialTrip={trip}
        submitLabel="Save changes"
        onSubmit={handleSubmit}
        cancelTo={`/trips/${id}`}
      />
    </div>
  );
}
