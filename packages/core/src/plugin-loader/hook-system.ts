import type { ERPModuleCatalogItem } from "./module-api";

export function summarizeEnabledHooks(modules: ERPModuleCatalogItem[]): string[] {
  return modules
    .filter((moduleItem) => moduleItem.enabled)
    .map((moduleItem) => `${moduleItem.id}:default-hooks`);
}

