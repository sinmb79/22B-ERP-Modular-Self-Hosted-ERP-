import { describe, expect, test } from "vitest";

import {
  calculatePayrollBurden,
  calculateVatEstimate,
  defaultComplianceProfile
} from "../src/modules/compliance";

describe("defaultComplianceProfile", () => {
  test("ships starter Korean VAT and insurance rates", () => {
    expect(defaultComplianceProfile).toMatchObject({
      vatRate: 0.1,
      nationalPension: {
        employeeRate: 0.045,
        employerRate: 0.045
      },
      healthInsurance: {
        employeeRate: 0.03545,
        employerRate: 0.03545
      },
      longTermCareRateOnHealthContribution: 0.1295,
      employmentInsurance: {
        employeeRate: 0.009,
        employerRate: 0.009
      },
      industrialAccidentEmployerRate: 0.005
    });
  });
});

describe("calculateVatEstimate", () => {
  test("derives VAT and gross total from a supply amount", () => {
    expect(calculateVatEstimate(1000000, defaultComplianceProfile)).toEqual({
      supplyAmountKrw: 1000000,
      vatAmountKrw: 100000,
      grossAmountKrw: 1100000
    });
  });
});

describe("calculatePayrollBurden", () => {
  test("computes employee deductions and employer burden", () => {
    expect(calculatePayrollBurden(4000000, defaultComplianceProfile)).toEqual(
      expect.objectContaining({
        employeeDeductionsKrw: 376163,
        employerBurdenKrw: 396163
      })
    );
  });
});
