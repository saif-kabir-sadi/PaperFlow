import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { connectTheme, useTheme } from "@/features/appearance/theme-store";

const storageKey = "paperflow.theme";
let disconnect: (() => void) | undefined;
let media: EventTarget & { matches: boolean };

beforeEach(() => {
  media = Object.assign(new EventTarget(), { matches: false });
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => media),
  );
  localStorage.clear();
});

afterEach(() => {
  disconnect?.();
  disconnect = undefined;
  document.documentElement.classList.remove("dark");
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function setSystemDark(matches: boolean) {
  media.matches = matches;
  media.dispatchEvent(new Event("change"));
}

describe("theme preference", () => {
  it("loads and saves a choice and ignores system changes for an explicit theme", () => {
    localStorage.setItem(storageKey, "dark");
    disconnect = connectTheme(window);
    expect(useTheme.getState().preference).toBe("dark");
    expect(document.documentElement).toHaveClass("dark");

    useTheme.getState().setPreference("light");
    setSystemDark(true);
    expect(document.documentElement).not.toHaveClass("dark");
    expect(localStorage.getItem(storageKey)).toBe("light");
  });

  it("falls back to System for an invalid saved value and responds to device changes", () => {
    localStorage.setItem(storageKey, "invalid");
    disconnect = connectTheme(window);
    expect(useTheme.getState().preference).toBe("system");

    setSystemDark(true);
    expect(document.documentElement).toHaveClass("dark");
    setSystemDark(false);
    expect(document.documentElement).not.toHaveClass("dark");
  });

  it("keeps explicit theme selection usable when storage is blocked", () => {
    vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
      throw new DOMException("Storage is disabled", "SecurityError");
    });
    disconnect = connectTheme(window);
    useTheme.getState().setPreference("dark");
    expect(document.documentElement).toHaveClass("dark");
  });

  it("syncs external storage changes without writing back", () => {
    disconnect = connectTheme(window);
    const write = vi.spyOn(Storage.prototype, "setItem");
    window.dispatchEvent(
      new StorageEvent("storage", {
        key: storageKey,
        newValue: "dark",
        storageArea: localStorage,
      }),
    );
    expect(document.documentElement).toHaveClass("dark");
    expect(write).not.toHaveBeenCalled();
  });
});
