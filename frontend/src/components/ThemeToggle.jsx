import { useEffect, useState } from "react";

const STORAGE_KEY = "theme";
const MODES = ["system", "light", "dark"];
const LABELS = {
  system: "System",
  light: "Light",
  dark: "Dark",
};

function getInitialTheme() {
  const saved = localStorage.getItem(STORAGE_KEY);
  return MODES.includes(saved) ? saved : "system";
}

function applyTheme(theme) {
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const isDark = theme === "dark" || (theme === "system" && prefersDark);
  document.documentElement.classList.toggle("dark", isDark);
}

export default function ThemeToggle() {
  const [theme, setTheme] = useState(getInitialTheme);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, theme);
    applyTheme(theme);

    if (theme !== "system") return;

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = () => applyTheme("system");
    media.addEventListener("change", handleChange);
    return () => media.removeEventListener("change", handleChange);
  }, [theme]);

  function handleClick() {
    const next = MODES[(MODES.indexOf(theme) + 1) % MODES.length];
    setTheme(next);
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={`Theme: ${LABELS[theme]}. Click to change theme.`}
      className="cursor-pointer rounded border border-gray-300 px-3 py-1 text-sm text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-800"
    >
      Theme: {LABELS[theme]}
    </button>
  );
}