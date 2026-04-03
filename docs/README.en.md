# 22B ERP

A modular self-hosted ERP base shell you can run with a single `docker compose up -d --build`.

[한국어](../README.md) | [English](./README.en.md)

## What It Is

22B ERP is a Phase 0 foundation for a self-hosted ERP that is easy to try, easy to extend, and structured around modules.  
Instead of forcing a full ERP rollout on day one, it lets you enable only what you need and grow from there.

## What Works Today

| Area | Current Capability |
|---|---|
| Auth | Email/password login, session auth, CSRF protection |
| Settings | Module toggles, theme switching, company profile |
| AI / BYOK | Save OpenAI, Claude, and Google API keys and pick default models |
| Dashboard | Module-aware summary widgets |
| Accounting | Chart of accounts, invoice creation, mark-as-paid flow, VAT estimate |
| Inventory | SKU creation, stock and valuation overview |
| HR | Employee records, payroll overview, Korean insurance burden estimate |
| CRM | Opportunity tracking and pipeline summary |
| MCP-style API | Query, action, and report endpoints |
| CLI | Add, remove, and list module state |

## Architecture

```mermaid
flowchart LR
  User["User"] --> Web["Next.js Web<br/>:3000"]
  Web --> API["Fastify API<br/>:4000"]
  API --> DB["PostgreSQL<br/>:5432"]
  API --> MCP["MCP-style Endpoints<br/>/mcp/query /mcp/action /mcp/report"]
  MCP --> DB
  API --> Modules["Accounting / Inventory / HR / CRM"]
```

## Quick Start

### 1. Requirements

- Docker Desktop
- Node.js 20+ or 24+
- npm

### 2. Run the stack

```bash
docker compose up -d --build
```

### 3. Open these URLs

| Service | URL |
|---|---|
| Web | [http://localhost:3000](http://localhost:3000) |
| API | [http://localhost:4000](http://localhost:4000) |
| MCP-style service | [http://localhost:4001](http://localhost:4001) |

### 4. Default login

| Field | Value |
|---|---|
| Email | `admin@22b.local` |
| Password | `changeme123!` |

Change the password before using this in any non-demo environment.

## How To Use It

### Dashboard

- Shows the active theme and enabled module count.
- Displays module-specific summary widgets when modules are enabled.

### Module Settings

- Turn modules on or off from `Settings > Modules`.
- This makes it easy to start with only the shell and expand later.

### Theme Settings

- Choose from `default`, `warm`, `modern`, `classic`, and `dark`.
- Updates both saved settings and the live UI.

### Company Profile

- Save company name, business registration number, address, and locale.
- These values become shared system context for future reporting and AI flows.

### AI / BYOK

- Save separate API keys for OpenAI, Claude, and Google.
- Pick the preferred provider for natural-language querying.
- Override the default model per provider.

## MCP-style Endpoints

This repo exposes HTTP endpoints designed around MCP-like ERP workflows.

| Endpoint | Purpose |
|---|---|
| `POST /mcp/query` | Natural-language read queries |
| `POST /mcp/action` | Confirmed state-changing actions |
| `POST /mcp/report` | Monthly, quarterly, or yearly summaries |

### Query example

```bash
curl -X POST http://localhost:4000/mcp/query \
  -H "content-type: application/json" \
  -H "x-csrf-token: <csrf-token>" \
  -b "<session-cookie>" \
  -d "{\"question\":\"open invoice summary\"}"
```

### Action example

```bash
curl -X POST http://localhost:4000/mcp/action \
  -H "content-type: application/json" \
  -H "x-csrf-token: <csrf-token>" \
  -b "<session-cookie>" \
  -d "{\"action\":\"accounting.mark_invoice_paid\",\"confirmed\":true,\"params\":{\"invoiceId\":1}}"
```

### Report example

```bash
curl -X POST http://localhost:4000/mcp/report \
  -H "content-type: application/json" \
  -H "x-csrf-token: <csrf-token>" \
  -b "<session-cookie>" \
  -d "{\"type\":\"monthly\",\"module\":\"accounting\"}"
```

## Local Development

### Run all tests

```bash
npm test
```

### Build each workspace

```bash
npm run build --workspace @22b/core
npm run build --workspace @22b/web
```

### Start dev servers

```bash
npm run dev:core
npm run dev:web
```

### Module CLI

```bash
npm run module -- list
npm run module -- add accounting
npm run module -- remove accounting
```

## Repository Layout

| Path | Purpose |
|---|---|
| `packages/core` | Fastify API, auth, DB, MCP-style logic |
| `packages/web` | Next.js web shell |
| `packages/modules` | Built-in module manifests |
| `themes` | Theme presets |
| `scripts` | Helper scripts such as the module CLI |
| `docs` | Plans and supporting docs |

## Tech Stack

| Layer | Stack |
|---|---|
| Frontend | Next.js 15, React 19, Tailwind CSS |
| Backend | Fastify, TypeScript |
| Database | PostgreSQL 16 |
| Testing | Vitest |
| Packaging | npm workspaces, Docker Compose |

## Security Defaults

- State-changing routes are protected by auth and CSRF checks.
- BYOK secrets are encrypted at rest.
- Natural-language queries are restricted to read-only SQL.
- MCP-style actions require explicit confirmation.

## Scope

This repository is intentionally focused on a runnable Phase 0 base shell.  
It is not claiming to be a complete production ERP for every accounting, tax, HR, and compliance workflow yet.

### Good next expansions

- Korean e-tax invoice and VAT filing workflows
- More detailed Korean insurance calculations by business type
- PDF invoices and exportable reports
- Module marketplace structure
- External integrations

## License

This project is licensed under the [MIT License](../LICENSE).
