# 22B ERP — Codex Implementation Spec

## Project: 22B-ERP (Modular Self-Hosted ERP)
**Owner:** 22B Labs (sinmb79)
**Stack:** Next.js 15 + Fastify + PostgreSQL + Tailwind CSS + shadcn/ui
**License:** MIT
**Repo:** `sinmb79/22b-erp`

---

## 1. Product Vision

A modular, self-hosted ERP that anyone can deploy with `docker compose up`.
Users pick modules like apps, customize UI with themes, and query data in natural language via AI (BYOK).

**Core Differentiators vs Odoo/ERPNext:**
- One-click Docker deployment (15 min to first use)
- No per-user pricing, no feature locks
- Korean tax/insurance native (세금계산서, 4대보험, 간편장부)
- AI assistant via MCP Server (natural language queries)
- Plugin marketplace for modules + theme marketplace for UI

---

## 2. Architecture

```
┌─────────────────────────────────────────────────┐
│                  Docker Compose                  │
│                                                  │
│  ┌──────────┐  ┌──────────┐  ┌───────────────┐  │
│  │ Next.js  │  │ Fastify  │  │  PostgreSQL   │  │
│  │ Frontend │←→│   API    │←→│  (pg 16)      │  │
│  │ (3000)   │  │ (4000)   │  │  (5432)       │  │
│  └──────────┘  └────┬─────┘  └───────────────┘  │
│                     │                            │
│              ┌──────┴──────┐                     │
│              │ Plugin Loader│                     │
│              │ (dynamic)    │                     │
│              └──────┬──────┘                     │
│       ┌─────┬──────┼──────┬──────┐               │
│       │     │      │      │      │               │
│      Acct  Inv    HR    CRM   Custom             │
│    (module)(module)(mod) (mod) (mod)             │
│                                                  │
│  ┌──────────────────────────────────────┐        │
│  │     MCP Server (AI Layer)            │        │
│  │     - BYOK (Claude/OpenAI/Google)    │        │
│  │     - Natural language → SQL/Action  │        │
│  └──────────────────────────────────────┘        │
└─────────────────────────────────────────────────┘
```

---

## 3. Phase 0 — Core Shell (No Modules Yet)

### 3.1 Directory Structure

```
22b-erp/
├── docker-compose.yml
├── packages/
│   ├── core/                 # Fastify API server
│   │   ├── src/
│   │   │   ├── server.ts
│   │   │   ├── auth/         # Auth (session-based, no external IdP)
│   │   │   │   ├── routes.ts
│   │   │   │   ├── session.ts
│   │   │   │   └── middleware.ts
│   │   │   ├── plugin-loader/
│   │   │   │   ├── registry.ts      # Discovers & loads modules
│   │   │   │   ├── module-api.ts    # Interface modules must implement
│   │   │   │   └── hook-system.ts   # Lifecycle hooks for modules
│   │   │   ├── db/
│   │   │   │   ├── connection.ts
│   │   │   │   ├── migrations/
│   │   │   │   └── seed.ts
│   │   │   ├── mcp/                 # MCP Server for AI
│   │   │   │   ├── server.ts
│   │   │   │   ├── tools/
│   │   │   │   │   ├── query.ts     # Natural language → SQL
│   │   │   │   │   ├── action.ts    # Execute business actions
│   │   │   │   │   └── report.ts    # Generate summaries
│   │   │   │   └── byok.ts          # API key management
│   │   │   └── config/
│   │   │       └── settings.ts
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── web/                  # Next.js frontend
│   │   ├── src/
│   │   │   ├── app/
│   │   │   │   ├── layout.tsx
│   │   │   │   ├── page.tsx          # Dashboard
│   │   │   │   ├── login/
│   │   │   │   ├── settings/
│   │   │   │   │   ├── modules/      # Module ON/OFF UI
│   │   │   │   │   ├── themes/       # Theme selector
│   │   │   │   │   ├── ai/           # BYOK API key config
│   │   │   │   │   └── company/      # Company profile
│   │   │   │   └── [module]/         # Dynamic route per module
│   │   │   │       └── [...slug]/
│   │   │   ├── components/
│   │   │   │   ├── ui/               # shadcn/ui
│   │   │   │   ├── dashboard/
│   │   │   │   ├── module-frame/     # Renders module UI
│   │   │   │   └── theme-provider/
│   │   │   └── lib/
│   │   │       ├── api.ts
│   │   │       └── theme.ts
│   │   ├── tailwind.config.ts
│   │   └── package.json
│   └── modules/              # Built-in modules (each is independent)
│       ├── accounting/
│       │   ├── package.json
│       │   ├── manifest.json         # Module metadata
│       │   ├── api/                  # Fastify routes
│       │   ├── ui/                   # React components
│       │   ├── db/                   # Module-specific migrations
│       │   └── mcp-tools/            # Module-specific MCP tools
│       ├── inventory/
│       ├── hr/
│       └── crm/
├── themes/
│   ├── default/
│   │   └── tailwind.preset.ts
│   ├── warm/
│   ├── modern/
│   ├── classic/
│   └── dark/
└── scripts/
    ├── setup.sh              # First-time setup wizard
    └── module-cli.ts         # `erp module add accounting`
```

### 3.2 Module Interface (module-api.ts)

Every module must export:

