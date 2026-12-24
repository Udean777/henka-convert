import type { Language } from "$lib/i18n/messages";

export type ThemePreference = "light" | "dark" | "system";
export type Preferences = ReturnType<typeof createPreferences>;

function isThemePreference(value: string | null): value is ThemePreference {
  return value === "light" || value === "dark" || value === "system";
}

export function createPreferences() {
  const state = $state({
    language: "en" as Language,
    theme: "light" as ThemePreference,
    dark: false,
  });

  function resolveDark(theme: ThemePreference): boolean {
    if (theme === "dark") return true;
    if (theme === "system" && typeof window !== "undefined") {
      return window.matchMedia("(prefers-color-scheme: dark)").matches;
    }
    return false;
  }

  function applyTheme(theme: ThemePreference) {
    state.theme = theme;
    state.dark = resolveDark(theme);
    if (typeof document !== "undefined") {
      document.documentElement.classList.toggle("dark", state.dark);
      document.documentElement.dataset.theme = state.dark ? "dark" : "light";
    }
  }

  return {
    get language() {
      return state.language;
    },
    get theme() {
      return state.theme;
    },
    get dark() {
      return state.dark;
    },
    initialize() {
      try {
        const savedLanguage = localStorage.getItem("kovert-language");
        if (savedLanguage === "id" || savedLanguage === "en") {
          state.language = savedLanguage;
        }
        const savedTheme = localStorage.getItem("kovert-theme");
        if (isThemePreference(savedTheme)) {
          state.theme = savedTheme;
        } else {
          state.theme = "light";
        }
      } catch {
        // Keep the defaults when browser storage is unavailable.
      }

      document.documentElement.lang = state.language;
      applyTheme(state.theme);

      const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
      const handleSystemChange = () => {
        if (state.theme === "system") {
          applyTheme("system");
        }
      };
      mediaQuery.addEventListener("change", handleSystemChange);
      return () => {
        mediaQuery.removeEventListener("change", handleSystemChange);
      };
    },
    setLanguage(language: Language) {
      state.language = language;
      document.documentElement.lang = language;
      try {
        localStorage.setItem("kovert-language", language);
      } catch {
        // The choice still applies until this page is closed.
      }
    },
    setTheme(theme: ThemePreference) {
      applyTheme(theme);
      try {
        localStorage.setItem("kovert-theme", theme);
      } catch {
        // The choice still applies until this page is closed.
      }
    },
  };
}
