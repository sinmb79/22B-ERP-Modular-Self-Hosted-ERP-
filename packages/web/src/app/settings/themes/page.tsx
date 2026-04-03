"use client";

import { useEffect, useState } from "react";

import { apiFetch, type SessionResponse } from "../../../lib/api";
import { themeCatalog } from "../../../lib/theme";
import { useTheme } from "../../../components/theme-provider/theme-provider";
import { Button } from "../../../components/ui/button";
import { Card } from "../../../components/ui/card";

interface ThemesResponse {
  currentThemeId: string;
  themes: Array<{
    id: string;
    label: string;
    description: string;
  }>;
}

export default function ThemeSettingsPage() {
  const { themeId, setThemeId } = useTheme();
  const [csrfToken, setCsrfToken] = useState<string | null>(null);
  const [serverThemeId, setServerThemeId] = useState("default");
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
        setMessage("테마 설정은 로그인 후에 사용할 수 있습니다.");
        return;
      }

      const response = await apiFetch<ThemesResponse>("/settings/themes");

      if (!cancelled) {
        setServerThemeId(response.currentThemeId);
        setThemeId(response.currentThemeId);
      }
    }

    void load().catch((error) => {
      if (!cancelled) {
        setMessage(error instanceof Error ? error.message : "테마를 불러오지 못했습니다.");
      }
    });

    return () => {
      cancelled = true;
    };
  }, [setThemeId]);

  async function saveTheme(nextThemeId: string) {
    setThemeId(nextThemeId);

    if (!csrfToken) {
      setMessage("CSRF 토큰이 없어 요청을 보낼 수 없습니다.");
      return;
    }

    await apiFetch("/settings/theme", {
      method: "PUT",
      csrfToken,
      body: JSON.stringify({ themeId: nextThemeId })
    });
    setServerThemeId(nextThemeId);
    setMessage(`${nextThemeId} 테마를 저장했습니다.`);
  }

  return (
    <div className="space-y-4">
      <Card className="space-y-2">
        <h1 className="text-3xl font-semibold">테마 설정</h1>
        <p className="text-sm text-muted">
          현재 테마는 <strong>{themeId}</strong> 입니다. 미리보기와 저장을 같은 화면에서 처리할 수 있습니다.
        </p>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        {themeCatalog.map((theme) => (
          <Card key={theme.id} className="space-y-4">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-xl font-semibold">{theme.label}</h2>
                <span className="text-xs text-muted">
                  {serverThemeId === theme.id ? "저장됨" : "미리보기 가능"}
                </span>
              </div>
              <p className="text-sm text-muted">{theme.description}</p>
            </div>
            <Button className="w-full" onClick={() => void saveTheme(theme.id)}>
              적용하기
            </Button>
          </Card>
        ))}
      </div>

      {message ? <p className="text-sm text-muted">{message}</p> : null}
    </div>
  );
}
