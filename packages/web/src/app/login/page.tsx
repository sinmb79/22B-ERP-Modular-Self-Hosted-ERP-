"use client";

import { useState, type FormEvent } from "react";

import { apiFetch } from "../../lib/api";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import { Input } from "../../components/ui/input";

export default function LoginPage() {
  const [email, setEmail] = useState("admin@22b.local");
  const [password, setPassword] = useState("changeme123!");
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      await apiFetch("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password })
      });
      setMessage("로그인 성공. 대시보드로 이동합니다.");
      window.location.href = "/";
    } catch (caughtError) {
      setMessage(caughtError instanceof Error ? caughtError.message : "로그인에 실패했습니다.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="mx-auto max-w-xl space-y-6">
      <div className="space-y-2">
        <p className="text-sm uppercase tracking-[0.3em] text-muted">Session Auth</p>
        <h1 className="text-3xl font-semibold">관리자 로그인</h1>
        <p className="text-sm text-muted">
          초기 관리자 계정이 자동 시드되어 있습니다. 운영 전에 비밀번호를 바꾸는 것을 권장합니다.
        </p>
      </div>

      <form className="space-y-4" onSubmit={handleSubmit}>
        <div className="space-y-2">
          <label className="text-sm font-medium" htmlFor="email">
            이메일
          </label>
          <Input id="email" value={email} onChange={(event) => setEmail(event.target.value)} />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium" htmlFor="password">
            비밀번호
          </label>
          <Input
            id="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </div>
        <Button className="w-full" disabled={loading} type="submit">
          {loading ? "로그인 중..." : "로그인"}
        </Button>
      </form>

      {message ? <p className="text-sm text-muted">{message}</p> : null}
    </Card>
  );
}
