import type { ERPModuleManifest } from "../plugin-loader/module-api";

const forbiddenSqlPattern =
  /\b(insert|update|delete|drop|alter|truncate|grant|revoke|merge|copy|comment|vacuum|create)\b/i;

export interface QueryPlan {
  sql: string;
  answerHint?: string;
}

export function ensureReadOnlySql(sql: string): string {
  const normalized = sql.trim().replace(/;+\s*$/g, "");

  if (!/^(select|with)\b/i.test(normalized)) {
    throw new Error("Query must be read-only.");
  }

  if (forbiddenSqlPattern.test(normalized)) {
    throw new Error("Query must be read-only.");
  }

  if (/\b(pg_catalog|information_schema|pg_)\b/i.test(normalized)) {
    throw new Error("Query cannot access internal catalog tables.");
  }

  return normalized;
}

export function extractJsonPayload(text: string): Record<string, unknown> {
  const trimmed = text.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch?.[1]?.trim() ?? trimmed;

  return JSON.parse(candidate) as Record<string, unknown>;
}

export function parseQueryPlan(text: string): QueryPlan {
  const payload = extractJsonPayload(text);
  const sql = payload.sql;

  if (typeof sql !== "string" || sql.trim().length === 0) {
    throw new Error("Model response did not include a SQL string.");
  }

  return {
    sql: ensureReadOnlySql(sql),
    answerHint: typeof payload.answerHint === "string" ? payload.answerHint : undefined
  };
}

export function buildSchemaReference(manifests: ERPModuleManifest[]): string {
  return [
    "Database schema reference:",
    "- module_states(module_id text, enabled boolean, updated_at timestamptz)",
    "- system_settings(key text, value jsonb, updated_at timestamptz)",
    "- api_keys(provider text, encrypted_key text, updated_at timestamptz, last_tested_at timestamptz)",
    "- acct_chart_of_accounts(code text, name text, category text, kind text, is_system boolean)",
    "- acct_invoices(id serial, invoice_number text, customer_name text, issue_date date, due_date date, amount_krw integer, status text, memo text, created_at timestamptz)",
    "- inv_items(id serial, sku text, name text, quantity_on_hand integer, reorder_point integer, unit_cost_krw integer, location text)",
    "- hr_employees(id serial, name text, department text, position text, monthly_salary_krw integer, insurance_eligible boolean, employment_status text)",
    "- crm_opportunities(id serial, title text, company_name text, stage text, amount_krw integer, owner text, expected_close_date date)",
    "- Future built-in modules available: " + manifests.map((manifest) => manifest.id).join(", "),
    "Rules: query only the tables above, output valid PostgreSQL read-only SQL, add LIMIT 50 unless aggregate."
  ].join("\n");
}

export function buildPlanningPrompt(
  question: string,
  schemaReference: string
): { systemPrompt: string; userPrompt: string } {
  return {
    systemPrompt:
      "You are an ERP analytics planner. Return JSON only with keys sql and answerHint. sql must be a single read-only PostgreSQL statement.",
    userPrompt: `${schemaReference}\n\nUser question: ${question}\nReturn JSON only.`
  };
}

export function buildSummaryPrompt(
  question: string,
  sql: string,
  rows: unknown[]
): { systemPrompt: string; userPrompt: string } {
  return {
    systemPrompt:
      "You summarize ERP query results for operators. Answer in concise Korean with concrete numbers and no markdown table.",
    userPrompt: [`Question: ${question}`, `SQL: ${sql}`, `Rows: ${JSON.stringify(rows)}`].join("\n")
  };
}

export function buildLocalSummary(question: string, rows: unknown[]): string {
  return `질문 "${question}"에 대해 ${rows.length}건의 결과를 찾았습니다.`;
}
