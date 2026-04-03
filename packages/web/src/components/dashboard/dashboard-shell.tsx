"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { apiFetch, type SessionResponse } from "../../lib/api";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Card } from "../ui/card";

interface DashboardResponse {
  overview: {
    availableModules: number;
    enabledModules: number;
    currentThemeId: string;
  };
  modules: Array<{
    id: string;
    name: string;
    description: string;
    enabled: boolean;
  }>;
  widgets: Array<{
    id: string;
    title: string;
    value: string;
    description: string;
  }>;
}

export function DashboardShell() {
  const [session, setSession] = useState<SessionResponse | null>(null);
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const currentSession = await apiFetch<SessionResponse>("/auth/session");

        if (cancelled) {
          return;
        }

        setSession(currentSession);

        if (currentSession.authenticated) {
          const nextDashboard = await apiFetch<DashboardResponse>("/dashboard");

          if (!cancelled) {
            setDashboard(nextDashboard);
          }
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
  }, []);

  if (error) {
    return <Card>API 연결 중 오류가 발생했습니다: {error}</Card>;
  }

  if (!session) {
    return <Card>세션과 대시보드 정보를 불러오는 중입니다.</Card>;
  }

  if (!session.authenticated) {
    return (
      <Card className="space-y-4">
        <div className="space-y-2">
          <p className="text-sm uppercase tracking-[0.3em] text-muted">22B ERP</p>
          <h1 className="text-3xl font-semibold">로그인이 필요합니다</h1>
          <p className="text-sm text-muted">
            기본 관리자 계정은 <code>admin@22b.local</code> / <code>changeme123!</code> 입니다.
          </p>
        </div>
        <Link href="/login">
          <Button>로그인 화면으로 이동</Button>
        </Link>
      </Card>
    );
  }

  if (!dashboard) {
    return <Card>대시보드 데이터를 불러오는 중입니다.</Card>;
  }

  return (
    <div className="space-y-6">
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <Badge>{session.user?.name}</Badge>
          <Badge>테마 {dashboard.overview.currentThemeId}</Badge>
          <Badge>활성 모듈 {dashboard.overview.enabledModules}</Badge>
        </div>
        <div>
          <h1 className="text-3xl font-semibold">운영 대시보드</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted">
            현재 활성화된 모듈과 핵심 수치를 한 번에 확인하는 시작 화면입니다.
          </p>
        </div>
      </Card>

      <section className="grid gap-4 md:grid-cols-3">
        {dashboard.widgets.map((widget) => (
          <Card key={widget.id} className="space-y-2">
            <p className="text-sm text-muted">{widget.title}</p>
            <p className="text-2xl font-semibold">{widget.value}</p>
            <p className="text-sm text-muted">{widget.description}</p>
          </Card>
        ))}
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        {dashboard.modules.map((moduleItem) => (
          <Card key={moduleItem.id} className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-xl font-semibold">{moduleItem.name}</h2>
              <Badge>{moduleItem.enabled ? "활성" : "비활성"}</Badge>
            </div>
            <p className="text-sm text-muted">{moduleItem.description}</p>
            <Link href={`/${moduleItem.id}`}>
              <Button className="w-full">모듈 열기</Button>
            </Link>
          </Card>
        ))}
      </section>
    </div>
  );
}
