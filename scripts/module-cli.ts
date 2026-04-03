import { closeDatabase, getDatabase } from "../packages/core/src/db/connection";
import { loadConfig } from "../packages/core/src/config/settings";
import {
  getModuleEnabledState,
  parseModuleCliArgs
} from "../packages/core/src/plugin-loader/cli";
import { attachModuleState, discoverModuleManifests } from "../packages/core/src/plugin-loader/registry";

interface ModuleStateRow {
  module_id: string;
  enabled: boolean;
}

async function main() {
  const parsed = parseModuleCliArgs(process.argv.slice(2));
  const config = loadConfig();
  const db = getDatabase(config);
  const manifests = await discoverModuleManifests();

  try {
    if (parsed.action === "list") {
      const rows = await db<ModuleStateRow[]>`
        select module_id, enabled
        from module_states
        order by module_id asc
      `;
      const modules = attachModuleState(
        manifests,
        rows.filter((row) => row.enabled).map((row) => row.module_id)
      );

      for (const moduleItem of modules) {
        console.log(
          `${moduleItem.enabled ? "[enabled]" : "[disabled]"} ${moduleItem.id} - ${moduleItem.description}`
        );
      }

      return;
    }

    const moduleId = parsed.moduleId;
    const enabled = getModuleEnabledState(parsed.action);
    const moduleExists = manifests.some((manifest) => manifest.id === moduleId);

    if (!moduleId || enabled === null) {
      throw new Error("Mutation commands require a module id.");
    }

    if (!moduleExists) {
      throw new Error(`Unknown module id: ${moduleId}`);
    }

    await db`
      insert into module_states (module_id, enabled, updated_at)
      values (${moduleId}, ${enabled}, now())
      on conflict (module_id) do update
      set enabled = excluded.enabled, updated_at = excluded.updated_at
    `;

    console.log(`${enabled ? "Enabled" : "Disabled"} module: ${moduleId}`);
  } finally {
    await closeDatabase();
  }
}

main().catch(async (error) => {
  console.error(error instanceof Error ? error.message : String(error));
  await closeDatabase();
  process.exit(1);
});

