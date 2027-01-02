const colors = {
  upcoming: "bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-200",
  ongoing: "bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-200",
  completed: "bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-200",
};

export default function StatusBadge({ status }) {
  return (
    <span className={`rounded px-2 py-0.5 text-xs font-medium capitalize ${colors[status]}`}>
      {status}
    </span>
  );
}
