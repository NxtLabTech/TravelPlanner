import { calculateEndTime, formatDate, formatDuration } from "../format.js";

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

function formatTimeRange(activity) {
  if (!activity.time) {
    return "";
  }
  const calculated = calculateEndTime(activity.date, activity.time, activity.duration_minutes);
  const endTime = activity.end_time ?? calculated.endTime;
  const endDate = activity.end_date ?? calculated.endDate;
  if (!endTime) {
    return activity.time;
  }
  const crossesMidnight = endDate && endDate !== activity.date;
  return crossesMidnight
    ? `${activity.time}–${endTime} (${formatDate(endDate)})`
    : `${activity.time}–${endTime}`;
}

export default function Itinerary({ activities, onEdit, onDelete }) {
  if (activities.length === 0) {
    return <p className="text-sm text-gray-500">No activities yet.</p>;
  }

  return (
    <div className="space-y-5">
      {groupByDate(activities).map((group) => (
        <section key={group.date}>
          <h3 className="mb-2 text-sm font-semibold text-gray-600">{formatDate(group.date)}</h3>
          <ul className="divide-y divide-gray-200 rounded border border-gray-200 bg-white">
            {group.activities.map((activity) => {
              const timeRange = formatTimeRange(activity);
              return (
                <li key={activity.id} className="flex items-start justify-between gap-4 p-3">
                  <div>
                    <p className="font-medium">
                      {timeRange && <span className="mr-2 text-gray-500">{timeRange}</span>}
                      {activity.title}
                    </p>
                    {activity.duration_minutes > 0 && (
                      <p className="text-sm text-gray-600">Duration: {formatDuration(activity.duration_minutes)}</p>
                    )}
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
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
