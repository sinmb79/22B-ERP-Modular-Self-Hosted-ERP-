import type { FastifyInstance } from "fastify";

import type { Database } from "../db/connection";
import { calculateAccountingSummary, type AccountingInvoice } from "../modules/accounting";
import { buildCrmDetails, type OpportunityRecord, type OpportunityStage } from "../modules/crm";
import { buildHrDetails, type EmployeeRecord, type EmploymentStatus } from "../modules/hr";
import { buildInventoryDetails, type InventoryItem } from "../modules/inventory";
import type { ERPModuleManifest } from "../plugin-loader/module-api";
import { attachModuleState } from "../plugin-loader/registry";

interface ModuleStateRow {
  module_id: string;
  enabled: boolean;
}

interface ThemeRow {
  value: {
    themeId: string;
  };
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

function formatKrw(amount: number): string {
  return `KRW ${amount.toLocaleString("en-US")}`;
}

export async function registerDashboardRoutes(
  app: FastifyInstance,
  db: Database,
  manifests: ERPModuleManifest[]
): Promise<void> {
  app.get("/dashboard", async () => {
    const [moduleRows, themeRows] = await Promise.all([
      db<ModuleStateRow[]>`
        select module_id, enabled
        from module_states
        order by module_id asc
      `,
      db<ThemeRow[]>`
        select value
        from system_settings
        where key = 'theme'
        limit 1
      `
    ]);
    const enabledIds = moduleRows.filter((row) => row.enabled).map((row) => row.module_id);
    const modules = attachModuleState(manifests, enabledIds);
    const widgets = modules.flatMap((moduleItem) => moduleItem.widgets);

    if (enabledIds.includes("accounting")) {
      const invoiceRows = await db<AccountingInvoiceRow[]>`
        select id, invoice_number, customer_name, issue_date::text, due_date::text, amount_krw, status, memo
        from acct_invoices
        order by issue_date desc
      `;
      const summary = calculateAccountingSummary(invoiceRows.map(mapAccountingInvoice));

      widgets.push(
        {
          id: "accounting-outstanding",
          title: "Accounting Outstanding",
          value: formatKrw(summary.outstandingAmountKrw),
          description: `${summary.openInvoiceCount} open invoices waiting for payment`
        },
        {
          id: "accounting-paid",
          title: "Accounting Paid",
          value: formatKrw(summary.paidAmountKrw),
          description: `${summary.paidInvoiceCount} paid invoices closed`
        }
      );
    }

    if (enabledIds.includes("inventory")) {
      const itemRows = await db<InventoryItemRow[]>`
        select id, sku, name, quantity_on_hand, reorder_point, unit_cost_krw, location
        from inv_items
        order by sku asc
      `;
      const summary = buildInventoryDetails(itemRows.map(mapInventoryItem)).summary;

      widgets.push(
        {
          id: "inventory-low-stock",
          title: "Inventory Low Stock",
          value: String(summary.lowStockCount),
          description: `${summary.itemCount} tracked SKUs`
        },
        {
          id: "inventory-value",
          title: "Inventory Value",
          value: formatKrw(summary.inventoryValueKrw),
          description: `${summary.totalUnits} units on hand`
        }
      );
    }

    if (enabledIds.includes("hr")) {
      const employeeRows = await db<EmployeeRow[]>`
        select id, name, department, position, monthly_salary_krw, insurance_eligible, employment_status
        from hr_employees
        order by name asc
      `;
      const summary = buildHrDetails(employeeRows.map(mapEmployee)).summary;

      widgets.push(
        {
          id: "hr-headcount",
          title: "HR Headcount",
          value: String(summary.headcount),
          description: `${summary.activeCount} active employees`
        },
        {
          id: "hr-payroll",
          title: "HR Payroll",
          value: formatKrw(summary.monthlyPayrollKrw),
          description: `${summary.insuranceEligibleCount} eligible for insurance`
        }
      );
    }

    if (enabledIds.includes("crm")) {
      const opportunityRows = await db<OpportunityRow[]>`
        select id, title, company_name, stage, amount_krw, owner, expected_close_date::text
        from crm_opportunities
        order by expected_close_date asc
      `;
      const summary = buildCrmDetails(opportunityRows.map(mapOpportunity)).summary;

      widgets.push(
        {
          id: "crm-pipeline",
          title: "CRM Pipeline",
          value: formatKrw(summary.pipelineAmountKrw),
          description: `${summary.openOpportunityCount} open opportunities`
        },
        {
          id: "crm-won",
          title: "CRM Won",
          value: formatKrw(summary.wonAmountKrw),
          description: `${summary.opportunityCount} total opportunities tracked`
        }
      );
    }

    return {
      overview: {
        availableModules: modules.length,
        enabledModules: modules.filter((moduleItem) => moduleItem.enabled).length,
        currentThemeId: themeRows[0]?.value.themeId ?? "default"
      },
      modules,
      widgets
    };
  });
}
