"use client";

import { useEffect, useState, type FormEvent } from "react";

import { apiFetch, type SessionResponse } from "../../lib/api";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { Input } from "../ui/input";

type AccountingDetails = {
  kind: "accounting";
  summary: {
    invoiceCount: number;
    openInvoiceCount: number;
    paidInvoiceCount: number;
    totalAmountKrw: number;
    outstandingAmountKrw: number;
    paidAmountKrw: number;
  };
  compliance: {
    vatEstimate: {
      supplyAmountKrw: number;
      vatAmountKrw: number;
      grossAmountKrw: number;
    };
  };
  chartOfAccounts: Array<{
    code: string;
    name: string;
    category: string;
    kind: string;
  }>;
  invoices: Array<{
    id: number;
    invoiceNumber: string;
    customerName: string;
    issueDate: string;
    dueDate: string;
    amountKrw: number;
    status: string;
    memo: string;
  }>;
};

type InventoryDetails = {
  kind: "inventory";
  summary: {
    itemCount: number;
    totalUnits: number;
    lowStockCount: number;
    inventoryValueKrw: number;
  };
  items: Array<{
    id: number;
    sku: string;
    name: string;
    quantityOnHand: number;
    reorderPoint: number;
    unitCostKrw: number;
    location: string;
  }>;
};

type HrDetails = {
  kind: "hr";
  summary: {
    headcount: number;
    activeCount: number;
    monthlyPayrollKrw: number;
    insuranceEligibleCount: number;
  };
  compliance: {
    employeeDeductionsKrw: number;
    employerBurdenKrw: number;
  };
  employees: Array<{
    id: number;
    name: string;
    department: string;
    position: string;
    monthlySalaryKrw: number;
    insuranceEligible: boolean;
    employmentStatus: string;
  }>;
};

type CrmDetails = {
  kind: "crm";
  summary: {
    opportunityCount: number;
    openOpportunityCount: number;
    pipelineAmountKrw: number;
    wonAmountKrw: number;
  };
  opportunities: Array<{
    id: number;
    title: string;
    companyName: string;
    stage: string;
    amountKrw: number;
    owner: string;
    expectedCloseDate: string;
  }>;
};

type ModuleDetails = AccountingDetails | InventoryDetails | HrDetails | CrmDetails | null;

interface ModuleResponse {
  module: {
    id: string;
    name: string;
    description: string;
    enabled: boolean;
    requiredPermissions: string[];
  };
  routes: Array<{
    id: string;
    href: string;
    label: string;
  }>;
  widgets: Array<{
    id: string;
    title: string;
    value: string;
    description: string;
  }>;
  details: ModuleDetails;
}

interface ModuleFrameProps {
  moduleId: string;
}

const selectClassName =
  "w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-foreground outline-none focus:border-primary";

function formatKrw(amount: number): string {
  return `KRW ${amount.toLocaleString("ko-KR")}`;
}

function SummaryCard({
  label,
  value,
  description
}: {
  label: string;
  value: string | number;
  description: string;
}) {
  return (
    <Card className="space-y-2">
      <p className="text-sm text-muted">{label}</p>
      <p className="text-2xl font-semibold">{value}</p>
      <p className="text-sm text-muted">{description}</p>
    </Card>
  );
}

