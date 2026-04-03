# Phase 0 Core Shell Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a runnable Phase 0 ERP shell from an empty workspace using the provided product spec.

**Architecture:** Use an npm workspace monorepo with a Fastify core API and a Next.js web shell. Keep the first cut focused on a persisted settings/auth/module registry flow, theme switching, and a lightweight MCP-style query surface so the system boots cleanly and is ready for module expansion.

**Tech Stack:** Next.js 15, React 19, Fastify, PostgreSQL, Tailwind CSS, Vitest, TypeScript

---

### Task 1: Workspace And Contracts

**Files:**
- Create: `package.json`
- Create: `tsconfig.base.json`
- Create: `packages/modules/*/manifest.json`
- Create: `themes/*/tailwind.preset.ts`
- Test: `packages/core/tests/registry.test.ts`
- Test: `packages/web/tests/themes.test.ts`

- [ ] **Step 1: Write failing tests for module discovery and theme resolution**
- [ ] **Step 2: Run the tests and confirm import failures**
- [ ] **Step 3: Add workspace configuration plus static manifests and theme presets**
- [ ] **Step 4: Implement the minimal registry and theme catalog code to satisfy the tests**
- [ ] **Step 5: Re-run the targeted tests**

### Task 2: Core API Shell

**Files:**
- Create: `packages/core/src/app.ts`
- Create: `packages/core/src/server.ts`
- Create: `packages/core/src/auth/*`
- Create: `packages/core/src/db/*`
- Create: `packages/core/src/plugin-loader/*`
- Create: `packages/core/src/routes/*`
- Create: `packages/core/src/mcp/*`
- Test: `packages/core/tests/security.test.ts`

- [ ] **Step 1: Write failing tests for password hashing and BYOK encryption helpers**
- [ ] **Step 2: Implement the helpers and bootstrapping services**
- [ ] **Step 3: Wire Fastify routes for auth, dashboard, modules, themes, company, and AI settings**
- [ ] **Step 4: Verify targeted tests pass**

### Task 3: Web Shell

**Files:**
- Create: `packages/web/src/app/**/*`
- Create: `packages/web/src/components/**/*`
- Create: `packages/web/src/lib/*`
- Create: `packages/web/tailwind.config.ts`
- Test: `packages/web/tests/themes.test.ts`

- [ ] **Step 1: Keep theme tests red until the catalog exists**
- [ ] **Step 2: Implement a client-driven dashboard, login page, settings pages, and module fallback route**
- [ ] **Step 3: Hook pages to the Fastify API via a small fetch client**
- [ ] **Step 4: Run web tests and a production build**

### Task 4: Delivery Verification

**Files:**
- Create: `docker-compose.yml`
- Create: `packages/core/Dockerfile`
- Create: `packages/web/Dockerfile`

- [ ] **Step 1: Add Docker Compose services with health checks and sane local defaults**
- [ ] **Step 2: Build the workspace**
- [ ] **Step 3: Run tests**
- [ ] **Step 4: Fix the last issues until the scaffold is shippable**

