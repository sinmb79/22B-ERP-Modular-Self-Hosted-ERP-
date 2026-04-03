import { describe, expect, test } from "vitest";

import { buildHrDetails, type EmployeeRecord } from "../src/modules/hr";

describe("buildHrDetails", () => {
  test("computes headcount, active payroll, and insurance counts", () => {
    const employees: EmployeeRecord[] = [
      {
        id: 1,
        name: "Kim Mina",
        department: "Operations",
        position: "Lead",
        monthlySalaryKrw: 4200000,
        insuranceEligible: true,
        employmentStatus: "active"
      },
      {
        id: 2,
        name: "Park Joon",
        department: "Production",
        position: "Editor",
        monthlySalaryKrw: 3600000,
        insuranceEligible: false,
        employmentStatus: "on_leave"
      }
    ];

    expect(buildHrDetails(employees).summary).toEqual({
      headcount: 2,
      activeCount: 1,
      monthlyPayrollKrw: 7800000,
      insuranceEligibleCount: 1
    });
  });
});

