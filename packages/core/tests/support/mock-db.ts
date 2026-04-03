import type { Database } from "../../src/db/connection";

export interface MockDatabaseState {
  invoices: Array<{
    id: number;
    invoice_number: string;
    customer_name: string;
    issue_date: string;
    due_date: string;
    amount_krw: number;
    status: string;
    memo: string;
  }>;
  items: Array<{
    id: number;
    sku: string;
    name: string;
    quantity_on_hand: number;
    reorder_point: number;
    unit_cost_krw: number;
    location: string;
  }>;
  employees: Array<{
    id: number;
    name: string;
    department: string;
    position: string;
    monthly_salary_krw: number;
    insurance_eligible: boolean;
    employment_status: string;
  }>;
  opportunities: Array<{
    id: number;
    title: string;
    company_name: string;
    stage: string;
    amount_krw: number;
    owner: string;
    expected_close_date: string;
  }>;
}

function normalizeSql(sqlText: string): string {
  return sqlText.replace(/\s+/g, " ").trim().toLowerCase();
}

function applyDateRange<TRecord>(
  records: TRecord[],
  key: keyof TRecord,
  values: unknown[]
): TRecord[] {
  const [startDate, endDate] = values.map((value) => String(value));

  return records.filter((record) => {
    const candidate = String(record[key]);
    return candidate >= startDate && candidate <= endDate;
  });
}

export function createMockDb(state: MockDatabaseState): Database {
  const db = (async (strings: TemplateStringsArray, ...values: unknown[]) => {
    const sqlText = strings.join("__VALUE__");
    const normalized = normalizeSql(sqlText);

    if (normalized.includes("update acct_invoices")) {
      const invoiceId = Number(values[0]);
      const invoice = state.invoices.find((candidate) => candidate.id === invoiceId);

      if (!invoice) {
        return [];
      }

      invoice.status = "paid";
      return [invoice];
    }

    if (normalized.includes("update inv_items")) {
      const delta = Number(values[0]);
      const sku = String(values[1]);
      const item = state.items.find((candidate) => candidate.sku === sku);

      if (!item) {
        return [];
      }

      item.quantity_on_hand = Math.max(0, item.quantity_on_hand + delta);
      return [item];
    }

    if (normalized.includes("update hr_employees")) {
      const nextStatus = String(values[0]);
      const employeeId = Number(values[1]);
      const employee = state.employees.find((candidate) => candidate.id === employeeId);

      if (!employee) {
        return [];
      }

      employee.employment_status = nextStatus;
      return [employee];
    }

    if (normalized.includes("update crm_opportunities")) {
      const nextStage = String(values[0]);
      const opportunityId = Number(values[1]);
      const opportunity = state.opportunities.find((candidate) => candidate.id === opportunityId);

      if (!opportunity) {
        return [];
      }

      opportunity.stage = nextStage;
      return [opportunity];
    }

    if (normalized.includes("from acct_invoices")) {
      const invoices = normalized.includes("between")
        ? applyDateRange(state.invoices, "issue_date", values)
        : state.invoices;

      return [...invoices].sort((left, right) => right.issue_date.localeCompare(left.issue_date));
    }

    if (normalized.includes("from inv_items")) {
      return [...state.items].sort((left, right) => left.sku.localeCompare(right.sku));
    }

    if (normalized.includes("from hr_employees")) {
      return [...state.employees].sort((left, right) => left.name.localeCompare(right.name));
    }

    if (normalized.includes("from crm_opportunities")) {
      const opportunities = normalized.includes("between")
        ? applyDateRange(state.opportunities, "expected_close_date", values)
        : state.opportunities;

      return [...opportunities].sort((left, right) =>
        left.expected_close_date.localeCompare(right.expected_close_date)
      );
    }

    throw new Error(`Unhandled SQL in mock database: ${sqlText}`);
  }) as unknown as Database;

  (db as Database & { unsafe: (sql: string) => Promise<unknown[]> }).unsafe = async (sql: string) => {
    throw new Error(`Unsafe SQL not supported in mock database: ${sql}`);
  };

  (db as Database & { json: <TValue>(value: TValue) => TValue }).json = <TValue>(value: TValue) => value;

  return db;
}

export function createFixtureState(): MockDatabaseState {
  return {
    invoices: [
      {
        id: 1,
        invoice_number: "ACCT-20260402-001",
        customer_name: "22B Media",
        issue_date: "2026-04-02",
        due_date: "2026-04-12",
        amount_krw: 880000,
        status: "issued",
        memo: "Launch visual concept package"
      },
      {
        id: 2,
        invoice_number: "ACCT-20260403-002",
        customer_name: "22B Retail",
        issue_date: "2026-04-03",
        due_date: "2026-04-15",
        amount_krw: 420000,
        status: "paid",
        memo: "Merch planning advisory"
      },
      {
        id: 3,
        invoice_number: "ACCT-20260328-003",
        customer_name: "Legacy Client",
        issue_date: "2026-03-28",
        due_date: "2026-04-07",
        amount_krw: 125000,
        status: "issued",
        memo: "Prior month"
      }
    ],
    items: [
      {
        id: 1,
        sku: "INV-001",
        name: "Canvas Tote",
        quantity_on_hand: 32,
        reorder_point: 10,
        unit_cost_krw: 12000,
        location: "Seoul"
      },
      {
        id: 2,
        sku: "INV-002",
        name: "Sticker Pack",
        quantity_on_hand: 5,
        reorder_point: 8,
        unit_cost_krw: 2000,
        location: "Seoul"
      }
    ],
    employees: [
      {
        id: 1,
        name: "Kim Mina",
        department: "Operations",
        position: "Lead",
        monthly_salary_krw: 4200000,
        insurance_eligible: true,
        employment_status: "active"
      },
      {
        id: 2,
        name: "Park Joon",
        department: "Production",
        position: "Editor",
        monthly_salary_krw: 3600000,
        insurance_eligible: false,
        employment_status: "on_leave"
      }
    ],
    opportunities: [
      {
        id: 1,
        title: "Spring launch",
        company_name: "Studio A",
        stage: "proposal",
        amount_krw: 3200000,
        owner: "Kim",
        expected_close_date: "2026-04-22"
      },
      {
        id: 2,
        title: "Retail content pack",
        company_name: "Retail B",
        stage: "won",
        amount_krw: 1500000,
        owner: "Lee",
        expected_close_date: "2026-04-10"
      },
      {
        id: 3,
        title: "March carry-over",
        company_name: "Studio C",
        stage: "lead",
        amount_krw: 980000,
        owner: "Han",
        expected_close_date: "2026-03-20"
      }
    ]
  };
}
