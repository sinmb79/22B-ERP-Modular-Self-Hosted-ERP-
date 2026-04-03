import { z } from "zod";

import type { Database } from "../../db/connection";
import { buildAccountingModuleDetails, type AccountingInvoice } from "../../modules/accounting";
import {
  calculateVatEstimate,
  defaultComplianceProfile,
  sumPayrollBurden
} from "../../modules/compliance";
import { buildCrmDetails, type OpportunityRecord } from "../../modules/crm";
import { buildHrDetails, type EmployeeRecord } from "../../modules/hr";
import { buildInventoryDetails, type InventoryItem } from "../../modules/inventory";
import { McpToolError } from "../tool-error";

const reportSchema = z.object({
  type: z.enum(["monthly", "quarterly", "yearly"]),
  module: z.enum(["accounting", "inventory", "hr", "crm"])
});

interface ReportPeriod {
  label: string;
  startDate: string;
  endDate: string;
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
  employment_status: EmployeeRecord["employmentStatus"];
}

interface OpportunityRow {
  id: number;
  title: string;
  company_name: string;
  stage: OpportunityRecord["stage"];
  amount_krw: number;
  owner: string;
  expected_close_date: string;
}

function formatDatePart(value: number): string {
  return String(value).padStart(2, "0");
}

function getSeoulDateParts(referenceDate: Date): { year: number; month: number; day: number } {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  });

  const parts = Object.fromEntries(
    formatter
      .formatToParts(referenceDate)
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, part.value])
  );

  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day)
  };
}

function getLastDayOfMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function buildReportPeriod(type: "monthly" | "quarterly" | "yearly", referenceDate: Date): ReportPeriod {
  const { year, month } = getSeoulDateParts(referenceDate);

  if (type === "monthly") {
    return {
      label: `${year}-${formatDatePart(month)}`,
      startDate: `${year}-${formatDatePart(month)}-01`,
      endDate: `${year}-${formatDatePart(month)}-${formatDatePart(getLastDayOfMonth(year, month))}`
    };
  }

  if (type === "quarterly") {
    const quarter = Math.floor((month - 1) / 3) + 1;
    const startMonth = (quarter - 1) * 3 + 1;
    const endMonth = startMonth + 2;

    return {
      label: `${year}-Q${quarter}`,
      startDate: `${year}-${formatDatePart(startMonth)}-01`,
      endDate: `${year}-${formatDatePart(endMonth)}-${formatDatePart(getLastDayOfMonth(year, endMonth))}`
    };
  }

  return {
    label: `${year}`,
    startDate: `${year}-01-01`,
    endDate: `${year}-12-31`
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

function formatKrw(amount: number): string {
  return `KRW ${amount.toLocaleString("en-US")}`;
}

export async function runReportTool(
  db: Database,
  input: unknown,
  options: { referenceDate?: Date } = {}
): Promise<{
  type: "monthly" | "quarterly" | "yearly";
  module: "accounting" | "inventory" | "hr" | "crm";
  period: ReportPeriod;
  provider: "local";
  summary: string;
  data: Record<string, unknown>;
}> {
  const parsed = reportSchema.safeParse(input);

  if (!parsed.success) {
    throw new McpToolError("Report payload is invalid.", 400, "INVALID_REPORT_INPUT");
  }

  const period = buildReportPeriod(parsed.data.type, options.referenceDate ?? new Date());

  if (parsed.data.module === "accounting") {
    const rows = await db<AccountingInvoiceRow[]>`
      select id, invoice_number, customer_name, issue_date::text, due_date::text, amount_krw, status, memo
      from acct_invoices
      where issue_date between ${period.startDate} and ${period.endDate}
      order by issue_date desc, id desc
    `;
    const details = buildAccountingModuleDetails([], rows.map(mapAccountingInvoice));
    const vatEstimate = calculateVatEstimate(details.summary.totalAmountKrw, defaultComplianceProfile);

    return {
      type: parsed.data.type,
      module: parsed.data.module,
      period,
      provider: "local",
      summary: `${period.label} 회계 리포트: ${details.summary.invoiceCount}건, 총 ${formatKrw(
        details.summary.totalAmountKrw
      )}, 예상 부가세 ${formatKrw(vatEstimate.vatAmountKrw)}.`,
      data: {
        summary: details.summary,
        invoices: details.invoices,
        compliance: {
          vatEstimate
        }
      }
    };
  }

  if (parsed.data.module === "inventory") {
    const rows = await db<InventoryItemRow[]>`
      select id, sku, name, quantity_on_hand, reorder_point, unit_cost_krw, location
      from inv_items
      order by sku asc
    `;
    const details = buildInventoryDetails(rows.map(mapInventoryItem));

    return {
      type: parsed.data.type,
      module: parsed.data.module,
      period,
      provider: "local",
      summary: `${period.label} 재고 스냅샷: ${details.summary.itemCount}개 SKU, 저재고 ${details.summary.lowStockCount}건, 평가액 ${formatKrw(
        details.summary.inventoryValueKrw
      )}.`,
      data: {
        summary: details.summary,
        items: details.items
      }
    };
  }

  if (parsed.data.module === "hr") {
    const rows = await db<EmployeeRow[]>`
      select id, name, department, position, monthly_salary_krw, insurance_eligible, employment_status
      from hr_employees
      order by name asc
    `;
    const details = buildHrDetails(rows.map(mapEmployee));
    const eligibleSalaries = details.employees
      .filter((employee) => employee.insuranceEligible && employee.employmentStatus !== "inactive")
      .map((employee) => employee.monthlySalaryKrw);
    const payrollBurden = sumPayrollBurden(eligibleSalaries, defaultComplianceProfile);

    return {
      type: parsed.data.type,
      module: parsed.data.module,
      period,
      provider: "local",
      summary: `${period.label} 인사 리포트: 인원 ${details.summary.headcount}명, 월 급여 ${formatKrw(
        details.summary.monthlyPayrollKrw
      )}, 4대보험 추정 회사부담 ${formatKrw(payrollBurden.employerBurdenKrw)}.`,
      data: {
        summary: details.summary,
        employees: details.employees,
        compliance: payrollBurden
      }
    };
  }

  const rows = await db<OpportunityRow[]>`
    select id, title, company_name, stage, amount_krw, owner, expected_close_date::text
    from crm_opportunities
    where expected_close_date between ${period.startDate} and ${period.endDate}
    order by expected_close_date asc, id asc
  `;
  const details = buildCrmDetails(rows.map(mapOpportunity));

  return {
    type: parsed.data.type,
    module: parsed.data.module,
    period,
    provider: "local",
    summary: `${period.label} CRM 리포트: 오픈 ${details.summary.openOpportunityCount}건, 파이프라인 ${formatKrw(
      details.summary.pipelineAmountKrw
    )}, 수주 ${formatKrw(details.summary.wonAmountKrw)}.`,
    data: {
      summary: details.summary,
      opportunities: details.opportunities
    }
  };
}
