import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCallback);

export interface SessionUser {
  id: number;
  email: string;
  name: string;
}

declare module "@fastify/session" {
  interface SessionData {
    user?: SessionUser;
    csrfToken?: string;
  }
}

function normalizePassword(input: string): string {
  return input.normalize("NFKC");
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = (await scrypt(normalizePassword(password), salt, 64)) as Buffer;
  return `${salt}:${derivedKey.toString("hex")}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const [salt, hash] = storedHash.split(":");

  if (!salt || !hash) {
    return false;
  }

  const derivedKey = (await scrypt(normalizePassword(password), salt, 64)) as Buffer;
  const expected = Buffer.from(hash, "hex");

  if (expected.length !== derivedKey.length) {
    return false;
  }

  return timingSafeEqual(expected, derivedKey);
}

export function createCsrfToken(): string {
  return randomBytes(24).toString("hex");
}

export function createSessionFingerprint(user: SessionUser): string {
  return createHash("sha256").update(`${user.id}:${user.email}`).digest("hex");
}

