import Fastify from "fastify";
import cookie from "@fastify/cookie";
import cors from "@fastify/cors";
import rateLimit from "@fastify/rate-limit";
import session from "@fastify/session";

import { registerAuthRoutes } from "./auth/routes";
import { requireAuth, requireCsrf } from "./auth/middleware";
import { loadConfig } from "./config/settings";
import { getDatabase } from "./db/connection";
import { ensureSchema } from "./db/schema";
import { registerDashboardRoutes } from "./routes/dashboard";
import { registerModuleRoutes } from "./routes/modules";
import { registerSettingsRoutes } from "./routes/settings";
import { discoverModuleManifests } from "./plugin-loader/registry";
import { runActionTool } from "./mcp/tools/action";
import { runQueryTool } from "./mcp/tools/query";
import { runReportTool } from "./mcp/tools/report";
import { McpToolError } from "./mcp/tool-error";

export async function buildApp() {
  const config = loadConfig();
  const db = getDatabase(config);
  const manifests = await discoverModuleManifests();

  await ensureSchema(db, config, manifests);

  const app = Fastify({
    logger: true
  });

  await app.register(cors, {
    origin: [config.corsOrigin],
    credentials: true
  });
  await app.register(cookie);
  await app.register(session, {
    secret: config.sessionSecret,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: false,
      maxAge: 60 * 60 * 12
    },
    saveUninitialized: false
  });
  await app.register(rateLimit, {
    max: 100,
    timeWindow: "1 minute",
    keyGenerator: (request) => request.session.user?.email ?? request.ip
  });

  app.get("/health", async () => ({
    status: "ok",
    moduleCount: manifests.length,
    services: {
      api: "ready",
      db: "ready"
    }
  }));

  await registerAuthRoutes(app, db, config);

  await app.register(async (protectedRoutes) => {
    protectedRoutes.addHook("preHandler", requireAuth);
    protectedRoutes.addHook("preHandler", requireCsrf);

    await registerSettingsRoutes(protectedRoutes, db, manifests, config);
    await registerDashboardRoutes(protectedRoutes, db, manifests);
    await registerModuleRoutes(protectedRoutes, db, manifests);

    protectedRoutes.get("/mcp/tools", async () => ({
      tools: [
        {
          name: "erp:query",
          description: "Query ERP data in natural language using the configured BYOK provider."
        },
        {
          name: "erp:action",
          description: "Execute a confirmed business action that changes ERP state."
        },
        {
          name: "erp:report",
          description: "Generate a local summary report for accounting, inventory, HR, or CRM."
        }
      ]
    }));

    protectedRoutes.post("/mcp/query", async (request) => {
      const body = request.body as { question?: string };
      return runQueryTool(db, manifests, body.question ?? "", config.encryptionKey);
    });

    protectedRoutes.post("/mcp/action", async (request, reply) => {
      try {
        return await runActionTool(db, request.body);
      } catch (error) {
        if (error instanceof McpToolError) {
          return reply.code(error.statusCode).send({
            error: error.code,
            message: error.message
          });
        }

        throw error;
      }
    });

    protectedRoutes.post("/mcp/report", async (request, reply) => {
      try {
        return await runReportTool(db, request.body);
      } catch (error) {
        if (error instanceof McpToolError) {
          return reply.code(error.statusCode).send({
            error: error.code,
            message: error.message
          });
        }

        throw error;
      }
    });
  });

  return app;
}
