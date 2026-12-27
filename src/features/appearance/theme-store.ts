import { create } from "zustand";

const storageKey = "paperflow.theme";
const darkQuery = "(prefers-color-scheme: dark)";
export const themePreferences = ["light", "dark", "system"] as const;
export type ThemePreference = (typeof themePreferences)[number];

function parseTheme(value: string | null): ThemePreference {
  return value === "light" || value === "dark" ? value : "system";
}

interface ThemeState {
  preference: ThemePreference;
  setPreference: (preference: ThemePreference) => void;
}

export const useTheme = create<ThemeState>((set) => ({
  preference: "system",
  setPreference: (preference) => set({ preference }),
}));

export function connectTheme(browser: Window) {
  let storedPreference: string | null = null;
  try {
    storedPreference = browser.localStorage.getItem(storageKey);
  } catch {
    // Theme controls remain usable for the current session.
  }
  useTheme.setState({ preference: parseTheme(storedPreference) });

  const system = browser.matchMedia(darkQuery);
  const applyTheme = () => {
    const { preference } = useTheme.getState();
    const dark =
      preference === "dark" || (preference === "system" && system.matches);
    browser.document.documentElement.classList.toggle("dark", dark);
  };
  applyTheme();

  let syncingStorage = false;
  const unsubscribe = useTheme.subscribe(({ preference }, previous) => {
    if (preference === previous.preference) return;
    applyTheme();
    if (syncingStorage) return;
    try {
      browser.localStorage.setItem(storageKey, preference);
    } catch {
      // Keep the selected theme active in memory.
    }
  });

  function syncStorage(event: StorageEvent) {
    if ((event.key !== storageKey && event.key !== null) || !event.storageArea)
      return;
    try {
      if (event.storageArea !== browser.localStorage) return;
    } catch {
      return;
    }
    syncingStorage = true;
    useTheme.setState({ preference: parseTheme(event.newValue) });
    syncingStorage = false;
  }

  system.addEventListener("change", applyTheme);
  browser.addEventListener("storage", syncStorage);
  return () => {
    unsubscribe();
    system.removeEventListener("change", applyTheme);
    browser.removeEventListener("storage", syncStorage);
  };
}
