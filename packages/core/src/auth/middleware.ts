import type { FastifyReply, FastifyRequest } from "fastify";

import type { SessionUser } from "./session";

export function getSessionUser(request: FastifyRequest): SessionUser | null {
  return request.session.user ?? null;
}

export async function requireAuth(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  if (!request.session.user) {
    void reply.code(401).send({
      error: "AUTH_REQUIRED",
      message: "Login is required to access ERP routes."
    });
  }
}

export async function requireCsrf(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  if (["GET", "HEAD", "OPTIONS"].includes(request.method)) {
    return;
  }

  const expected = request.session.csrfToken;
  const provided = request.headers["x-csrf-token"];

  if (!expected || provided !== expected) {
    void reply.code(403).send({
      error: "CSRF_MISMATCH",
      message: "Missing or invalid CSRF token."
    });
  }
}

