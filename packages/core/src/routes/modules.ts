import type { FastifyInstance } from "fastify";
import { z } from "zod";

import type { Database } from "../db/connection";
import {
  buildAccountingModuleDetails,
  buildInvoiceNumber,
  type AccountingAccount,
  type AccountingInvoice
} from "../modules/accounting";
import {
  calculateVatEstimate,
  defaultComplianceProfile,
  sumPayrollBurden
} from "../modules/compliance";
import { buildCrmDetails, type OpportunityRecord, type OpportunityStage } from "../modules/crm";
import { buildHrDetails, type EmployeeRecord, type EmploymentStatus } from "../modules/hr";
import { buildInventoryDetails, type InventoryItem } from "../modules/inventory";
import type { ERPModuleManifest } from "../plugin-loader/module-api";
import { attachModuleState } from "../plugin-loader/registry";

interface ModuleStateRow {
  module_id: string;
  enabled: boolean;
}

interface AccountingAccountRow {
  code: string;
  name: string;
  category: AccountingAccount["category"];
  kind: AccountingAccount["kind"];
}

interface AccountingInvoiceRow {
  id: number;
  invoice_number: string;
  customer_name: string;
  issue_date: string;
  due_date: string;
  amount_krw: number;
  status: AccountingInvoice["status"];
  memo: string;
}

interface InventoryItemRow {
  id: number;
  sku: string;
  name: string;
  quantity_on_hand: number;
  reorder_point: number;
  unit_cost_krw: number;
  location: string;
}

interface EmployeeRow {
  id: number;
  name: string;
  department: string;
  position: string;
  monthly_salary_krw: number;
  insurance_eligible: boolean;
  employment_status: EmploymentStatus;
}

interface OpportunityRow {
  id: number;
  title: string;
  company_name: string;
  stage: OpportunityStage;
  amount_krw: number;
  owner: string;
  expected_close_date: string;
}

const createInvoiceSchema = z.object({
  customerName: z.string().min(1),
  issueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  amountKrw: z.number().int().positive(),
  memo: z.string().default(""),
  status: z.enum(["draft", "issued", "paid"]).default("issued")
});

const createInventoryItemSchema = z.object({
  sku: z.string().min(1),
  name: z.string().min(1),
  quantityOnHand: z.number().int().min(0),
  reorderPoint: z.number().int().min(0),
  unitCostKrw: z.number().int().min(0),
  location: z.string().min(1)
});

const createEmployeeSchema = z.object({
  name: z.string().min(1),
  department: z.string().min(1),
  position: z.string().min(1),
  monthlySalaryKrw: z.number().int().positive(),
  insuranceEligible: z.boolean().default(true),
  employmentStatus: z.enum(["active", "on_leave", "inactive"]).default("active")
});

const createOpportunitySchema = z.object({
  title: z.string().min(1),
  companyName: z.string().min(1),
  stage: z.enum(["lead", "proposal", "negotiation", "won", "lost"]).default("lead"),
  amountKrw: z.number().int().positive(),
  owner: z.string().min(1),
  expectedCloseDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
});

function mapAccountingAccount(row: AccountingAccountRow): AccountingAccount {
  return {
    code: row.code,
    name: row.name,
    category: row.category,
    kind: row.kind
  };
}

function mapAccountingInvoice(row: AccountingInvoiceRow): AccountingInvoice {
  return {
    id: row.id,
    invoiceNumber: row.invoice_number,
    customerName: row.customer_name,
    issueDate: row.issue_date,
    dueDate: row.due_date,
    amountKrw: row.amount_krw,
    status: row.status,
    memo: row.memo
  };
}

function mapInventoryItem(row: InventoryItemRow): InventoryItem {
  return {
    id: row.id,
    sku: row.sku,
    name: row.name,
    quantityOnHand: row.quantity_on_hand,
    reorderPoint: row.reorder_point,
    unitCostKrw: row.unit_cost_krw,
    location: row.location
  };
}

function mapEmployee(row: EmployeeRow): EmployeeRecord {
  return {
    id: row.id,
    name: row.name,
    department: row.department,
    position: row.position,
    monthlySalaryKrw: row.monthly_salary_krw,
    insuranceEligible: row.insurance_eligible,
    employmentStatus: row.employment_status
  };
}

function mapOpportunity(row: OpportunityRow): OpportunityRecord {
  return {
    id: row.id,
    title: row.title,
    companyName: row.company_name,
    stage: row.stage,
    amountKrw: row.amount_krw,
    owner: row.owner,
    expectedCloseDate: row.expected_close_date
  };
}

async function readAccountingModuleDetails(db: Database) {
  const [accountRows, invoiceRows] = await Promise.all([
    db<AccountingAccountRow[]>`
      select code, name, category, kind
      from acct_chart_of_accounts
      order by code asc
    `,
    db<AccountingInvoiceRow[]>`
      select id, invoice_number, customer_name, issue_date::text, due_date::text, amount_krw, status, memo
      from acct_invoices
      order by issue_date desc, id desc
    `
  ]);
  const details = buildAccountingModuleDetails(
    accountRows.map(mapAccountingAccount),
    invoiceRows.map(mapAccountingInvoice)
  );

  return {
    kind: "accounting" as const,
    ...details,
    compliance: {
      vatEstimate: calculateVatEstimate(details.summary.totalAmountKrw, defaultComplianceProfile)
    }
  };
}

async function readInventoryModuleDetails(db: Database) {
  const rows = await db<InventoryItemRow[]>`
    select id, sku, name, quantity_on_hand, reorder_point, unit_cost_krw, location
    from inv_items
    order by sku asc
  `;

  return {
    kind: "inventory" as const,
    ...buildInventoryDetails(rows.map(mapInventoryItem))
  };
}

