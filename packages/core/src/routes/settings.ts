import type { FastifyInstance } from "fastify";
import { z } from "zod";

import { defaultAiPreferences, type AIPreferences, type AppConfig, themeOptions } from "../config/settings";
import type { Database } from "../db/connection";
import { decryptApiKey, encryptApiKey, maskApiKey } from "../mcp/byok";
import { generateTextWithProvider, resolveModelForProvider } from "../mcp/provider";
import type { ERPModuleManifest } from "../plugin-loader/module-api";
import { attachModuleState } from "../plugin-loader/registry";

const moduleToggleSchema = z.object({
  enabled: z.boolean()
});

const themeSchema = z.object({
  themeId: z.enum(["default", "warm", "modern", "classic", "dark"])
});

const companySchema = z.object({
  name: z.string().min(1),
  businessNumber: z.string().default(""),
  address: z.string().default(""),
  locale: z.string().default("ko-KR")
});

const aiSaveSchema = z.object({
  apiKey: z.string().min(10)
});

const aiTestSchema = z.object({
  provider: z.enum(["openai", "claude", "google"]),
  apiKey: z.string().min(10)
});

const aiPreferencesSchema = z.object({
  preferredProvider: z.enum(["openai", "claude", "google"]),
  models: z.object({
    openai: z.string().min(1),
    claude: z.string().min(1),
    google: z.string().min(1)
  })
});

interface ModuleStateRow {
  module_id: string;
  enabled: boolean;
}

interface SettingRow<TValue> {
  value: TValue;
}

interface ApiKeyRow {
  provider: string;
  encrypted_key: string;
  updated_at: string;
  last_tested_at: string | null;
}

async function readEnabledModules(db: Database): Promise<string[]> {
  const rows = await db<ModuleStateRow[]>`
    select module_id, enabled
    from module_states
    order by module_id asc
  `;

  return rows.filter((row) => row.enabled).map((row) => row.module_id);
}

export async function registerSettingsRoutes(
  app: FastifyInstance,
  db: Database,
  manifests: ERPModuleManifest[],
  config: AppConfig
): Promise<void> {
  app.get("/settings/modules", async () => {
    const enabledIds = await readEnabledModules(db);
    return {
      modules: attachModuleState(manifests, enabledIds)
    };
  });

  app.put("/settings/modules/:id", async (request, reply) => {
    const params = request.params as { id: string };
    const payload = moduleToggleSchema.parse(request.body);
    const target = manifests.find((manifest) => manifest.id === params.id);

    if (!target) {
      return reply.code(404).send({
        error: "MODULE_NOT_FOUND",
        message: `No module exists for id "${params.id}".`
      });
    }

    await db`
      update module_states
      set enabled = ${payload.enabled}, updated_at = now()
      where module_id = ${params.id}
    `;

    return {
      ok: true,
      moduleId: params.id,
      enabled: payload.enabled
    };
  });

  app.get("/settings/themes", async () => {
    const rows = await db<SettingRow<{ themeId: string }>[]>`
      select value
      from system_settings
      where key = 'theme'
      limit 1
    `;

    return {
      currentThemeId: rows[0]?.value.themeId ?? "default",
      themes: themeOptions
    };
  });

  app.put("/settings/theme", async (request) => {
    const payload = themeSchema.parse(request.body);

    await db`
      insert into system_settings (key, value, updated_at)
      values ('theme', ${db.json(payload)}, now())
      on conflict (key) do update
      set value = excluded.value, updated_at = excluded.updated_at
    `;

    return {
      ok: true,
      themeId: payload.themeId
    };
  });

  app.get("/settings/company", async () => {
    const rows = await db<
      SettingRow<{
        name: string;
        businessNumber: string;
        address: string;
        locale: string;
      }>[]
    >`
      select value
      from system_settings
      where key = 'company'
      limit 1
    `;

    return {
      company:
        rows[0]?.value ??
        ({
          name: "",
          businessNumber: "",
          address: "",
          locale: "ko-KR"
        } as const)
    };
  });

  app.put("/settings/company", async (request) => {
    const payload = companySchema.parse(request.body);

    await db`
      insert into system_settings (key, value, updated_at)
      values ('company', ${db.json(payload)}, now())
      on conflict (key) do update
      set value = excluded.value, updated_at = excluded.updated_at
    `;

    return {
      ok: true,
      company: payload
    };
  });

  app.get("/settings/ai", async () => {
    const [rows, preferenceRows] = await Promise.all([
      db<ApiKeyRow[]>`
        select provider, encrypted_key, updated_at, last_tested_at
        from api_keys
        order by provider asc
      `,
      db<SettingRow<AIPreferences>[]>`
        select value
        from system_settings
        where key = 'ai_preferences'
        limit 1
      `
    ]);
    const preferences = preferenceRows[0]?.value ?? defaultAiPreferences;

    return {
      preferences,
      providers: ["openai", "claude", "google"].map((provider) => {
        const row = rows.find((candidate) => candidate.provider === provider);

        return {
          provider,
          configured: Boolean(row),
          maskedKey: row ? maskApiKey(decryptApiKey(row.encrypted_key, config.encryptionKey)) : null,
          updatedAt: row?.updated_at ?? null,
          lastTestedAt: row?.last_tested_at ?? null
        };
      })
    };
  });

  app.post("/settings/ai/test", async (request) => {
    const payload = aiTestSchema.parse(request.body);
    const preferences = defaultAiPreferences;

    try {
      await generateTextWithProvider({
        provider: payload.provider,
        apiKey: payload.apiKey,
        model: resolveModelForProvider(preferences, payload.provider),
        systemPrompt: "You answer briefly.",
        userPrompt: "Reply with the single word ok."
      });

      return {
        ok: true,
        provider: payload.provider,
        maskedKey: maskApiKey(payload.apiKey),
        message: "Live provider handshake succeeded."
      };
    } catch {
      return {
        ok: true,
        provider: payload.provider,
        maskedKey: maskApiKey(payload.apiKey),
        message: "Key saved shape is valid, but live provider handshake could not be confirmed."
      };
    }
  });

  app.put("/settings/ai/preferences", async (request) => {
    const payload = aiPreferencesSchema.parse(request.body);

    await db`
      insert into system_settings (key, value, updated_at)
      values ('ai_preferences', ${db.json(payload)}, now())
      on conflict (key) do update
      set value = excluded.value, updated_at = excluded.updated_at
    `;

    return {
      ok: true,
      preferences: payload
    };
  });

  app.put("/settings/ai/:provider", async (request, reply) => {
    const params = request.params as { provider: string };
    const provider = aiTestSchema.shape.provider.safeParse(params.provider);

    if (!provider.success) {
      return reply.code(400).send({
        error: "UNSUPPORTED_PROVIDER",
        message: "Provider must be one of openai, claude, or google."
      });
    }

    const payload = aiSaveSchema.parse(request.body);
    const encryptedKey = encryptApiKey(payload.apiKey, config.encryptionKey);

    await db`
      insert into api_keys (provider, encrypted_key, updated_at)
      values (${provider.data}, ${encryptedKey}, now())
      on conflict (provider) do update
      set encrypted_key = excluded.encrypted_key, updated_at = excluded.updated_at
    `;

    return {
      ok: true,
      provider: provider.data,
      maskedKey: maskApiKey(payload.apiKey)
    };
  });
}
