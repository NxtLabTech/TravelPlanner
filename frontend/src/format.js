// Dates come from the API as "YYYY-MM-DD". Build them by parts so the
// browser's timezone doesn't shift the day.
export function formatDate(isoDate) {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatBudget(amount) {
  return `₹${Number(amount).toLocaleString("en-IN")}`;
}

function escapeCsvField(value) {
  if (value === null || value === undefined) return "";
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildActivitiesCsv(activities) {
  const headers = ["Activity", "Date", "Time", "Location", "Notes"];
  const rows = activities.map((activity) => [
    activity.title ?? activity.activity ?? "",
    activity.date ?? "",
    activity.time ?? "",
    activity.location ?? "",
    activity.notes ?? "",
  ]);
  const lines = [headers, ...rows].map((row) =>
    row.map(escapeCsvField).join(",")
  );

  return "\uFEFF" + lines.join("\r\n");
}

export function slugifyTripName(name) {
  return String(name || "trip")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    || "trip";
}

export function exportTripActivitiesAsCsv(trip) {
  const activities = trip.activities ?? [];
  const csv = buildActivitiesCsv(activities);
  const filename = `travelplanner-${slugifyTripName(trip.name)}.csv`;
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