async function readHrModuleDetails(db: Database) {
  const rows = await db<EmployeeRow[]>`
    select id, name, department, position, monthly_salary_krw, insurance_eligible, employment_status
    from hr_employees
    order by name asc
  `;
  const details = buildHrDetails(rows.map(mapEmployee));
  const eligibleSalaries = details.employees
    .filter((employee) => employee.insuranceEligible && employee.employmentStatus !== "inactive")
    .map((employee) => employee.monthlySalaryKrw);

  return {
    kind: "hr" as const,
    ...details,
    compliance: sumPayrollBurden(eligibleSalaries, defaultComplianceProfile)
  };
}

async function readCrmModuleDetails(db: Database) {
  const rows = await db<OpportunityRow[]>`
    select id, title, company_name, stage, amount_krw, owner, expected_close_date::text
    from crm_opportunities
    order by expected_close_date asc, id asc
  `;

  return {
    kind: "crm" as const,
    ...buildCrmDetails(rows.map(mapOpportunity))
  };
}

async function readModuleDetails(db: Database, moduleId: string) {
  if (moduleId === "accounting") {
    return readAccountingModuleDetails(db);
  }

  if (moduleId === "inventory") {
    return readInventoryModuleDetails(db);
  }

  if (moduleId === "hr") {
    return readHrModuleDetails(db);
  }

  if (moduleId === "crm") {
    return readCrmModuleDetails(db);
  }

  return null;
}

export async function registerModuleRoutes(
  app: FastifyInstance,
  db: Database,
  manifests: ERPModuleManifest[]
): Promise<void> {
  app.get("/modules/accounting/summary", async () => {
    const details = await readAccountingModuleDetails(db);

    return {
      summary: details.summary
    };
  });

  app.get("/modules/accounting/chart-of-accounts", async () => {
    const details = await readAccountingModuleDetails(db);

    return {
      chartOfAccounts: details.chartOfAccounts
    };
  });

  app.get("/modules/accounting/invoices", async () => {
    const details = await readAccountingModuleDetails(db);

    return {
      invoices: details.invoices
    };
  });

  app.post("/modules/accounting/invoices", async (request, reply) => {
    const payload = createInvoiceSchema.parse(request.body);
    const inserted = await db<{ id: number }[]>`
      insert into acct_invoices (invoice_number, customer_name, issue_date, due_date, amount_krw, status, memo)
      values (${`TMP-${Date.now()}`}, ${payload.customerName}, ${payload.issueDate}, ${payload.dueDate}, ${payload.amountKrw}, ${payload.status}, ${payload.memo})
      returning id
    `;
    const nextId = inserted[0]?.id;

    if (!nextId) {
      return reply.code(500).send({
        error: "INVOICE_CREATE_FAILED",
        message: "Unable to create accounting invoice."
      });
    }

    const invoiceNumber = buildInvoiceNumber(payload.issueDate, nextId);

    await db`
      update acct_invoices
      set invoice_number = ${invoiceNumber}
      where id = ${nextId}
    `;

    return reply.code(201).send({
      ok: true,
      invoiceNumber
    });
  });

  app.get("/modules/inventory/items", async () => {
    const details = await readInventoryModuleDetails(db);
    return { items: details.items };
  });

  app.post("/modules/inventory/items", async (request, reply) => {
    const payload = createInventoryItemSchema.parse(request.body);
    await db`
      insert into inv_items (sku, name, quantity_on_hand, reorder_point, unit_cost_krw, location)
      values (${payload.sku}, ${payload.name}, ${payload.quantityOnHand}, ${payload.reorderPoint}, ${payload.unitCostKrw}, ${payload.location})
    `;

    return reply.code(201).send({ ok: true, sku: payload.sku });
  });

  app.get("/modules/hr/employees", async () => {
    const details = await readHrModuleDetails(db);
    return { employees: details.employees };
  });

  app.post("/modules/hr/employees", async (request, reply) => {
    const payload = createEmployeeSchema.parse(request.body);
    await db`
      insert into hr_employees (name, department, position, monthly_salary_krw, insurance_eligible, employment_status)
      values (${payload.name}, ${payload.department}, ${payload.position}, ${payload.monthlySalaryKrw}, ${payload.insuranceEligible}, ${payload.employmentStatus})
    `;

    return reply.code(201).send({ ok: true, name: payload.name });
  });

  app.get("/modules/crm/opportunities", async () => {
    const details = await readCrmModuleDetails(db);
    return { opportunities: details.opportunities };
  });

  app.post("/modules/crm/opportunities", async (request, reply) => {
    const payload = createOpportunitySchema.parse(request.body);
    await db`
      insert into crm_opportunities (title, company_name, stage, amount_krw, owner, expected_close_date)
      values (${payload.title}, ${payload.companyName}, ${payload.stage}, ${payload.amountKrw}, ${payload.owner}, ${payload.expectedCloseDate})
    `;

    return reply.code(201).send({ ok: true, title: payload.title });
  });

  app.get("/modules/:id", async (request, reply) => {
    const params = request.params as { id: string };
    const rows = await db<ModuleStateRow[]>`
      select module_id, enabled
      from module_states
      order by module_id asc
    `;
    const modules = attachModuleState(
      manifests,
      rows.filter((row) => row.enabled).map((row) => row.module_id)
    );
    const moduleItem = modules.find((candidate) => candidate.id === params.id);

    if (!moduleItem) {
      return reply.code(404).send({
        error: "MODULE_NOT_FOUND",
        message: `No module exists for id "${params.id}".`
      });
    }

    const details = await readModuleDetails(db, params.id);

    return {
      module: moduleItem,
      routes: moduleItem.navigation,
      widgets: moduleItem.widgets,
      details
    };
  });
}
