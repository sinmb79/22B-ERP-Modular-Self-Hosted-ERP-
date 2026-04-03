import { describe, expect, test } from "vitest";

import { resolveThemeById, themeCatalog } from "../src/lib/theme";

describe("themeCatalog", () => {
  test("exposes the five baseline theme presets", () => {
    expect(themeCatalog.map((theme) => theme.id)).toEqual([
      "default",
      "warm",
      "modern",
      "classic",
      "dark"
    ]);
  });

  test("falls back to the default theme for unknown ids", () => {
    expect(resolveThemeById("missing-theme").id).toBe("default");
    expect(resolveThemeById("warm").label).toBe("Warm");
  });
});

