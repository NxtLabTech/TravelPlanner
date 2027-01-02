import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ThemeToggle from "./ThemeToggle.jsx";

function mockMatchMedia(prefersDark) {
  let listener = null;
  const mediaQuery = {
    matches: prefersDark,
    addEventListener: vi.fn((event, cb) => {
      if (event === "change") listener = cb;
    }),
    removeEventListener: vi.fn(),
  };
  vi.stubGlobal("matchMedia", vi.fn(() => mediaQuery));
  return {
    setDark(nextDark) {
      mediaQuery.matches = nextDark;
      listener?.({ matches: nextDark });
    },
  };
}

describe("ThemeToggle", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove("dark");
    vi.unstubAllGlobals();
  });

  it("defaults to system theme and follows dark OS preference", () => {
    mockMatchMedia(true);
    render(<ThemeToggle />);

    expect(screen.getByRole("button", { name: /theme: system/i })).toBeInTheDocument();
    expect(document.documentElement).toHaveClass("dark");
    expect(localStorage.getItem("theme")).toBe("system");
  });

  it("cycles through system, light, and dark and saves to localStorage", async () => {
    mockMatchMedia(true);
    render(<ThemeToggle />);
    const button = screen.getByRole("button", { name: /theme:/i });

    await userEvent.click(button);
    expect(button).toHaveAccessibleName(/theme: light/i);
    expect(document.documentElement).not.toHaveClass("dark");
    expect(localStorage.getItem("theme")).toBe("light");

    await userEvent.click(button);
    expect(button).toHaveAccessibleName(/theme: dark/i);
    expect(document.documentElement).toHaveClass("dark");
    expect(localStorage.getItem("theme")).toBe("dark");

    await userEvent.click(button);
    expect(button).toHaveAccessibleName(/theme: system/i);
    expect(localStorage.getItem("theme")).toBe("system");
  });

  it("restores the saved theme from localStorage", () => {
    mockMatchMedia(false);
    localStorage.setItem("theme", "dark");
    render(<ThemeToggle />);

    expect(screen.getByRole("button", { name: /theme: dark/i })).toBeInTheDocument();
    expect(document.documentElement).toHaveClass("dark");
  });

  it("updates when the system preference changes in system mode", () => {
    const media = mockMatchMedia(false);
    render(<ThemeToggle />);
    expect(document.documentElement).not.toHaveClass("dark");

    act(() => media.setDark(true));
    expect(document.documentElement).toHaveClass("dark");
  });
});