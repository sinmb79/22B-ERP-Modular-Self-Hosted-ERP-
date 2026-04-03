"use client";

import { useEffect, useState } from "react";

import { apiFetch, type SessionResponse } from "../../../lib/api";
import { Card } from "../../../components/ui/card";
import { Switch } from "../../../components/ui/switch";

interface ModulesResponse {
  modules: Array<{
    id: string;
    name: string;
    description: string;
    enabled: boolean;
  }>;
}

export default function ModuleSettingsPage() {
  const [csrfToken, setCsrfToken] = useState<string | null>(null);
  const [modules, setModules] = useState<ModulesResponse["modules"]>([]);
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
        setMessage("모듈 설정은 로그인 후에 사용할 수 있습니다.");
        return;
      }

      const response = await apiFetch<ModulesResponse>("/settings/modules");

      if (!cancelled) {
        setModules(response.modules);
      }
    }

    void load().catch((error) => {
      if (!cancelled) {
        setMessage(error instanceof Error ? error.message : "모듈 목록을 불러오지 못했습니다.");
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  async function toggleModule(moduleId: string, enabled: boolean) {
    if (!csrfToken) {
      setMessage("CSRF 토큰이 없어 요청을 보낼 수 없습니다.");
      return;
    }

    await apiFetch(`/settings/modules/${moduleId}`, {
      method: "PUT",
      csrfToken,
      body: JSON.stringify({ enabled })
    });
    setModules((current) =>
      current.map((moduleItem) =>
        moduleItem.id === moduleId ? { ...moduleItem, enabled } : moduleItem
      )
    );
    setMessage(`${moduleId} 모듈 상태를 저장했습니다.`);
  }

  return (
    <div className="space-y-4">
      <Card className="space-y-2">
        <h1 className="text-3xl font-semibold">모듈 설정</h1>
        <p className="text-sm text-muted">필요한 모듈만 켜서 ERP 구성을 단계적으로 확장할 수 있습니다.</p>
      </Card>

      {modules.map((moduleItem) => (
        <Card key={moduleItem.id} className="flex items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-xl font-semibold">{moduleItem.name}</h2>
            <p className="text-sm text-muted">{moduleItem.description}</p>
          </div>
          <Switch
            checked={moduleItem.enabled}
            onClick={() => void toggleModule(moduleItem.id, !moduleItem.enabled)}
          />
        </Card>
      ))}

      {message ? <p className="text-sm text-muted">{message}</p> : null}
    </div>
  );
}
