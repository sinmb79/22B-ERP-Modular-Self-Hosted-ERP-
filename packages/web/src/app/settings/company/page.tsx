"use client";

import { useEffect, useState } from "react";

import { apiFetch, type SessionResponse } from "../../../lib/api";
import { Button } from "../../../components/ui/button";
import { Card } from "../../../components/ui/card";
import { Input } from "../../../components/ui/input";

interface CompanyProfile {
  name: string;
  businessNumber: string;
  address: string;
  locale: string;
}

export default function CompanySettingsPage() {
  const [csrfToken, setCsrfToken] = useState<string | null>(null);
  const [company, setCompany] = useState<CompanyProfile>({
    name: "",
    businessNumber: "",
    address: "",
    locale: "ko-KR"
  });
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const session = await apiFetch<SessionResponse>("/auth/session");

      if (cancelled) {
        return;
      }

      setCsrfToken(session.csrfToken);

      if (!session.authenticated) {
        setMessage("회사 정보는 로그인 후에 설정할 수 있습니다.");
        return;
      }

      const response = await apiFetch<{ company: CompanyProfile }>("/settings/company");

      if (!cancelled) {
        setCompany(response.company);
      }
    }

    void load().catch((error) => {
      if (!cancelled) {
        setMessage(error instanceof Error ? error.message : "회사 정보를 불러오지 못했습니다.");
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  async function saveCompany() {
    if (!csrfToken) {
      setMessage("CSRF 토큰이 없어 요청을 보낼 수 없습니다.");
      return;
    }

    await apiFetch("/settings/company", {
      method: "PUT",
      csrfToken,
      body: JSON.stringify(company)
    });
    setMessage("회사 프로필을 저장했습니다.");
  }

  return (
    <div className="space-y-4">
      <Card className="space-y-2">
        <h1 className="text-3xl font-semibold">회사 프로필</h1>
        <p className="text-sm text-muted">
          회사 기본 정보를 저장하면 대시보드와 AI 설정에서 같은 기준값을 사용할 수 있습니다.
        </p>
      </Card>

      <Card className="space-y-4">
        <div className="space-y-2">
          <label className="text-sm font-medium" htmlFor="company-name">
            회사명
          </label>
          <Input
            id="company-name"
            value={company.name}
            onChange={(event) => setCompany((current) => ({ ...current, name: event.target.value }))}
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium" htmlFor="business-number">
            사업자등록번호
          </label>
          <Input
            id="business-number"
            value={company.businessNumber}
            onChange={(event) =>
              setCompany((current) => ({ ...current, businessNumber: event.target.value }))
            }
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium" htmlFor="address">
            주소
          </label>
          <Input
            id="address"
            value={company.address}
            onChange={(event) => setCompany((current) => ({ ...current, address: event.target.value }))}
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium" htmlFor="locale">
            로케일
          </label>
          <Input
            id="locale"
            value={company.locale}
            onChange={(event) => setCompany((current) => ({ ...current, locale: event.target.value }))}
          />
        </div>
        <Button onClick={() => void saveCompany()}>저장</Button>
      </Card>

      {message ? <p className="text-sm text-muted">{message}</p> : null}
    </div>
  );
}
