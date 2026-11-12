import test from "node:test";
import assert from "node:assert/strict";
import { THEME_KEY, readThemePreference, resolvedTheme } from "../src/lib/theme.js";

test("theme preference persists only recognized values", () => {
  const storage = { getItem: (key) => key === THEME_KEY ? "dark" : null };
  assert.equal(readThemePreference(storage), "dark");
  assert.equal(readThemePreference({ getItem: () => "unknown" }), "system");
});

test("system appearance follows the device while explicit choices do not", () => {
  assert.equal(resolvedTheme("system", true), "dark");
  assert.equal(resolvedTheme("system", false), "light");
  assert.equal(resolvedTheme("light", true), "light");
  assert.equal(resolvedTheme("dark", false), "dark");
});
