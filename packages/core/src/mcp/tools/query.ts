import { defaultAiPreferences, type AIPreferences, type AIProviderId } from "../../config/settings";
import type { Database } from "../../db/connection";
import type { ERPModuleManifest } from "../../plugin-loader/module-api";
import { decryptApiKey } from "../byok";
import { generateTextWithProvider, resolveModelForProvider } from "../provider";
import {
  buildLocalSummary,
  buildPlanningPrompt,
  buildSchemaReference,
  buildSummaryPrompt,
  parseQueryPlan
} from "../query-planner";

interface ThemeRow {
  value: {
    themeId: string;
  };
}

interface CompanyRow {
  value: {
    name: string;
    businessNumber: string;
    address: string;
    locale: string;
  };
}

interface ModuleStateRow {
  module_id: string;
  enabled: boolean;
}

interface ApiKeyRow {
  provider: AIProviderId;
  encrypted_key: string;
}

interface SettingRow<TValue> {
  value: TValue;
}

interface OutstandingInvoiceRow {
  invoice_number: string;
  customer_name: string;
  amount_krw: number;
  status: string;
}

async function runFallbackQuery(
  db: Database,
  manifests: ERPModuleManifest[],
  question: string
): Promise<{ summary: string; data: unknown }> {
  const normalized = question.toLowerCase();

  if (normalized.includes("module") || normalized.includes("모듈")) {
    const rows = await db<ModuleStateRow[]>`
      select module_id, enabled
      from module_states
      order by module_id asc
    `;
    const enabledCount = rows.filter((row) => row.enabled).length;

    return {
      summary: `${enabledCount} of ${rows.length} modules are enabled.`,
      data: rows
    };
  }

  if (normalized.includes("theme") || normalized.includes("테마")) {
    const rows = await db<ThemeRow[]>`
      select value
      from system_settings
      where key = 'theme'
      limit 1
    `;
    const themeId = rows[0]?.value.themeId ?? "default";

    return {
      summary: `Current workspace theme is ${themeId}.`,
      data: { themeId }
    };
  }

  if (normalized.includes("company") || normalized.includes("회사")) {
    const rows = await db<CompanyRow[]>`
      select value
      from system_settings
      where key = 'company'
      limit 1
    `;
    const company = rows[0]?.value ?? null;

    return {
      summary: company
        ? `Company profile is set to ${company.name}.`
        : "Company profile has not been configured yet.",
      data: company
    };
  }

  if (
    normalized.includes("invoice") ||
    normalized.includes("미수") ||
    normalized.includes("outstanding") ||
    normalized.includes("open invoice")
  ) {
    const rows = await db<OutstandingInvoiceRow[]>`
      select invoice_number, customer_name, amount_krw, status
      from acct_invoices
      where status <> 'paid'
      order by issue_date desc, id desc
    `;
    const outstandingAmountKrw = rows.reduce((sum, row) => sum + row.amount_krw, 0);

    return {
      summary: `미수 인보이스 ${rows.length}건, 합계 KRW ${outstandingAmountKrw.toLocaleString("en-US")}입니다.`,
      data: rows
    };
  }

  return {
    summary:
      "Natural-language querying is ready, but no provider key is configured yet. Falling back to built-in ERP questions.",
    data: {
      supportedQuestions: [
        "How many modules are enabled?",
        "Which theme is active?",
        "What company profile is configured?",
        "How many accounting invoices are still open?"
      ],
      availableModules: manifests.map((manifest) => manifest.id)
    }
  };
}

async function readAiPreferences(db: Database): Promise<AIPreferences> {
  const rows = await db<SettingRow<AIPreferences>[]>`
    select value
    from system_settings
    where key = 'ai_preferences'
    limit 1
  `;

  return rows[0]?.value ?? defaultAiPreferences;
}

async function readProviderApiKey(
  db: Database,
  provider: AIProviderId,
  encryptionKey: string
): Promise<string | null> {
  const rows = await db<ApiKeyRow[]>`
    select provider, encrypted_key
    from api_keys
    where provider = ${provider}
    limit 1
  `;
  const row = rows[0];

  return row ? decryptApiKey(row.encrypted_key, encryptionKey) : null;
}

export async function runQueryTool(
  db: Database,
  manifests: ERPModuleManifest[],
  question: string,
  encryptionKey: string
): Promise<{ summary: string; data: unknown; sql?: string; provider?: AIProviderId | "fallback" }> {
  const preferences = await readAiPreferences(db);
  const preferredProvider = preferences.preferredProvider;
  const apiKey = await readProviderApiKey(db, preferredProvider, encryptionKey);

  if (!apiKey) {
    const fallback = await runFallbackQuery(db, manifests, question);
    return {
      ...fallback,
      provider: "fallback"
    };
  }

  try {
    const schemaReference = buildSchemaReference(manifests);
    const planningPrompt = buildPlanningPrompt(question, schemaReference);
    const model = resolveModelForProvider(preferences, preferredProvider);
    const planningText = await generateTextWithProvider({
      provider: preferredProvider,
      apiKey,
      model,
      systemPrompt: planningPrompt.systemPrompt,
      userPrompt: planningPrompt.userPrompt
    });
    const plan = parseQueryPlan(planningText);
    const rows = await db.unsafe(plan.sql);
    const summaryPrompt = buildSummaryPrompt(question, plan.sql, rows);
    const summary = await generateTextWithProvider({
      provider: preferredProvider,
      apiKey,
      model,
      systemPrompt: summaryPrompt.systemPrompt,
      userPrompt: summaryPrompt.userPrompt
    });

    return {
      summary,
      data: rows,
      sql: plan.sql,
      provider: preferredProvider
    };
  } catch {
    const fallback = await runFallbackQuery(db, manifests, question);
    return {
      ...fallback,
      summary: buildLocalSummary(question, Array.isArray(fallback.data) ? fallback.data : [fallback.data]),
      provider: "fallback"
    };
  }
}
