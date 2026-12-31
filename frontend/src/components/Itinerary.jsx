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

export default function Itinerary({ activities, destinations = [], onEdit, onDelete }) {
  const route = destinations.length > 0 && (
    <div className="mb-4 rounded border border-gray-200 bg-white p-3">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">Route</p>
      <ol aria-label="Trip route" className="flex flex-wrap items-center gap-1.5 text-sm">
        {destinations.map((destination, index) => (
          <li key={`${destination}-${index}`} className="flex items-center gap-1.5">
            {index > 0 && (
              <span aria-hidden="true" className="text-gray-400">
                →
              </span>
            )}
            <span className="rounded bg-blue-50 px-2.5 py-0.5 font-medium text-blue-800">
              {destination}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );

  if (activities.length === 0) {
    return (
      <div>
        {route}
        <p className="text-sm text-gray-500">No activities yet.</p>
      </div>
    );
  }

  return (
    <div>
      {route}
      <div className="space-y-5">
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
                    <button onClick={() => onDelete(activity)} className="text-red-600 hover:underline">
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
