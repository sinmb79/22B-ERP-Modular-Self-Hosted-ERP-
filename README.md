# 22B ERP

누구나 `docker compose up -d --build` 한 번으로 바로 실행해볼 수 있는 모듈형 셀프호스팅 ERP입니다.

[한국어](./README.md) | [English](./docs/README.en.md)

## 한눈에 보기

- 회계, 재고, 인사, CRM을 모듈처럼 켜고 끌 수 있습니다.
- 테마를 바꿔 화면 분위기를 바꿀 수 있습니다.
- OpenAI, Claude, Google Gemini 중 원하는 키를 직접 넣는 BYOK 방식을 지원합니다.
- 자연어 질의, 상태 변경 액션, 요약 리포트를 MCP 스타일 API로 제공합니다.
- Docker Compose 기준으로 `웹(3000) + API(4000) + MCP(4001) + PostgreSQL(5432)` 구성이 바로 올라옵니다.

## 이 프로젝트가 필요한 이유

기존 ERP는 대체로 설치가 무겁거나, 가격 구조가 복잡하거나, 한국 실무 흐름에 맞춘 초기 구성이 아쉬운 경우가 많습니다.  
22B ERP는 "누구나 바로 실행해보고, 필요한 모듈만 붙여서 키운다"는 방향으로 시작한 베이스 셸입니다.

## 지금 바로 되는 것

| 구분 | 현재 가능한 기능 |
|---|---|
| 인증 | 이메일/비밀번호 로그인, 세션 기반 인증, CSRF 보호 |
| 설정 | 모듈 ON/OFF, 테마 변경, 회사 정보 저장 |
| AI/BYOK | OpenAI, Claude, Google API 키 저장 및 기본 모델 선택 |
| 대시보드 | 활성 모듈 수, 테마, 핵심 요약 위젯 표시 |
| 회계 | 계정과목표, 인보이스 생성, 입금 처리, 월간 VAT 추정 |
| 재고 | SKU 등록, 수량/재주문 기준/평가액 확인 |
| 인사 | 직원 등록, 월 급여 합계, 4대보험 추정 부담 계산 |
| CRM | 영업 기회 등록, 단계별 파이프라인 요약 |
| MCP API | `erp:query`, `erp:action`, `erp:report` 성격의 엔드포인트 제공 |
| CLI | `module list/add/remove`로 모듈 상태 변경 |

## 구조

```mermaid
flowchart LR
  User["사용자"] --> Web["Next.js Web<br/>:3000"]
  Web --> API["Fastify API<br/>:4000"]
  API --> DB["PostgreSQL<br/>:5432"]
  API --> MCP["MCP-style Endpoints<br/>/mcp/query /mcp/action /mcp/report"]
  MCP --> DB
  API --> Modules["Accounting / Inventory / HR / CRM"]
```

## 빠른 시작

### 1. 준비물

- Docker Desktop
- Node.js 20+ 또는 24+
- npm

### 2. 프로젝트 실행

```bash
docker compose up -d --build
```

정상적으로 올라오면 아래 주소를 바로 열 수 있습니다.

