export type EmploymentStatus = "active" | "on_leave" | "inactive";

export interface EmployeeRecord {
  id: number;
  name: string;
  department: string;
  position: string;
  monthlySalaryKrw: number;
  insuranceEligible: boolean;
  employmentStatus: EmploymentStatus;
}

export interface HrSummary {
  headcount: number;
  activeCount: number;
  monthlyPayrollKrw: number;
  insuranceEligibleCount: number;
}

export interface HrModuleDetails {
  summary: HrSummary;
  employees: EmployeeRecord[];
}

export function buildHrDetails(employees: EmployeeRecord[]): HrModuleDetails {
  const summary = employees.reduce<HrSummary>(
    (accumulator, employee) => ({
      headcount: accumulator.headcount + 1,
      activeCount:
        employee.employmentStatus === "active"
          ? accumulator.activeCount + 1
          : accumulator.activeCount,
      monthlyPayrollKrw:
        employee.employmentStatus === "inactive"
          ? accumulator.monthlyPayrollKrw
          : accumulator.monthlyPayrollKrw + employee.monthlySalaryKrw,
      insuranceEligibleCount: employee.insuranceEligible
        ? accumulator.insuranceEligibleCount + 1
        : accumulator.insuranceEligibleCount
    }),
    {
      headcount: 0,
      activeCount: 0,
      monthlyPayrollKrw: 0,
      insuranceEligibleCount: 0
    }
  );

  return {
    summary,
    employees: [...employees].sort((left, right) => left.name.localeCompare(right.name))
  };
}