```typescript
interface ERPModule {
  id: string;                    // e.g. "accounting"
  name: string;                  // Display name
  version: string;
  description: string;
  icon: string;                  // Lucide icon name

  // Lifecycle
  onInstall(db: Database): Promise<void>;   // Run migrations
  onUninstall(db: Database): Promise<void>; // Cleanup
  onEnable(): Promise<void>;
  onDisable(): Promise<void>;

  // API routes (Fastify plugin)
  registerRoutes(fastify: FastifyInstance): Promise<void>;

  // UI components
  getNavigationItems(): NavItem[];
  getPageComponent(path: string): React.ComponentType | null;
  getDashboardWidgets(): DashboardWidget[];

  // MCP tools (optional)
  getMCPTools?(): MCPTool[];

  // Hooks (optional)
  hooks?: {
    beforeInvoiceCreate?: (data: any) => Promise<any>;
    afterPaymentReceived?: (data: any) => Promise<void>;
    // ... extensible
  };
}
```

### 3.3 Module Manifest (manifest.json)

```json
{
  "id": "accounting",
  "name": "Accounting",
  "version": "1.0.0",
  "description": "Double-entry bookkeeping, invoicing, tax reports",
  "icon": "calculator",
  "author": "22B Labs",
  "dependencies": [],
  "koreanFeatures": {
    "세금계산서": true,
    "간편장부": true,
    "부가세신고": true
  },
  "requiredPermissions": ["read:transactions", "write:transactions"],
  "dbPrefix": "acct_"
}
```

### 3.4 MCP Server Tools

```typescript
// tools/query.ts
{
  name: "erp:query",
  description: "Query ERP data in natural language",
  inputSchema: {
    type: "object",
    properties: {
      question: { type: "string", description: "e.g. '이번 달 미수금 얼마?'" }
    }
  },
  handler: async ({ question }) => {
    // 1. LLM translates question → SQL (read-only)
    // 2. Execute against PostgreSQL
    // 3. LLM formats result as natural language
    return result;
  }
}

// tools/action.ts
{
  name: "erp:action",
  description: "Execute a business action",
  inputSchema: {
    type: "object",
    properties: {
      action: { type: "string" },
      params: { type: "object" }
    }
  }
}

// tools/report.ts
{
  name: "erp:report",
  description: "Generate a summary report",
  inputSchema: {
    type: "object",
    properties: {
      type: { type: "string", enum: ["monthly", "quarterly", "yearly"] },
      module: { type: "string" }
    }
  }
}
```

### 3.5 Theme System

```typescript
// themes/warm/tailwind.preset.ts
export default {
  theme: {
    extend: {
      colors: {
        primary: { 50: '#fef3c7', 500: '#f59e0b', 900: '#78350f' },
        surface: { DEFAULT: '#fffbeb', elevated: '#fef3c7' },
      },
      fontFamily: {
        sans: ['Pretendard', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        DEFAULT: '0.75rem',
      }
    }
  }
}
```

User selects theme → Tailwind preset file swaps → full UI recolors. No page reload needed (CSS variables bridge).

### 3.6 Docker Compose

```yaml
version: "3.9"
services:
  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: erp
      POSTGRES_USER: erp
      POSTGRES_PASSWORD: ${DB_PASSWORD:-changeme}
    volumes:
      - pgdata:/var/lib/postgresql/data
    ports:
      - "5432:5432"

  api:
    build: ./packages/core
    environment:
      DATABASE_URL: postgres://erp:${DB_PASSWORD:-changeme}@db:5432/erp
      SESSION_SECRET: ${SESSION_SECRET:-changeme}
    ports:
      - "4000:4000"
    depends_on:
      - db

  web:
    build: ./packages/web
    environment:
      NEXT_PUBLIC_API_URL: http://api:4000
    ports:
      - "3000:3000"
    depends_on:
      - api

  mcp:
    build: ./packages/core
    command: ["node", "dist/mcp/server.js"]
    environment:
      DATABASE_URL: postgres://erp:${DB_PASSWORD:-changeme}@db:5432/erp
    ports:
      - "4001:4001"
    depends_on:
      - db

volumes:
  pgdata:
```

---

## 4. Phase 0 Deliverables

| # | Task | Priority |
|---|------|----------|
| 1 | Docker Compose + PostgreSQL + health checks | P0 |
| 2 | Auth system (email/password, session-based) | P0 |
| 3 | Plugin loader (discover, enable, disable modules) | P0 |
| 4 | Module settings UI (ON/OFF toggles) | P0 |
| 5 | Theme selector (5 presets) | P0 |
| 6 | Dashboard shell (empty, modules inject widgets) | P0 |
| 7 | MCP Server with `erp:query` tool (read-only) | P1 |
| 8 | BYOK settings page (API key input/test) | P1 |
| 9 | Accounting module (chart of accounts, 세금계산서) | P1 |
| 10 | CLI tool: `erp module add/remove/list` | P2 |

---

## 5. Korean Localization Requirements

- All UI strings: Korean default, English fallback
- Currency: KRW (₩), no decimal
- Date format: YYYY년 MM월 DD일
- 세금계산서 (Tax Invoice): Standard XML format per NTS
- 4대보험 (4 Major Insurances): Calculation formulas built into HR module
- 간편장부 (Simple Bookkeeping): Simplified accounting for small businesses
- 부가세 신고 (VAT Filing): Quarterly report generation

---

## 6. Security

- All API routes behind auth middleware
- MCP query tool: READ-ONLY SQL (no INSERT/UPDATE/DELETE)
- MCP action tool: requires explicit user confirmation
- BYOK keys: encrypted at rest (AES-256), never logged
- CSRF protection on all state-changing endpoints
- Rate limiting: 100 req/min per session

---

## 7. Non-Goals (Phase 0)

- Multi-tenant / SaaS mode
- Mobile app
- Marketplace backend (module/theme distribution)
- PDF invoice generation (Phase 1)
- Integration with external accounting software