| 서비스 | 주소 |
|---|---|
| 웹 | [http://localhost:3000](http://localhost:3000) |
| API | [http://localhost:4000](http://localhost:4000) |
| MCP | [http://localhost:4001](http://localhost:4001) |

### 3. 기본 로그인 계정

| 항목 | 값 |
|---|---|
| 이메일 | `admin@22b.local` |
| 비밀번호 | `changeme123!` |

처음 로그인한 뒤 운영 환경에서는 반드시 비밀번호를 바꾸는 것을 권장합니다.

## 화면별 사용 방법

### 대시보드

- 현재 활성 모듈 수와 테마를 보여줍니다.
- 회계, 재고, 인사, CRM이 켜져 있으면 각 모듈 핵심 숫자가 위젯으로 표시됩니다.

### 모듈 설정

- `설정 > 모듈`에서 필요한 모듈만 켤 수 있습니다.
- 베이스 셸만 먼저 써보고, 필요한 기능을 순서대로 활성화하는 흐름에 맞춰져 있습니다.

### 테마 설정

- `설정 > 테마`에서 `default`, `warm`, `modern`, `classic`, `dark` 중 선택할 수 있습니다.
- 저장 즉시 서버 설정과 클라이언트 화면에 반영됩니다.

### 회사 정보

- 회사명, 사업자등록번호, 주소, 로케일을 저장할 수 있습니다.
- 이후 문서화, AI 응답 맥락, 리포트 확장 시 공통 기준값으로 사용할 수 있습니다.

### AI / BYOK 설정

- OpenAI, Claude, Google API 키를 각각 저장할 수 있습니다.
- 어떤 공급자를 기본 질의 공급자로 쓸지 선택할 수 있습니다.
- 공급자별 기본 모델명도 직접 바꿀 수 있습니다.

## MCP 스타일 엔드포인트

이 프로젝트는 별도 MCP 서버 프레임워크 대신, ERP에 맞는 MCP 성격의 HTTP 엔드포인트를 제공합니다.

| 엔드포인트 | 설명 |
|---|---|
| `POST /mcp/query` | 자연어 질의 |
| `POST /mcp/action` | 확인이 필요한 상태 변경 |
| `POST /mcp/report` | 월간/분기/연간 요약 리포트 |

### 예시 1. 질의

```bash
curl -X POST http://localhost:4000/mcp/query \
  -H "content-type: application/json" \
  -H "x-csrf-token: <csrf-token>" \
  -b "<session-cookie>" \
  -d "{\"question\":\"open invoice summary\"}"
```

### 예시 2. 액션

```bash
curl -X POST http://localhost:4000/mcp/action \
  -H "content-type: application/json" \
  -H "x-csrf-token: <csrf-token>" \
  -b "<session-cookie>" \
  -d "{\"action\":\"accounting.mark_invoice_paid\",\"confirmed\":true,\"params\":{\"invoiceId\":1}}"
```

### 예시 3. 리포트

```bash
curl -X POST http://localhost:4000/mcp/report \
  -H "content-type: application/json" \
  -H "x-csrf-token: <csrf-token>" \
  -b "<session-cookie>" \
  -d "{\"type\":\"monthly\",\"module\":\"accounting\"}"
```

## 로컬 개발

### 전체 테스트

```bash
npm test
```

### 개별 빌드

```bash
npm run build --workspace @22b/core
npm run build --workspace @22b/web
```

### 개발 서버

```bash
npm run dev:core
npm run dev:web
```

### 모듈 CLI

```bash
npm run module -- list
npm run module -- add accounting
npm run module -- remove accounting
```

## 폴더 설명

| 경로 | 설명 |
|---|---|
| `packages/core` | Fastify API, 인증, DB, MCP 스타일 로직 |
| `packages/web` | Next.js App Router 기반 웹 셸 |
| `packages/modules` | 기본 모듈 manifest |
| `themes` | 테마 프리셋 |
| `scripts` | 모듈 CLI 등 보조 스크립트 |
| `docs` | 계획 문서와 추가 문서 |

## 기술 스택

| 영역 | 사용 기술 |
|---|---|
| Frontend | Next.js 15, React 19, Tailwind CSS |
| Backend | Fastify, TypeScript |
| Database | PostgreSQL 16 |
| Testing | Vitest |
| Packaging | npm workspaces, Docker Compose |

## 보안 기본 원칙

- 모든 상태 변경 API는 인증과 CSRF 보호 뒤에서 동작합니다.
- BYOK API 키는 평문 저장 대신 암호화 저장을 사용합니다.
- 자연어 질의는 읽기 전용 SQL만 허용하도록 제한합니다.
- `action` 계열 변경은 `confirmed: true`가 있어야 실행됩니다.

## 현재 범위와 앞으로의 확장

이 저장소는 "바로 실행 가능한 Phase 0 베이스 셸"에 초점을 맞추고 있습니다.  
즉, 실제 운영에 필요한 모든 회계/세무/인사 기능을 완전히 끝낸 제품이라기보다, 그 기능들을 안정적으로 확장할 수 있는 바닥 공사를 끝낸 상태입니다.

### 다음 확장 후보

- 한국 전자세금계산서/부가세 신고 흐름 강화
- 4대보험 계산 로직의 사업장 조건별 세분화
- PDF 송장/리포트 출력
- 모듈 마켓플레이스 구조
- 외부 서비스 연동

## 라이선스

이 프로젝트는 [MIT License](./LICENSE)를 따릅니다.

## English Guide

영문 문서는 별도 파일에서 볼 수 있습니다.  
[Open the English guide](./docs/README.en.md)
