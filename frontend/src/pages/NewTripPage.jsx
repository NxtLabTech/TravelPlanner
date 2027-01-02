import { useState } from "react";
import { Navigate } from "react-router-dom";
import { createTrip } from "../services/api.js";
import TripForm from "../components/TripForm.jsx";

export default function NewTripPage() {
  const [createdTripId, setCreatedTripId] = useState(null);

  async function handleSubmit(trip) {
    const created = await createTrip(trip);
    setCreatedTripId(created.id);
  }

  if (createdTripId !== null) {
    return <Navigate to={`/trips/${createdTripId}`} />;
  }

  return (
    <div>
      <h1 className="mb-4 text-2xl font-semibold">New trip</h1>
      <TripForm submitLabel="Create trip" onSubmit={handleSubmit} cancelTo="/" />
    </div>
  );
}
