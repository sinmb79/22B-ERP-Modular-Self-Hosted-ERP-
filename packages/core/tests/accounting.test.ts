import { describe, expect, test } from "vitest";

import {
  buildInvoiceNumber,
  calculateAccountingSummary,
  type AccountingInvoice
} from "../src/modules/accounting";

describe("calculateAccountingSummary", () => {
  test("aggregates open and paid invoice totals in KRW", () => {
    const invoices: AccountingInvoice[] = [
      {
        id: 1,
        invoiceNumber: "ACCT-20260404-001",
        customerName: "22B Films",
        issueDate: "2026-04-04",
        dueDate: "2026-04-14",
        amountKrw: 1200000,
        status: "issued",
        memo: ""
      },
      {
        id: 2,
        invoiceNumber: "ACCT-20260405-002",
        customerName: "22B Commerce",
        issueDate: "2026-04-05",
        dueDate: "2026-04-20",
        amountKrw: 540000,
        status: "paid",
        memo: ""
      }
    ];

    expect(calculateAccountingSummary(invoices)).toEqual({
      invoiceCount: 2,
      openInvoiceCount: 1,
      paidInvoiceCount: 1,
      totalAmountKrw: 1740000,
      outstandingAmountKrw: 1200000,
      paidAmountKrw: 540000
    });
  });
});

describe("buildInvoiceNumber", () => {
  test("uses issue date and a padded sequence for readable invoice ids", () => {
    expect(buildInvoiceNumber("2026-04-04", 7)).toBe("ACCT-20260404-007");
  });
});
