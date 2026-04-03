import { describe, expect, test } from "vitest";

import { runActionTool } from "../src/mcp/tools/action";
import { createFixtureState, createMockDb } from "./support/mock-db";

describe("runActionTool", () => {
  test("rejects unconfirmed write actions", async () => {
    const state = createFixtureState();
    const db = createMockDb(state);

    await expect(
      runActionTool(db, {
        action: "accounting.mark_invoice_paid",
        confirmed: false,
        params: {
          invoiceId: 1
        }
      })
    ).rejects.toThrow("Explicit confirmation is required for ERP write actions.");
  });

  test("marks an invoice as paid", async () => {
    const state = createFixtureState();
    const db = createMockDb(state);

    const result = await runActionTool(db, {
      action: "accounting.mark_invoice_paid",
      confirmed: true,
      params: {
        invoiceId: 1
      }
    });

    expect(result).toMatchObject({
      ok: true,
      action: "accounting.mark_invoice_paid"
    });
    expect(state.invoices.find((invoice) => invoice.id === 1)?.status).toBe("paid");
  });

  test("updates stock, employee status, and opportunity stage", async () => {
    const state = createFixtureState();
    const db = createMockDb(state);

    await expect(
      runActionTool(db, {
        action: "inventory.adjust_stock",
        confirmed: true,
        params: {
          sku: "INV-002",
          delta: 4
        }
      })
    ).resolves.toMatchObject({
      ok: true,
      action: "inventory.adjust_stock"
    });

    await expect(
      runActionTool(db, {
        action: "hr.update_status",
        confirmed: true,
        params: {
          employeeId: 2,
          employmentStatus: "inactive"
        }
      })
    ).resolves.toMatchObject({
      ok: true,
      action: "hr.update_status"
    });

    await expect(
      runActionTool(db, {
        action: "crm.advance_stage",
        confirmed: true,
        params: {
          opportunityId: 1,
          stage: "negotiation"
        }
      })
    ).resolves.toMatchObject({
      ok: true,
      action: "crm.advance_stage"
    });

    expect(state.items.find((item) => item.sku === "INV-002")?.quantity_on_hand).toBe(9);
    expect(state.employees.find((employee) => employee.id === 2)?.employment_status).toBe("inactive");
    expect(state.opportunities.find((opportunity) => opportunity.id === 1)?.stage).toBe("negotiation");
  });
});
