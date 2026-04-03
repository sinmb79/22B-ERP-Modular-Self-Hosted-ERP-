import type { FastifyInstance } from "fastify";
import { z } from "zod";

import type { AppConfig } from "../config/settings";
import type { Database } from "../db/connection";
import { createCsrfToken, verifyPassword } from "./session";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8)
});

interface UserRow {
  id: number;
  email: string;
  name: string;
  password_hash: string;
}

export async function registerAuthRoutes(
  app: FastifyInstance,
  db: Database,
  config: AppConfig
): Promise<void> {
  app.get("/auth/session", async (request) => {
    if (!request.session.user) {
      return {
        authenticated: false,
        user: null,
        csrfToken: null
      };
    }

    return {
      authenticated: true,
      user: request.session.user,
      csrfToken: request.session.csrfToken ?? createCsrfToken()
    };
  });

  app.post("/auth/login", async (request, reply) => {
    const payload = loginSchema.parse(request.body);
    const rows = await db<UserRow[]>`
      select id, email, name, password_hash
      from users
      where email = ${payload.email}
      limit 1
    `;
    const user = rows[0];

    if (!user) {
      return reply.code(401).send({
        error: "INVALID_CREDENTIALS",
        message: "Email or password is incorrect."
      });
    }

    const valid = await verifyPassword(payload.password, user.password_hash);

    if (!valid) {
      return reply.code(401).send({
        error: "INVALID_CREDENTIALS",
        message: "Email or password is incorrect."
      });
    }

    request.session.user = {
      id: user.id,
      email: user.email,
      name: user.name
    };
    request.session.csrfToken = createCsrfToken();

    return reply.send({
      authenticated: true,
      user: request.session.user,
      csrfToken: request.session.csrfToken,
      hint:
        payload.email === config.seedEmail
          ? "Default administrator account is active. Change credentials before production use."
          : undefined
    });
  });

  app.post("/auth/logout", async (request, reply) => {
    const expected = request.session.csrfToken;
    const provided = request.headers["x-csrf-token"];

    if (request.session.user && (!expected || provided !== expected)) {
      return reply.code(403).send({
        error: "CSRF_MISMATCH",
        message: "Missing or invalid CSRF token."
      });
    }

    await request.session.destroy();
    return reply.send({ ok: true });
  });
}

