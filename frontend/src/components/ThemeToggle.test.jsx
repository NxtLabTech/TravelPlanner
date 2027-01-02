import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ThemeToggle from "./ThemeToggle.jsx";

function mockMatchMedia(initialDark) {
  let dark = initialDark;
  const listeners = new Set();

  window.matchMedia = vi.fn().mockImplementation((query) => ({
    get matches() {
      return query === "(prefers-color-scheme: dark)" && dark;
    },
    media: query,
    addEventListener: (_event, cb) => listeners.add(cb),
    removeEventListener: (_event, cb) => listeners.delete(cb),
  }));

  return (nextDark) => {
    dark = nextDark;
    listeners.forEach((cb) => cb({ matches: dark }));
  };
}

beforeEach(() => {
  localStorage.clear();
  document.documentElement.classList.remove("dark");
});

describe("ThemeToggle", () => {
  it("defaults to system and follows prefers-color-scheme", () => {
    mockMatchMedia(true);
    render(<ThemeToggle />);

    expect(screen.getByRole("button", { name: /theme: system/i })).toBeInTheDocument();
    expect(document.documentElement).toHaveClass("dark");
  });

  it("cycles through light, dark, and system and saves the choice", async () => {
    mockMatchMedia(false);
    render(<ThemeToggle />);

    const button = screen.getByRole("button", { name: /theme: system/i });
    expect(document.documentElement).not.toHaveClass("dark");

    await userEvent.click(button);
    expect(localStorage.getItem("theme")).toBe("light");
    expect(document.documentElement).not.toHaveClass("dark");
    expect(button).toHaveAccessibleName(/theme: light/i);

    await userEvent.click(button);
    expect(localStorage.getItem("theme")).toBe("dark");
    expect(document.documentElement).toHaveClass("dark");
    expect(button).toHaveAccessibleName(/theme: dark/i);

    await userEvent.click(button);
    expect(localStorage.getItem("theme")).toBe("system");
    expect(document.documentElement).not.toHaveClass("dark");
  });

  it("restores the saved theme from localStorage on mount", () => {
    localStorage.setItem("theme", "dark");
    mockMatchMedia(false);
    render(<ThemeToggle />);

    expect(screen.getByRole("button", { name: /theme: dark/i })).toBeInTheDocument();
    expect(document.documentElement).toHaveClass("dark");
  });

  it("updates when system theme changes while in system mode", () => {
    const setSystemDark = mockMatchMedia(false);
    render(<ThemeToggle />);

    expect(document.documentElement).not.toHaveClass("dark");
    act(() => setSystemDark(true));
    expect(document.documentElement).toHaveClass("dark");
  });
});