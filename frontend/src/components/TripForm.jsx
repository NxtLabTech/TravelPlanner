import { useState } from "react";
import { Link } from "react-router-dom";

const emptyTrip = {
  name: "",
  destination: "",
  start_date: "",
  end_date: "",
  budget: "",
  description: "",
  hotel:"",
  HotelBudget:"",
  ShoppingBudget:" ",
  FoodExpenses:" ",
  TotalSaving:"",
};

const inputClass = "mt-1 w-full rounded border border-gray-300 bg-white px-3 py-2";

export default function TripForm({ initialTrip = emptyTrip, submitLabel, onSubmit, cancelTo }) {
  const [trip, setTrip] = useState({
    ...emptyTrip,
    ...initialTrip,
    HotelBudget: initialTrip.budget_allocations?.accommodation ?? "",
    ShoppingBudget: initialTrip.budget_allocations?.shopping ?? "",
    FoodExpenses: initialTrip.budget_allocations?.food ?? "",
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function handleChange(event) {
    setTrip({ ...trip, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      await onSubmit({
      ...trip,
      budget: Number(trip.budget || 0),
      budget_allocations: {
        ...trip.budget_allocations,
        accommodation: Number(trip.HotelBudget || 0),
        shopping: Number(trip.ShoppingBudget || 0),
        food: Number(trip.FoodExpenses || 0),
      },
    })
      }
      catch (error){
        setError(error.message);
        setSaving(false);
      }
};
  
      
function calculateSavings() {
  const allocation = {
    ...trip.budget_allocations,
    accommodation: Number(trip.HotelBudget || 0),
    shopping: Number(trip.ShoppingBudget || 0),
    food: Number(trip.FoodExpenses || 0),
  };
  const totalExpenses = Object.values(allocation).reduce((sum, value) => sum + value, 0);
  return Number(trip.budget || 0) - totalExpenses;
}
const totalSavings = calculateSavings();
const isOverBudget = totalSavings < 0;
  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <label className="block text-sm font-medium">
        Trip name
        <input name="name" value={trip.name} onChange={handleChange} required className={inputClass} />
      </label>

      <label className="block text-sm font-medium">
        Destination
        <input
          name="destination"
          value={trip.destination}
          onChange={handleChange}
          required
          className={inputClass}
        />
      </label>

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
      <label className="text-sm font-medium">
        Hotel
        <input
          name="hotel"
          value={trip.hotel}
          onChange={handleChange}
          className={inputClass}
          placeholder="Your Hotel Name"
        />
        <input
          name="HotelBudget"
          type="number"
          value={trip.HotelBudget}
          onChange={handleChange}
          min="0"
          className={inputClass}
          placeholder="Your Hotel Budget"
        />
      </label>
      <label className="text-sm font-medium">
        Shopping
        <input
          name="ShoppingBudget"
          type="number"
          value={trip.ShoppingBudget}
          onChange={handleChange}
          min="0"
          className={inputClass}
          placeholder="Your Shopping Budget"
          />        
        </label>
      <label className="text-sm font-medium">
        Food
        <input 
          name="FoodExpenses"
          type="number"
          value={trip.FoodExpenses}
          onChange={handleChange}
          min="0"
          className={inputClass}
          placeholder="Your Food Expenses" 
        />
      </label>
      
      <div
        className={`rounded-lg border p-4 ${
          isOverBudget
            ? "bg-red-50 border-red-200 text-red-700"
            : "bg-green-50 border-green-300 text-green-700"
        }`}
      >
        <h2 className="text-md font-medium">
          {isOverBudget ? "Budget Exceeded" : "Total Savings"}
        </h2>

        <p className="text-2xl font-bold">
          ₹{totalSavings}
        </p>

        {isOverBudget && (
          <p className="mt-1 text-sm">
            Your expenses exceed your budget by ₹{Math.abs(totalSavings)}.
          </p>
        )}
      </div>


      <div className="flex disable:opacity-50 gap-3">
        <button
          type="submit"
          disabled={saving}
          className="rounded bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-10"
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
