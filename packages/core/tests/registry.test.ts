import path from "node:path";
import { describe, expect, test } from "vitest";

import {
  buildModuleDirectoryCandidates,
  discoverModuleManifests
} from "../src/plugin-loader/registry";

describe("discoverModuleManifests", () => {
  test("loads built-in module manifests from the workspace", async () => {
    const manifests = await discoverModuleManifests();

    expect(manifests.map((manifest) => manifest.id).sort()).toEqual([
      "accounting",
      "crm",
      "hr",
      "inventory"
    ]);
  });

  test("preserves Korean-ready metadata for accounting", async () => {
    const manifests = await discoverModuleManifests();
    const accounting = manifests.find((manifest) => manifest.id === "accounting");

    expect(accounting?.requiredPermissions).toContain("write:transactions");
    expect(accounting?.dbPrefix).toBe("acct_");
  });

  test("includes the workspace modules directory when running from packages/core", () => {
    const candidates = buildModuleDirectoryCandidates(
      path.join("app", "packages", "core"),
      path.join("app", "packages", "core", "dist", "chunk.js")
    );

    expect(
      candidates.some((candidate) => candidate.endsWith(path.join("packages", "modules")))
    ).toBe(true);
  });
});
