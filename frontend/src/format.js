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

function plural(count, unit) {
  return `${count} ${unit}${count === 1 ? "" : "s"}`;
}

// 120 -> "2 hours", 90 -> "1 hour 30 minutes", 45 -> "45 minutes"
export function formatDuration(totalMinutes) {
  if (!Number.isInteger(totalMinutes) || totalMinutes <= 0) {
    return "";
  }
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const parts = [];
  if (hours) parts.push(plural(hours, "hour"));
  if (minutes) parts.push(plural(minutes, "minute"));
  return parts.join(" ");
}

export function calculateEndTime(isoDate, time, durationMinutes) {
  if (!time || !Number.isInteger(durationMinutes) || durationMinutes <= 0) {
    return { endTime: null, endDate: null };
  }
  const [hours, minutes] = time.split(":").map(Number);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) {
    return { endTime: null, endDate: null };
  }
  const baseDate = isoDate || "2000-01-01";
  const [year, month, day] = baseDate.split("-").map(Number);
  const end = new Date(Date.UTC(year, month - 1, day, hours, minutes) + durationMinutes * 60_000);
  const pad = (value) => String(value).padStart(2, "0");
  const endDate = `${end.getUTCFullYear()}-${pad(end.getUTCMonth() + 1)}-${pad(end.getUTCDate())}`;
  const endTime = `${pad(end.getUTCHours())}:${pad(end.getUTCMinutes())}`;
  return { endTime, endDate: isoDate ? endDate : null };
}

export function formatBudget(amount) {
  return `₹${Number(amount).toLocaleString("en-IN")}`;
}
