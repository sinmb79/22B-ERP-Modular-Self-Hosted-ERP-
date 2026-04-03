import { z } from "zod";

import type { Database } from "../../db/connection";
import { McpToolError } from "../tool-error";

const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("accounting.mark_invoice_paid"),
    confirmed: z.boolean(),
    params: z.object({
      invoiceId: z.coerce.number().int().positive()
    })
  }),
  z.object({
    action: z.literal("inventory.adjust_stock"),
    confirmed: z.boolean(),
    params: z.object({
      sku: z.string().min(1),
      delta: z.coerce.number().int().refine((value) => value !== 0, {
        message: "delta must not be zero."
      })
    })
  }),
  z.object({
    action: z.literal("hr.update_status"),
    confirmed: z.boolean(),
    params: z.object({
      employeeId: z.coerce.number().int().positive(),
      employmentStatus: z.enum(["active", "on_leave", "inactive"])
    })
  }),
  z.object({
    action: z.literal("crm.advance_stage"),
    confirmed: z.boolean(),
    params: z.object({
      opportunityId: z.coerce.number().int().positive(),
      stage: z.enum(["lead", "proposal", "negotiation", "won", "lost"])
    })
  })
]);

interface ERPActionResult {
  ok: true;
  action: string;
  message: string;
  data: Record<string, unknown>;
}

interface InvoiceRow {
  id: number;
  invoice_number: string;
  customer_name: string;
  amount_krw: number;
  status: string;
}

interface InventoryRow {
  id: number;
  sku: string;
  name: string;
  quantity_on_hand: number;
}

interface EmployeeRow {
  id: number;
  name: string;
  employment_status: string;
}

interface OpportunityRow {
  id: number;
  title: string;
  stage: string;
}

export async function runActionTool(
  db: Database,
  input: unknown
): Promise<ERPActionResult> {
  const parsed = actionSchema.safeParse(input);

  if (!parsed.success) {
    throw new McpToolError("Action payload is invalid.", 400, "INVALID_ACTION_INPUT");
  }

  if (!parsed.data.confirmed) {
    throw new McpToolError(
      "Explicit confirmation is required for ERP write actions.",
      400,
      "CONFIRMATION_REQUIRED"
    );
  }

  if (parsed.data.action === "accounting.mark_invoice_paid") {
    const rows = await db<InvoiceRow[]>`
      update acct_invoices
      set status = 'paid'
      where id = ${parsed.data.params.invoiceId}
      returning id, invoice_number, customer_name, amount_krw, status
    `;
    const invoice = rows[0];

    if (!invoice) {
      throw new McpToolError("Accounting invoice was not found.", 404, "INVOICE_NOT_FOUND");
    }

    return {
      ok: true,
      action: parsed.data.action,
      message: `Invoice ${invoice.invoice_number} is now marked as paid.`,
      data: {
        invoiceId: invoice.id,
        invoiceNumber: invoice.invoice_number,
        customerName: invoice.customer_name,
        amountKrw: invoice.amount_krw,
        status: invoice.status
      }
    };
  }

  if (parsed.data.action === "inventory.adjust_stock") {
    const rows = await db<InventoryRow[]>`
      update inv_items
      set quantity_on_hand = greatest(0, quantity_on_hand + ${parsed.data.params.delta})
      where sku = ${parsed.data.params.sku}
      returning id, sku, name, quantity_on_hand
    `;
    const item = rows[0];

    if (!item) {
      throw new McpToolError("Inventory item was not found.", 404, "ITEM_NOT_FOUND");
    }

    return {
      ok: true,
      action: parsed.data.action,
      message: `Inventory for ${item.sku} changed by ${parsed.data.params.delta} units.`,
      data: {
        itemId: item.id,
        sku: item.sku,
        name: item.name,
        quantityOnHand: item.quantity_on_hand
      }
    };
  }

  if (parsed.data.action === "hr.update_status") {
    const rows = await db<EmployeeRow[]>`
      update hr_employees
      set employment_status = ${parsed.data.params.employmentStatus}
      where id = ${parsed.data.params.employeeId}
      returning id, name, employment_status
    `;
    const employee = rows[0];

    if (!employee) {
      throw new McpToolError("Employee was not found.", 404, "EMPLOYEE_NOT_FOUND");
    }

    return {
      ok: true,
      action: parsed.data.action,
      message: `Employee ${employee.name} is now ${employee.employment_status}.`,
      data: {
        employeeId: employee.id,
        name: employee.name,
        employmentStatus: employee.employment_status
      }
    };
  }

  const rows = await db<OpportunityRow[]>`
    update crm_opportunities
    set stage = ${parsed.data.params.stage}
    where id = ${parsed.data.params.opportunityId}
    returning id, title, stage
  `;
  const opportunity = rows[0];

  if (!opportunity) {
    throw new McpToolError("CRM opportunity was not found.", 404, "OPPORTUNITY_NOT_FOUND");
  }

  return {
    ok: true,
    action: parsed.data.action,
    message: `Opportunity ${opportunity.title} moved to ${opportunity.stage}.`,
    data: {
      opportunityId: opportunity.id,
      title: opportunity.title,
      stage: opportunity.stage
    }
  };
}
