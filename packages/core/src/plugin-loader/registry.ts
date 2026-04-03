import { access, readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import type { DashboardWidget, ERPModuleCatalogItem, ERPModuleManifest, NavigationItem } from "./module-api";

export function buildModuleDirectoryCandidates(
  cwd: string = process.cwd(),
  importUrl: URL | string = import.meta.url
): string[] {
  const importPath =
    typeof importUrl === "string" && !importUrl.startsWith("file:")
      ? path.resolve(importUrl)
      : fileURLToPath(importUrl);
  const importDirectory = path.dirname(importPath);

  return Array.from(
    new Set([
      path.resolve(cwd, "packages", "modules"),
      path.resolve(cwd, "..", "modules"),
      path.resolve(cwd, "..", "..", "packages", "modules"),
      path.resolve(importDirectory, "..", "..", "..", "modules"),
      path.resolve(importDirectory, "..", "..", "..", "..", "packages", "modules"),
      path.resolve(importDirectory, "..", "..", "modules")
    ])
  );
}

async function resolveModulesDirectory(): Promise<string> {
  const candidates = buildModuleDirectoryCandidates();

  for (const candidate of candidates) {
    try {
      await access(candidate);
      return candidate;
    } catch {
      continue;
    }
  }

  throw new Error(`Unable to locate packages/modules. Checked: ${candidates.join(", ")}`);
}

function createNavigationItems(manifest: ERPModuleManifest): NavigationItem[] {
  return [
    {
      id: `${manifest.id}-home`,
      href: `/${manifest.id}`,
      label: manifest.name
    }
  ];
}

function createWidgets(manifest: ERPModuleManifest, enabled: boolean): DashboardWidget[] {
  return [
    {
      id: `${manifest.id}-status`,
      title: manifest.name,
      value: enabled ? "Enabled" : "Disabled",
      description: manifest.description
    }
  ];
}

export async function discoverModuleManifests(): Promise<ERPModuleManifest[]> {
  const modulesDirectory = await resolveModulesDirectory();
  const entries = await readdir(modulesDirectory, { withFileTypes: true });
  const manifests = await Promise.all(
    entries
      .filter((entry) => entry.isDirectory())
      .map(async (entry) => {
        const filePath = path.join(modulesDirectory, entry.name, "manifest.json");
        const raw = await readFile(filePath, "utf8");

        return JSON.parse(raw) as ERPModuleManifest;
      })
  );

  return manifests.sort((left, right) => left.id.localeCompare(right.id));
}

export function attachModuleState(
  manifests: ERPModuleManifest[],
  enabledIds: Iterable<string>
): ERPModuleCatalogItem[] {
  const enabledSet = new Set(enabledIds);

  return manifests.map((manifest) => {
    const enabled = enabledSet.has(manifest.id);

    return {
      ...manifest,
      enabled,
      navigation: createNavigationItems(manifest),
      widgets: createWidgets(manifest, enabled)
    };
  });
}
