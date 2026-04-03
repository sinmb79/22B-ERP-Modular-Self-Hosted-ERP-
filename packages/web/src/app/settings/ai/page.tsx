"use client";

import { useEffect, useState } from "react";

import { apiFetch, type SessionResponse } from "../../../lib/api";
import { Button } from "../../../components/ui/button";
import { Card } from "../../../components/ui/card";
import { Input } from "../../../components/ui/input";

type ProviderId = "openai" | "claude" | "google";

interface Preferences {
  preferredProvider: ProviderId;
  models: Record<ProviderId, string>;
}

interface ProvidersResponse {
  preferences: Preferences;
  providers: Array<{
    provider: ProviderId;
    configured: boolean;
    maskedKey: string | null;
    updatedAt: string | null;
    lastTestedAt: string | null;
  }>;
}

export default function AiSettingsPage() {
  const [csrfToken, setCsrfToken] = useState<string | null>(null);
  const [providers, setProviders] = useState<ProvidersResponse["providers"]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [preferences, setPreferences] = useState<Preferences>({
    preferredProvider: "openai",
    models: {
      openai: "gpt-5.4-mini",
      claude: "claude-sonnet-4-20250514",
      google: "gemini-2.5-flash"
    }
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
        setMessage("BYOK 설정은 로그인 후에 사용할 수 있습니다.");
        return;
      }

      const response = await apiFetch<ProvidersResponse>("/settings/ai");

      if (!cancelled) {
        setProviders(response.providers);
        setPreferences(response.preferences);
      }
    }

    void load().catch((error) => {
      if (!cancelled) {
        setMessage(error instanceof Error ? error.message : "AI 설정을 불러오지 못했습니다.");
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  async function testProvider(provider: ProviderId) {
    const apiKey = drafts[provider] ?? "";
    const response = await apiFetch<{ message: string; maskedKey: string }>("/settings/ai/test", {
      method: "POST",
      csrfToken: csrfToken ?? undefined,
      body: JSON.stringify({ provider, apiKey })
    });
    setMessage(`${provider}: ${response.message} (${response.maskedKey})`);
  }

  async function saveProvider(provider: ProviderId) {
    if (!csrfToken) {
      setMessage("CSRF 토큰이 없어 요청을 보낼 수 없습니다.");
      return;
    }

    const apiKey = drafts[provider] ?? "";
    const response = await apiFetch<{ maskedKey: string }>(`/settings/ai/${provider}`, {
      method: "PUT",
      csrfToken,
      body: JSON.stringify({ apiKey })
    });
    setProviders((current) =>
      current.map((item) =>
        item.provider === provider
          ? {
              ...item,
              configured: true,
              maskedKey: response.maskedKey,
              updatedAt: new Date().toISOString()
            }
          : item
      )
    );
    setMessage(`${provider} 키를 저장했습니다.`);
  }

  async function savePreferences() {
    if (!csrfToken) {
      setMessage("CSRF 토큰이 없어 요청을 보낼 수 없습니다.");
      return;
    }

    await apiFetch("/settings/ai/preferences", {
      method: "PUT",
      csrfToken,
      body: JSON.stringify(preferences)
    });
    setMessage(`기본 질의 provider를 ${preferences.preferredProvider}로 저장했습니다.`);
  }

  return (
    <div className="space-y-4">
      <Card className="space-y-2">
        <h1 className="text-3xl font-semibold">AI / BYOK 설정</h1>
        <p className="text-sm text-muted">
          공급자별 API 키 저장, 연결 테스트, 기본 모델 선택을 한 화면에서 관리합니다.
        </p>
      </Card>

      <Card className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold">기본 질의 모델</h2>
          <p className="text-sm text-muted">
            ERP 자연어 질의와 리포트 생성에서 우선 사용할 provider와 모델입니다.
          </p>
        </div>
        <div className="grid gap-3 lg:grid-cols-3">
          {(["openai", "claude", "google"] as ProviderId[]).map((provider) => (
            <Card key={provider} className="space-y-3 bg-surface-elevated shadow-none">
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold">{provider}</p>
                <Button
                  className="px-3 py-1 text-xs"
                  onClick={() =>
                    setPreferences((current) => ({
                      ...current,
                      preferredProvider: provider
                    }))
                  }
                >
                  {preferences.preferredProvider === provider ? "기본 사용중" : "기본으로 선택"}
                </Button>
              </div>
              <Input
                value={preferences.models[provider]}
                onChange={(event) =>
                  setPreferences((current) => ({
                    ...current,
                    models: {
                      ...current.models,
                      [provider]: event.target.value
                    }
                  }))
                }
              />
            </Card>
          ))}
        </div>
        <Button onClick={() => void savePreferences()}>모델 설정 저장</Button>
      </Card>

      {providers.map((provider) => (
        <Card key={provider.provider} className="space-y-4">
          <div className="space-y-1">
            <h2 className="text-xl font-semibold">{provider.provider}</h2>
            <p className="text-sm text-muted">
              현재 상태: {provider.configured ? provider.maskedKey : "미설정"}
            </p>
          </div>
          <Input
            placeholder={`${provider.provider} API key`}
            value={drafts[provider.provider] ?? ""}
            onChange={(event) =>
              setDrafts((current) => ({
                ...current,
                [provider.provider]: event.target.value
              }))
            }
          />
          <div className="flex gap-2">
            <Button className="flex-1" onClick={() => void testProvider(provider.provider)}>
              연결 테스트
            </Button>
            <Button className="flex-1" onClick={() => void saveProvider(provider.provider)}>
              키 저장
            </Button>
          </div>
        </Card>
      ))}

      {message ? <p className="text-sm text-muted">{message}</p> : null}
    </div>
  );
}
