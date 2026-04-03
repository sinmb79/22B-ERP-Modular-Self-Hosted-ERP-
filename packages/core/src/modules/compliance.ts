export interface VatEstimate {
  supplyAmountKrw: number;
  vatAmountKrw: number;
  grossAmountKrw: number;
}

export interface PayrollSideBreakdown {
  nationalPensionKrw: number;
  healthInsuranceKrw: number;
  longTermCareKrw: number;
  employmentInsuranceKrw: number;
}

export interface PayrollBurdenEstimate {
  employeeDeductionsKrw: number;
  employerBurdenKrw: number;
  breakdown: {
    employee: PayrollSideBreakdown;
    employer: PayrollSideBreakdown & {
      industrialAccidentKrw: number;
    };
  };
}

export interface ComplianceRate {
  employeeRate: number;
  employerRate: number;
}

export interface ComplianceProfile {
  label: string;
  vatRate: number;
  nationalPension: ComplianceRate;
  healthInsurance: ComplianceRate;
  longTermCareRateOnHealthContribution: number;
  employmentInsurance: ComplianceRate;
  industrialAccidentEmployerRate: number;
}

export const defaultComplianceProfile: ComplianceProfile = {
  label: "ko-starter-estimate",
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
};

function roundKrw(amount: number): number {
  return Math.round(amount);
}

export function calculateVatEstimate(
  supplyAmountKrw: number,
  profile: ComplianceProfile
): VatEstimate {
  const vatAmountKrw = roundKrw(supplyAmountKrw * profile.vatRate);

  return {
    supplyAmountKrw,
    vatAmountKrw,
    grossAmountKrw: supplyAmountKrw + vatAmountKrw
  };
}

export function calculatePayrollBurden(
  monthlySalaryKrw: number,
  profile: ComplianceProfile
): PayrollBurdenEstimate {
  const employee = {
    nationalPensionKrw: roundKrw(monthlySalaryKrw * profile.nationalPension.employeeRate),
    healthInsuranceKrw: roundKrw(monthlySalaryKrw * profile.healthInsurance.employeeRate),
    longTermCareKrw: 0,
    employmentInsuranceKrw: roundKrw(monthlySalaryKrw * profile.employmentInsurance.employeeRate)
  };

  employee.longTermCareKrw = roundKrw(
    employee.healthInsuranceKrw * profile.longTermCareRateOnHealthContribution
  );

  const employer = {
    nationalPensionKrw: roundKrw(monthlySalaryKrw * profile.nationalPension.employerRate),
    healthInsuranceKrw: roundKrw(monthlySalaryKrw * profile.healthInsurance.employerRate),
    longTermCareKrw: 0,
    employmentInsuranceKrw: roundKrw(monthlySalaryKrw * profile.employmentInsurance.employerRate),
    industrialAccidentKrw: roundKrw(monthlySalaryKrw * profile.industrialAccidentEmployerRate)
  };

  employer.longTermCareKrw = roundKrw(
    employer.healthInsuranceKrw * profile.longTermCareRateOnHealthContribution
  );

  return {
    employeeDeductionsKrw:
      employee.nationalPensionKrw +
      employee.healthInsuranceKrw +
      employee.longTermCareKrw +
      employee.employmentInsuranceKrw,
    employerBurdenKrw:
      employer.nationalPensionKrw +
      employer.healthInsuranceKrw +
      employer.longTermCareKrw +
      employer.employmentInsuranceKrw +
      employer.industrialAccidentKrw,
    breakdown: {
      employee,
      employer
    }
  };
}

export function sumPayrollBurden(
  monthlySalariesKrw: number[],
  profile: ComplianceProfile
): PayrollBurdenEstimate {
  return monthlySalariesKrw.reduce<PayrollBurdenEstimate>(
    (accumulator, salary) => {
      const next = calculatePayrollBurden(salary, profile);

      return {
        employeeDeductionsKrw: accumulator.employeeDeductionsKrw + next.employeeDeductionsKrw,
        employerBurdenKrw: accumulator.employerBurdenKrw + next.employerBurdenKrw,
        breakdown: {
          employee: {
            nationalPensionKrw:
              accumulator.breakdown.employee.nationalPensionKrw + next.breakdown.employee.nationalPensionKrw,
            healthInsuranceKrw:
              accumulator.breakdown.employee.healthInsuranceKrw + next.breakdown.employee.healthInsuranceKrw,
            longTermCareKrw:
              accumulator.breakdown.employee.longTermCareKrw + next.breakdown.employee.longTermCareKrw,
            employmentInsuranceKrw:
              accumulator.breakdown.employee.employmentInsuranceKrw +
              next.breakdown.employee.employmentInsuranceKrw
          },
          employer: {
            nationalPensionKrw:
              accumulator.breakdown.employer.nationalPensionKrw + next.breakdown.employer.nationalPensionKrw,
            healthInsuranceKrw:
              accumulator.breakdown.employer.healthInsuranceKrw + next.breakdown.employer.healthInsuranceKrw,
            longTermCareKrw:
              accumulator.breakdown.employer.longTermCareKrw + next.breakdown.employer.longTermCareKrw,
            employmentInsuranceKrw:
              accumulator.breakdown.employer.employmentInsuranceKrw +
              next.breakdown.employer.employmentInsuranceKrw,
            industrialAccidentKrw:
              accumulator.breakdown.employer.industrialAccidentKrw +
              next.breakdown.employer.industrialAccidentKrw
          }
        }
      };
    },
    {
      employeeDeductionsKrw: 0,
      employerBurdenKrw: 0,
      breakdown: {
        employee: {
          nationalPensionKrw: 0,
          healthInsuranceKrw: 0,
          longTermCareKrw: 0,
          employmentInsuranceKrw: 0
        },
        employer: {
          nationalPensionKrw: 0,
          healthInsuranceKrw: 0,
          longTermCareKrw: 0,
          employmentInsuranceKrw: 0,
          industrialAccidentKrw: 0
        }
      }
    }
  );
}
