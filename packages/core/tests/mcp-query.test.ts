import { describe, expect, test } from "vitest";

import { ensureReadOnlySql, extractJsonPayload } from "../src/mcp/query-planner";

describe("ensureReadOnlySql", () => {
  test("accepts read-only select queries", () => {
    expect(ensureReadOnlySql("select * from acct_invoices order by issue_date desc")).toBe(
      "select * from acct_invoices order by issue_date desc"
    );
    expect(
      ensureReadOnlySql(
        "with outstanding as (select customer_name from acct_invoices) select * from outstanding"
      )
    ).toContain("with outstanding");
  });

  test("rejects write operations and catalog access", () => {
    expect(() => ensureReadOnlySql("delete from acct_invoices")).toThrow("Query must be read-only.");
    expect(() => ensureReadOnlySql("select * from pg_catalog.pg_tables")).toThrow(
      "Query cannot access internal catalog tables."
    );
  });
});

describe("extractJsonPayload", () => {
  test("extracts plain JSON and fenced JSON objects", () => {
    expect(extractJsonPayload('{"sql":"select 1"}')).toEqual({ sql: "select 1" });
    expect(extractJsonPayload('```json\n{"sql":"select 2"}\n```')).toEqual({ sql: "select 2" });
  });
});
