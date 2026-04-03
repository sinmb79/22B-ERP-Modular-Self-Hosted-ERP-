import Link from "next/link";
import type { PropsWithChildren } from "react";

import { ThemeProvider } from "../components/theme-provider/theme-provider";

import "./globals.css";

export const metadata = {
  title: "22B ERP",
  description: "Modular self-hosted ERP shell for 22B Labs."
};

function NavLink({ href, children }: PropsWithChildren<{ href: string }>) {
  return (
    <Link
      href={href}
      className="rounded-full border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground transition hover:bg-surface-elevated"
    >
      {children}
    </Link>
  );
}

export default function RootLayout({ children }: Readonly<PropsWithChildren>) {
  return (
    <html lang="ko">
      <body>
        <ThemeProvider>
          <div className="mx-auto min-h-screen max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <header className="mb-8 flex flex-col gap-4 rounded-[2rem] border border-border bg-surface p-6 shadow-shell lg:flex-row lg:items-end lg:justify-between">
              <div className="space-y-2">
                <p className="text-sm uppercase tracking-[0.3em] text-muted">22B Labs</p>
                <div>
                  <h1 className="text-4xl font-semibold tracking-tight">22B ERP</h1>
                  <p className="mt-2 max-w-2xl text-sm text-muted">
                    모듈 관리, 테마 전환, 회사 정보, BYOK, 회계·재고·인사·CRM 기본 화면까지 연결된
                    셀프호스팅 ERP 시작점입니다.
                  </p>
                </div>
              </div>
              <nav className="flex flex-wrap gap-2">
                <NavLink href="/">대시보드</NavLink>
                <NavLink href="/login">로그인</NavLink>
                <NavLink href="/settings/modules">모듈</NavLink>
                <NavLink href="/settings/themes">테마</NavLink>
                <NavLink href="/settings/ai">AI</NavLink>
                <NavLink href="/settings/company">회사 정보</NavLink>
              </nav>
            </header>
            <main>{children}</main>
          </div>
        </ThemeProvider>
      </body>
    </html>
  );
}
