export type AccountingInvoiceStatus = "draft" | "issued" | "paid";

export interface AccountingAccount {
  code: string;
  name: string;
  category: "asset" | "liability" | "equity" | "revenue" | "expense";
  kind: "debit" | "credit";
}

export interface AccountingInvoice {
  id: number;
  invoiceNumber: string;
  customerName: string;
  issueDate: string;
  dueDate: string;
  amountKrw: number;
  status: AccountingInvoiceStatus;
  memo: string;
}

export interface AccountingSummary {
  invoiceCount: number;
  openInvoiceCount: number;
  paidInvoiceCount: number;
  totalAmountKrw: number;
  outstandingAmountKrw: number;
  paidAmountKrw: number;
}

export interface AccountingModuleDetails {
  summary: AccountingSummary;
  chartOfAccounts: AccountingAccount[];
  invoices: AccountingInvoice[];
}

export const defaultChartOfAccounts: AccountingAccount[] = [
  { code: "1110", name: "Cash And Deposits", category: "asset", kind: "debit" },
  { code: "1130", name: "Trade Receivables", category: "asset", kind: "debit" },
  { code: "2110", name: "Accounts Payable", category: "liability", kind: "credit" },
  { code: "4110", name: "Service Revenue", category: "revenue", kind: "credit" },
  { code: "5110", name: "Cost Of Sales", category: "expense", kind: "debit" }
];

export function buildInvoiceNumber(issueDate: string, sequence: number): string {
  const compactDate = issueDate.replaceAll("-", "");
  return `ACCT-${compactDate}-${String(sequence).padStart(3, "0")}`;
}

export function calculateAccountingSummary(
  invoices: AccountingInvoice[]
): AccountingSummary {
  return invoices.reduce<AccountingSummary>(
    (summary, invoice) => {
      const nextTotal = summary.totalAmountKrw + invoice.amountKrw;
      const nextPaid =
        invoice.status === "paid" ? summary.paidAmountKrw + invoice.amountKrw : summary.paidAmountKrw;
      const nextOutstanding =
        invoice.status === "paid"
          ? summary.outstandingAmountKrw
          : summary.outstandingAmountKrw + invoice.amountKrw;

      return {
        invoiceCount: summary.invoiceCount + 1,
        openInvoiceCount: invoice.status === "paid" ? summary.openInvoiceCount : summary.openInvoiceCount + 1,
        paidInvoiceCount: invoice.status === "paid" ? summary.paidInvoiceCount + 1 : summary.paidInvoiceCount,
        totalAmountKrw: nextTotal,
        outstandingAmountKrw: nextOutstanding,
        paidAmountKrw: nextPaid
      };
    },
    {
      invoiceCount: 0,
      openInvoiceCount: 0,
      paidInvoiceCount: 0,
      totalAmountKrw: 0,
      outstandingAmountKrw: 0,
      paidAmountKrw: 0
    }
  );
}

export function buildAccountingModuleDetails(
  chartOfAccounts: AccountingAccount[],
  invoices: AccountingInvoice[]
): AccountingModuleDetails {
  const sortedInvoices = [...invoices].sort((left, right) => right.issueDate.localeCompare(left.issueDate));

  return {
    summary: calculateAccountingSummary(sortedInvoices),
    chartOfAccounts,
    invoices: sortedInvoices
  };
}
