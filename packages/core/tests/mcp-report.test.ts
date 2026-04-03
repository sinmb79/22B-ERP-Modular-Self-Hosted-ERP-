import { describe, expect, test } from "vitest";

import { runReportTool } from "../src/mcp/tools/report";
import { createFixtureState, createMockDb } from "./support/mock-db";

describe("runReportTool", () => {
  test("builds a monthly accounting report with VAT estimate", async () => {
    const state = createFixtureState();
    const db = createMockDb(state);

    const result = await runReportTool(
      db,
      {
        type: "monthly",
        module: "accounting"
      },
      {
        referenceDate: new Date("2026-04-15T09:00:00+09:00")
      }
    );

    expect(result.summary).toContain("2026-04");
    expect(result.data).toMatchObject({
      summary: {
        invoiceCount: 2,
        openInvoiceCount: 1,
        paidInvoiceCount: 1,
        totalAmountKrw: 1300000
      },
      compliance: {
        vatEstimate: {
          vatAmountKrw: 130000,
          grossAmountKrw: 1430000
        }
      }
    });
  });

  test("builds HR payroll estimates from insurance-eligible employees", async () => {
    const state = createFixtureState();
    const db = createMockDb(state);

    const result = await runReportTool(
      db,
      {
        type: "monthly",
        module: "hr"
      },
      {
        referenceDate: new Date("2026-04-15T09:00:00+09:00")
      }
    );

    expect(result.summary).toContain("4대보험");
    expect(result.data).toMatchObject({
      summary: {
        headcount: 2,
        monthlyPayrollKrw: 7800000
      },
      compliance: {
        employeeDeductionsKrw: 394971,
        employerBurdenKrw: 415971
      }
    });
  });

  test("returns an inventory snapshot for the requested period type", async () => {
    const state = createFixtureState();
    const db = createMockDb(state);

    const result = await runReportTool(
      db,
      {
        type: "quarterly",
        module: "inventory"
      },
      {
        referenceDate: new Date("2026-04-15T09:00:00+09:00")
      }
    );

    expect(result.summary).toContain("재고");
    expect(result.data).toMatchObject({
      summary: {
        itemCount: 2,
        totalUnits: 37,
        lowStockCount: 1
      }
    });
  });
});