export function ModuleFrame({ moduleId }: ModuleFrameProps) {
  const [session, setSession] = useState<SessionResponse | null>(null);
  const [moduleData, setModuleData] = useState<ModuleResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [invoiceDraft, setInvoiceDraft] = useState({
    customerName: "",
    issueDate: "2026-04-04",
    dueDate: "2026-04-14",
    amountKrw: "",
    memo: ""
  });
  const [inventoryDraft, setInventoryDraft] = useState({
    sku: "",
    name: "",
    quantityOnHand: "0",
    reorderPoint: "0",
    unitCostKrw: "0",
    location: "Seoul"
  });
  const [employeeDraft, setEmployeeDraft] = useState({
    name: "",
    department: "Operations",
    position: "",
    monthlySalaryKrw: "",
    insuranceEligible: "true",
    employmentStatus: "active"
  });
  const [opportunityDraft, setOpportunityDraft] = useState({
    title: "",
    companyName: "",
    stage: "lead",
    amountKrw: "",
    owner: "",
    expectedCloseDate: "2026-04-30"
  });

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const currentSession = await apiFetch<SessionResponse>("/auth/session");

        if (cancelled) {
          return;
        }

        setSession(currentSession);

        if (!currentSession.authenticated) {
          return;
        }

        const nextModule = await apiFetch<ModuleResponse>(`/modules/${moduleId}`);

        if (!cancelled) {
          setModuleData(nextModule);
        }
      } catch (caughtError) {
        if (!cancelled) {
          setError(caughtError instanceof Error ? caughtError.message : "알 수 없는 오류");
        }
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [moduleId]);

  async function reloadModule(): Promise<void> {
    const nextModule = await apiFetch<ModuleResponse>(`/modules/${moduleId}`);
    setModuleData(nextModule);
  }

  async function postWithCsrf(path: string, body: Record<string, unknown>) {
    if (!session?.csrfToken) {
      setMessage("CSRF 토큰이 없어 요청을 보낼 수 없습니다.");
      return null;
    }

    return apiFetch<Record<string, unknown>>(path, {
      method: "POST",
      csrfToken: session.csrfToken,
      body: JSON.stringify(body)
    });
  }

  async function handleInvoiceSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      const result = await postWithCsrf("/modules/accounting/invoices", {
        customerName: invoiceDraft.customerName,
        issueDate: invoiceDraft.issueDate,
        dueDate: invoiceDraft.dueDate,
        amountKrw: Number(invoiceDraft.amountKrw),
        memo: invoiceDraft.memo,
        status: "issued"
      });

      if (!result) {
        return;
      }

      setMessage(`${String(result.invoiceNumber)} 인보이스를 생성했습니다.`);
      setInvoiceDraft({
        customerName: "",
        issueDate: invoiceDraft.issueDate,
        dueDate: invoiceDraft.dueDate,
        amountKrw: "",
        memo: ""
      });
      await reloadModule();
    } catch (caughtError) {
      setMessage(caughtError instanceof Error ? caughtError.message : "인보이스 생성에 실패했습니다.");
    }
  }

  async function handleInventorySubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      const result = await postWithCsrf("/modules/inventory/items", {
        sku: inventoryDraft.sku,
        name: inventoryDraft.name,
        quantityOnHand: Number(inventoryDraft.quantityOnHand),
        reorderPoint: Number(inventoryDraft.reorderPoint),
        unitCostKrw: Number(inventoryDraft.unitCostKrw),
        location: inventoryDraft.location
      });

      if (!result) {
        return;
      }

      setMessage(`${String(result.sku)} 재고 항목을 추가했습니다.`);
      setInventoryDraft({
        sku: "",
        name: "",
        quantityOnHand: "0",
        reorderPoint: "0",
        unitCostKrw: "0",
        location: "Seoul"
      });
      await reloadModule();
    } catch (caughtError) {
      setMessage(caughtError instanceof Error ? caughtError.message : "재고 항목 추가에 실패했습니다.");
    }
  }

  async function handleEmployeeSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      const result = await postWithCsrf("/modules/hr/employees", {
        name: employeeDraft.name,
        department: employeeDraft.department,
        position: employeeDraft.position,
        monthlySalaryKrw: Number(employeeDraft.monthlySalaryKrw),
        insuranceEligible: employeeDraft.insuranceEligible === "true",
        employmentStatus: employeeDraft.employmentStatus
      });

      if (!result) {
        return;
      }

      setMessage(`${String(result.name)} 직원을 등록했습니다.`);
      setEmployeeDraft({
        name: "",
        department: "Operations",
        position: "",
        monthlySalaryKrw: "",
        insuranceEligible: "true",
        employmentStatus: "active"
      });
      await reloadModule();
    } catch (caughtError) {
      setMessage(caughtError instanceof Error ? caughtError.message : "직원 등록에 실패했습니다.");
    }
  }

  async function handleOpportunitySubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      const result = await postWithCsrf("/modules/crm/opportunities", {
        title: opportunityDraft.title,
        companyName: opportunityDraft.companyName,
        stage: opportunityDraft.stage,
        amountKrw: Number(opportunityDraft.amountKrw),
        owner: opportunityDraft.owner,
        expectedCloseDate: opportunityDraft.expectedCloseDate
      });

      if (!result) {
        return;
      }

      setMessage(`${String(result.title)} 영업 기회를 등록했습니다.`);
      setOpportunityDraft({
        title: "",
        companyName: "",
        stage: "lead",
        amountKrw: "",
        owner: "",
        expectedCloseDate: "2026-04-30"
      });
      await reloadModule();
    } catch (caughtError) {
      setMessage(caughtError instanceof Error ? caughtError.message : "영업 기회 등록에 실패했습니다.");
    }
  }

  async function handleMarkInvoicePaid(invoiceId: number) {
    try {
      const result = await postWithCsrf("/mcp/action", {
        action: "accounting.mark_invoice_paid",
        confirmed: true,
        params: {
          invoiceId
        }
      });

      if (!result) {
        return;
      }

      setMessage(String(result.message));
      await reloadModule();
    } catch (caughtError) {
      setMessage(caughtError instanceof Error ? caughtError.message : "인보이스 상태 변경에 실패했습니다.");
    }
  }

  if (error) {
    return <Card>모듈을 불러오지 못했습니다. {error}</Card>;
  }

  if (!session) {
    return <Card>모듈 정보를 불러오는 중입니다.</Card>;
  }

  if (!session.authenticated) {
    return <Card>모듈 화면은 로그인 후에 접근할 수 있습니다.</Card>;
  }

  if (!moduleData) {
    return <Card>모듈 데이터를 불러오는 중입니다.</Card>;
  }

  const details = moduleData.details;

  return (
    <div className="space-y-6">
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <Badge>{moduleData.module.enabled ? "활성" : "비활성"}</Badge>
          {moduleData.module.requiredPermissions.map((permission) => (
            <Badge key={permission}>{permission}</Badge>
          ))}
        </div>
        <div>
          <h1 className="text-3xl font-semibold">{moduleData.module.name}</h1>
          <p className="mt-2 text-sm text-muted">{moduleData.module.description}</p>
        </div>
      </Card>

      <section className="grid gap-4 md:grid-cols-2">
        {moduleData.widgets.map((widget) => (
          <Card key={widget.id} className="space-y-2">
            <p className="text-sm text-muted">{widget.title}</p>
            <p className="text-2xl font-semibold">{widget.value}</p>
            <p className="text-sm text-muted">{widget.description}</p>
          </Card>
        ))}
      </section>

      {details?.kind === "accounting" ? (
        <div className="space-y-6">
          <section className="grid gap-4 lg:grid-cols-4">
            <SummaryCard
              label="미수 금액"
              value={formatKrw(details.summary.outstandingAmountKrw)}
              description={`${details.summary.openInvoiceCount}건이 아직 수금 전입니다.`}
            />
            <SummaryCard
              label="수금 완료"
              value={formatKrw(details.summary.paidAmountKrw)}
              description={`${details.summary.paidInvoiceCount}건이 입금 처리되었습니다.`}
            />
            <SummaryCard
              label="공급가 합계"
              value={formatKrw(details.summary.totalAmountKrw)}
              description={`${details.summary.invoiceCount}건 기준 합계입니다.`}
            />
            <SummaryCard
              label="예상 부가세"
              value={formatKrw(details.compliance.vatEstimate.vatAmountKrw)}
              description={`합계 청구액 ${formatKrw(details.compliance.vatEstimate.grossAmountKrw)} 예상`}
            />
          </section>

          <Card className="space-y-4">
            <div className="space-y-1">
              <h2 className="text-2xl font-semibold">인보이스 생성</h2>
              <p className="text-sm text-muted">기본 발행 흐름을 빠르게 검증할 수 있는 간단한 등록 폼입니다.</p>
            </div>
            <form className="grid gap-3 lg:grid-cols-2" onSubmit={handleInvoiceSubmit}>
              <Input
                placeholder="고객명"
                value={invoiceDraft.customerName}
                onChange={(event) =>
                  setInvoiceDraft((current) => ({ ...current, customerName: event.target.value }))
                }
              />
              <Input
                placeholder="금액 (KRW)"
                type="number"
                value={invoiceDraft.amountKrw}
                onChange={(event) =>
                  setInvoiceDraft((current) => ({ ...current, amountKrw: event.target.value }))
                }
              />
              <Input
                type="date"
                value={invoiceDraft.issueDate}
                onChange={(event) =>
                  setInvoiceDraft((current) => ({ ...current, issueDate: event.target.value }))
                }
              />
              <Input
                type="date"
                value={invoiceDraft.dueDate}
                onChange={(event) =>
                  setInvoiceDraft((current) => ({ ...current, dueDate: event.target.value }))
                }
              />
              <Input
                className="lg:col-span-2"
                placeholder="메모"
                value={invoiceDraft.memo}
                onChange={(event) =>
                  setInvoiceDraft((current) => ({ ...current, memo: event.target.value }))
                }
              />
              <Button className="lg:col-span-2" type="submit">
                인보이스 등록
              </Button>
            </form>
          </Card>

          <Card className="space-y-4">
            <h2 className="text-2xl font-semibold">계정과목표</h2>
            <div className="space-y-2">
              {details.chartOfAccounts.map((account) => (
                <div
                  key={account.code}
                  className="rounded-xl border border-border bg-surface-elevated px-4 py-3"
                >
                  <p className="font-medium">
                    {account.code} · {account.name}
                  </p>
                  <p className="text-sm text-muted">
                    {account.category} / {account.kind}
                  </p>
                </div>
              ))}
            </div>
          </Card>

          <Card className="space-y-4">
            <h2 className="text-2xl font-semibold">최근 인보이스</h2>
            <div className="space-y-2">
              {details.invoices.map((invoice) => (
                <div
                  key={invoice.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface-elevated px-4 py-3"
                >
                  <div className="space-y-1">
                    <p className="font-medium">
                      {invoice.invoiceNumber} · {invoice.customerName}
                    </p>
                    <p className="text-sm text-muted">
                      발행 {invoice.issueDate} / 만기 {invoice.dueDate} / 상태 {invoice.status}
                    </p>
                    {invoice.memo ? <p className="text-sm text-muted">{invoice.memo}</p> : null}
                  </div>
                  <div className="flex items-center gap-2">
                    <p className="text-lg font-semibold">{formatKrw(invoice.amountKrw)}</p>
                    {invoice.status !== "paid" ? (
                      <Button onClick={() => void handleMarkInvoicePaid(invoice.id)}>입금 처리</Button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      ) : null}

      {details?.kind === "inventory" ? (
        <div className="space-y-6">
          <section className="grid gap-4 lg:grid-cols-3">
            <SummaryCard
              label="추적 SKU"
              value={details.summary.itemCount}
              description={`총 ${details.summary.totalUnits}개 수량을 관리 중입니다.`}
            />
            <SummaryCard
              label="저재고"
              value={details.summary.lowStockCount}
              description="재주문 검토가 필요한 품목 수입니다."
            />
            <SummaryCard
              label="재고 평가액"
              value={formatKrw(details.summary.inventoryValueKrw)}
              description="현재 창고 재고 기준 추정 금액입니다."
            />
          </section>

          <Card className="space-y-4">
            <div className="space-y-1">
              <h2 className="text-2xl font-semibold">재고 항목 추가</h2>
              <p className="text-sm text-muted">SKU, 기준 재고, 위치 정보를 등록해 초기 재고를 구성합니다.</p>
            </div>
            <form className="grid gap-3 lg:grid-cols-2" onSubmit={handleInventorySubmit}>
              <Input
                placeholder="SKU"
                value={inventoryDraft.sku}
                onChange={(event) =>
                  setInventoryDraft((current) => ({ ...current, sku: event.target.value }))
                }
              />
              <Input
                placeholder="항목명"
                value={inventoryDraft.name}
                onChange={(event) =>
                  setInventoryDraft((current) => ({ ...current, name: event.target.value }))
                }
              />
              <Input
                type="number"
                placeholder="현재 수량"
                value={inventoryDraft.quantityOnHand}
                onChange={(event) =>
                  setInventoryDraft((current) => ({ ...current, quantityOnHand: event.target.value }))
                }
              />
              <Input
                type="number"
                placeholder="재주문 기준"
                value={inventoryDraft.reorderPoint}
                onChange={(event) =>
                  setInventoryDraft((current) => ({ ...current, reorderPoint: event.target.value }))
                }
              />
              <Input
                type="number"
                placeholder="단가 (KRW)"
                value={inventoryDraft.unitCostKrw}
                onChange={(event) =>
                  setInventoryDraft((current) => ({ ...current, unitCostKrw: event.target.value }))
                }
              />
              <Input
                placeholder="보관 위치"
                value={inventoryDraft.location}
                onChange={(event) =>
                  setInventoryDraft((current) => ({ ...current, location: event.target.value }))
                }
              />
              <Button className="lg:col-span-2" type="submit">
                재고 저장
              </Button>
            </form>
          </Card>

          <Card className="space-y-4">
            <h2 className="text-2xl font-semibold">재고 현황</h2>
            <div className="space-y-2">
              {details.items.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface-elevated px-4 py-3"
                >
                  <div>
                    <p className="font-medium">
                      {item.sku} · {item.name}
                    </p>
                    <p className="text-sm text-muted">
                      위치 {item.location} / 재주문 기준 {item.reorderPoint}
                    </p>
                  </div>
                  <p className="text-lg font-semibold">
                    {item.quantityOnHand}개 / {formatKrw(item.unitCostKrw)}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      ) : null}

      {details?.kind === "hr" ? (
        <div className="space-y-6">
          <section className="grid gap-4 lg:grid-cols-4">
            <SummaryCard
              label="총 인원"
              value={details.summary.headcount}
              description={`${details.summary.activeCount}명이 재직 상태입니다.`}
            />
            <SummaryCard
              label="월 급여 합계"
              value={formatKrw(details.summary.monthlyPayrollKrw)}
              description="재직·휴직 인력을 포함한 월 급여 총액입니다."
            />
            <SummaryCard
              label="직원 공제 추정"
              value={formatKrw(details.compliance.employeeDeductionsKrw)}
              description={`${details.summary.insuranceEligibleCount}명 기준 4대보험 추정치입니다.`}
            />
            <SummaryCard
              label="회사 부담 추정"
              value={formatKrw(details.compliance.employerBurdenKrw)}
              description="보험 대상 인력 기준 월 부담액 추정치입니다."
            />
          </section>

          <Card className="space-y-4">
            <div className="space-y-1">
              <h2 className="text-2xl font-semibold">직원 등록</h2>
              <p className="text-sm text-muted">급여와 고용 상태를 등록하면 인사 요약과 보험 추정치가 갱신됩니다.</p>
            </div>
            <form className="grid gap-3 lg:grid-cols-2" onSubmit={handleEmployeeSubmit}>
              <Input
                placeholder="이름"
                value={employeeDraft.name}
                onChange={(event) =>
                  setEmployeeDraft((current) => ({ ...current, name: event.target.value }))
                }
              />
              <Input
                placeholder="부서"
                value={employeeDraft.department}
                onChange={(event) =>
                  setEmployeeDraft((current) => ({ ...current, department: event.target.value }))
                }
              />
              <Input
                placeholder="직책"
                value={employeeDraft.position}
                onChange={(event) =>
                  setEmployeeDraft((current) => ({ ...current, position: event.target.value }))
                }
              />
              <Input
                type="number"
                placeholder="월 급여 (KRW)"
                value={employeeDraft.monthlySalaryKrw}
                onChange={(event) =>
                  setEmployeeDraft((current) => ({ ...current, monthlySalaryKrw: event.target.value }))
                }
              />
              <select
                className={selectClassName}
                value={employeeDraft.employmentStatus}
                onChange={(event) =>
                  setEmployeeDraft((current) => ({ ...current, employmentStatus: event.target.value }))
                }
              >
                <option value="active">active</option>
                <option value="on_leave">on_leave</option>
                <option value="inactive">inactive</option>
              </select>
              <select
                className={selectClassName}
                value={employeeDraft.insuranceEligible}
                onChange={(event) =>
                  setEmployeeDraft((current) => ({ ...current, insuranceEligible: event.target.value }))
                }
              >
                <option value="true">4대보험 대상</option>
                <option value="false">보험 제외</option>
              </select>
              <Button className="lg:col-span-2" type="submit">
                직원 저장
              </Button>
            </form>
          </Card>

          <Card className="space-y-4">
            <h2 className="text-2xl font-semibold">직원 현황</h2>
            <div className="space-y-2">
              {details.employees.map((employee) => (
                <div
                  key={employee.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface-elevated px-4 py-3"
                >
                  <div>
                    <p className="font-medium">
                      {employee.name} · {employee.position}
                    </p>
                    <p className="text-sm text-muted">
                      {employee.department} / {employee.employmentStatus} /{" "}
                      {employee.insuranceEligible ? "보험 대상" : "보험 제외"}
                    </p>
                  </div>
                  <p className="text-lg font-semibold">{formatKrw(employee.monthlySalaryKrw)}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      ) : null}

      {details?.kind === "crm" ? (
        <div className="space-y-6">
          <section className="grid gap-4 lg:grid-cols-3">
            <SummaryCard
              label="오픈 파이프라인"
              value={formatKrw(details.summary.pipelineAmountKrw)}
              description={`${details.summary.openOpportunityCount}건의 진행 중 딜입니다.`}
            />
            <SummaryCard
              label="수주 금액"
              value={formatKrw(details.summary.wonAmountKrw)}
              description="완료된 영업 기회 기준 누적 금액입니다."
            />
            <SummaryCard
              label="추적 중인 기회"
              value={details.summary.opportunityCount}
              description="현재와 과거 영업 기회를 모두 포함합니다."
            />
          </section>

          <Card className="space-y-4">
            <div className="space-y-1">
              <h2 className="text-2xl font-semibold">영업 기회 추가</h2>
              <p className="text-sm text-muted">기회 이름, 금액, 예상 마감일을 입력해 파이프라인을 구성합니다.</p>
            </div>
            <form className="grid gap-3 lg:grid-cols-2" onSubmit={handleOpportunitySubmit}>
              <Input
                placeholder="기회 이름"
                value={opportunityDraft.title}
                onChange={(event) =>
                  setOpportunityDraft((current) => ({ ...current, title: event.target.value }))
                }
              />
              <Input
                placeholder="회사명"
                value={opportunityDraft.companyName}
                onChange={(event) =>
                  setOpportunityDraft((current) => ({ ...current, companyName: event.target.value }))
                }
              />
              <select
                className={selectClassName}
                value={opportunityDraft.stage}
                onChange={(event) =>
                  setOpportunityDraft((current) => ({ ...current, stage: event.target.value }))
                }
              >
                <option value="lead">lead</option>
                <option value="proposal">proposal</option>
                <option value="negotiation">negotiation</option>
                <option value="won">won</option>
                <option value="lost">lost</option>
              </select>
              <Input
                type="number"
                placeholder="금액 (KRW)"
                value={opportunityDraft.amountKrw}
                onChange={(event) =>
                  setOpportunityDraft((current) => ({ ...current, amountKrw: event.target.value }))
                }
              />
              <Input
                placeholder="담당자"
                value={opportunityDraft.owner}
                onChange={(event) =>
                  setOpportunityDraft((current) => ({ ...current, owner: event.target.value }))
                }
              />
              <Input
                type="date"
                value={opportunityDraft.expectedCloseDate}
                onChange={(event) =>
                  setOpportunityDraft((current) => ({
                    ...current,
                    expectedCloseDate: event.target.value
                  }))
                }
              />
              <Button className="lg:col-span-2" type="submit">
                기회 저장
              </Button>
            </form>
          </Card>

          <Card className="space-y-4">
            <h2 className="text-2xl font-semibold">영업 파이프라인</h2>
            <div className="space-y-2">
              {details.opportunities.map((opportunity) => (
                <div
                  key={opportunity.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface-elevated px-4 py-3"
                >
                  <div>
                    <p className="font-medium">
                      {opportunity.title} · {opportunity.companyName}
                    </p>
                    <p className="text-sm text-muted">
                      단계 {opportunity.stage} / 담당 {opportunity.owner} / 마감 {opportunity.expectedCloseDate}
                    </p>
                  </div>
                  <p className="text-lg font-semibold">{formatKrw(opportunity.amountKrw)}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      ) : null}

      {message ? <p className="text-sm text-muted">{message}</p> : null}
    </div>
  );
}
