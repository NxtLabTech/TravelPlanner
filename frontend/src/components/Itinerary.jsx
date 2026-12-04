import { useRef, useState } from "react";
import { formatDate } from "../format.js";

// Activities arrive sorted by date and time, so grouping is a single pass.
function groupByDate(activities) {
  const groups = [];
  for (const activity of activities) {
    const last = groups[groups.length - 1];
    if (last && last.date === activity.date) {
      last.activities.push(activity);
    } else {
      groups.push({ date: activity.date, activities: [activity] });
    }
  }
  return groups;
}

export default function Itinerary({ activities, onEdit, onDelete }) {
  const [deletingActivityIds, setDeletingActivityIds] = useState(() => new Set());
  const [deleteError, setDeleteError] = useState("");
  const deletingActivityIdsRef = useRef(new Set());

  async function handleDelete(activity) {
    if (deletingActivityIdsRef.current.has(activity.id)) return;
    deletingActivityIdsRef.current.add(activity.id);
    setDeleteError("");
    setDeletingActivityIds((current) => new Set(current).add(activity.id));
    try {
      await onDelete(activity);
    } catch (err) {
      setDeleteError(err.message);
    } finally {
      deletingActivityIdsRef.current.delete(activity.id);
      setDeletingActivityIds((current) => {
        const remaining = new Set(current);
        remaining.delete(activity.id);
        return remaining;
      });
    }
  }

  if (activities.length === 0) {
    return <p className="text-sm text-gray-500">No activities yet.</p>;
  }

  return (
    <div className="space-y-5">
      {deleteError && (
        <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{deleteError}</p>
      )}
      {groupByDate(activities).map((group) => (
        <section key={group.date}>
          <h3 className="mb-2 text-sm font-semibold text-gray-600">{formatDate(group.date)}</h3>
          <ul className="divide-y divide-gray-200 rounded border border-gray-200 bg-white">
            {group.activities.map((activity) => (
              <li key={activity.id} className="flex items-start justify-between gap-4 p-3">
                <div>
                  <p className="font-medium">
                    {activity.time && <span className="mr-2 text-gray-500">{activity.time}</span>}
                    {activity.title}
                  </p>
                  {activity.location && <p className="text-sm text-gray-600">{activity.location}</p>}
                  {activity.notes && <p className="text-sm text-gray-500">{activity.notes}</p>}
                </div>
                <div className="flex shrink-0 gap-3 text-sm">
                  <button onClick={() => onEdit(activity)} className="text-blue-600 hover:underline">
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(activity)}
                    disabled={deletingActivityIds.has(activity.id)}
                    className="text-red-600 hover:underline disabled:opacity-50"
                  >
                    {deletingActivityIds.has(activity.id) ? "Deleting..." : "Delete"}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
