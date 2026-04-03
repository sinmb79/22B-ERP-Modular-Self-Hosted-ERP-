import { defaultAiPreferences, type AppConfig } from "../config/settings";
import type { Database } from "./connection";
import type { ERPModuleManifest } from "../plugin-loader/module-api";
import { hashPassword } from "../auth/session";
import { buildInvoiceNumber, defaultChartOfAccounts } from "../modules/accounting";

export async function ensureSchema(
  db: Database,
  config: AppConfig,
  manifests: ERPModuleManifest[]
): Promise<void> {
  await db`
    create table if not exists users (
      id serial primary key,
      email text unique not null,
      name text not null,
      password_hash text not null,
      created_at timestamptz not null default now()
    )
  `;

  await db`
    create table if not exists module_states (
      module_id text primary key,
      enabled boolean not null default false,
      updated_at timestamptz not null default now()
    )
  `;

  await db`
    create table if not exists system_settings (
      key text primary key,
      value jsonb not null,
      updated_at timestamptz not null default now()
    )
  `;

  await db`
    create table if not exists api_keys (
      provider text primary key,
      encrypted_key text not null,
      updated_at timestamptz not null default now(),
      last_tested_at timestamptz
    )
  `;

  await db`
    create table if not exists acct_chart_of_accounts (
      code text primary key,
      name text not null,
      category text not null,
      kind text not null,
      is_system boolean not null default true
    )
  `;

  await db`
    create table if not exists acct_invoices (
      id serial primary key,
      invoice_number text unique not null,
      customer_name text not null,
      issue_date date not null,
      due_date date not null,
      amount_krw integer not null,
      status text not null,
      memo text not null default '',
      created_at timestamptz not null default now()
    )
  `;

  await db`
    create table if not exists inv_items (
      id serial primary key,
      sku text unique not null,
      name text not null,
      quantity_on_hand integer not null,
      reorder_point integer not null,
      unit_cost_krw integer not null,
      location text not null
    )
  `;

  await db`
    create table if not exists hr_employees (
      id serial primary key,
      name text not null,
      department text not null,
      position text not null,
      monthly_salary_krw integer not null,
      insurance_eligible boolean not null default true,
      employment_status text not null
    )
  `;

  await db`
    create table if not exists crm_opportunities (
      id serial primary key,
      title text not null,
      company_name text not null,
      stage text not null,
      amount_krw integer not null,
      owner text not null,
      expected_close_date date not null
    )
  `;

  const seededPasswordHash = await hashPassword(config.seedPassword);

  await db`
    insert into users (email, name, password_hash)
    values (${config.seedEmail}, ${"ERP Admin"}, ${seededPasswordHash})
    on conflict (email) do nothing
  `;

  for (const manifest of manifests) {
    await db`
      insert into module_states (module_id, enabled)
      values (${manifest.id}, ${false})
      on conflict (module_id) do nothing
    `;
  }

  await db`
    insert into system_settings (key, value)
    values ('theme', ${db.json({ themeId: "default" })})
    on conflict (key) do nothing
  `;

  await db`
    insert into system_settings (key, value)
    values (
      'company',
      ${db.json({
        name: "22B Labs",
        businessNumber: "",
        address: "",
        locale: "ko-KR"
      })}
    )
    on conflict (key) do nothing
  `;

  await db`
    insert into system_settings (key, value)
    values ('ai_preferences', ${db.json(defaultAiPreferences)})
    on conflict (key) do nothing
  `;

  for (const account of defaultChartOfAccounts) {
    await db`
      insert into acct_chart_of_accounts (code, name, category, kind, is_system)
      values (${account.code}, ${account.name}, ${account.category}, ${account.kind}, ${true})
      on conflict (code) do nothing
    `;
  }

  await db`
    insert into acct_invoices (invoice_number, customer_name, issue_date, due_date, amount_krw, status, memo)
    values
      (${buildInvoiceNumber("2026-04-02", 1)}, ${"22B Media"}, ${"2026-04-02"}, ${"2026-04-12"}, ${880000}, ${"issued"}, ${"Launch visual concept package"}),
      (${buildInvoiceNumber("2026-04-03", 2)}, ${"22B Retail"}, ${"2026-04-03"}, ${"2026-04-15"}, ${420000}, ${"paid"}, ${"Merch planning advisory"})
    on conflict (invoice_number) do nothing
  `;

  await db`
    insert into inv_items (sku, name, quantity_on_hand, reorder_point, unit_cost_krw, location)
    values
      ('INV-001', 'Canvas Tote', 32, 10, 12000, 'Seoul'),
      ('INV-002', 'Sticker Pack', 5, 8, 2000, 'Seoul')
    on conflict (sku) do nothing
  `;

  await db`
    insert into hr_employees (name, department, position, monthly_salary_krw, insurance_eligible, employment_status)
    values
      ('Kim Mina', 'Operations', 'Lead', 4200000, true, 'active'),
      ('Park Joon', 'Production', 'Editor', 3600000, false, 'on_leave')
    on conflict do nothing
  `;

  await db`
    insert into crm_opportunities (title, company_name, stage, amount_krw, owner, expected_close_date)
    values
      ('Spring launch', 'Studio A', 'proposal', 3200000, 'Kim', '2026-04-22'),
      ('Retail content pack', 'Retail B', 'won', 1500000, 'Lee', '2026-04-10')
    on conflict do nothing
  `;
}
