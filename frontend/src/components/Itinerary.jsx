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
  if (activities.length === 0) {
    return <p className="text-sm text-gray-500 dark:text-gray-400">No activities yet.</p>;
  }

  return (
    <div className="space-y-5">
      {groupByDate(activities).map((group) => (
        <section key={group.date}>
          <h3 className="mb-2 text-sm font-semibold text-gray-600 dark:text-gray-300">{formatDate(group.date)}</h3>
          <ul className="divide-y divide-gray-200 rounded border border-gray-200 bg-white dark:divide-gray-700 dark:border-gray-700 dark:bg-gray-800">
            {group.activities.map((activity) => (
              <li key={activity.id} className="flex items-start justify-between gap-4 p-3">
                <div>
                  <p className="font-medium">
                    {activity.time && <span className="mr-2 text-gray-500 dark:text-gray-400">{activity.time}</span>}
                    {activity.title}
                  </p>
                  {activity.location && <p className="text-sm text-gray-600 dark:text-gray-300">{activity.location}</p>}
                  {activity.notes && <p className="text-sm text-gray-500 dark:text-gray-400">{activity.notes}</p>}
                </div>
                <div className="flex shrink-0 gap-3 text-sm">
                  <button
                    onClick={() => onEdit(activity)}
                    className="text-blue-600 hover:underline dark:text-blue-400"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => onDelete(activity)}
                    className="text-red-600 hover:underline dark:text-red-400"
                  >
                    Delete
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
