export const THEME_KEY = "aditya-content-theme";
export const THEMES = ["light", "dark", "system"];

export function readThemePreference(storage) {
  try {
    const preference = (storage ?? globalThis.localStorage).getItem(THEME_KEY);
    return THEMES.includes(preference) ? preference : "system";
  } catch {
    return "system";
  }
}

export function resolvedTheme(preference, systemDark) {
  return preference === "system" ? (systemDark ? "dark" : "light") : preference;
}
