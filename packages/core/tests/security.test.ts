import { describe, expect, test } from "vitest";

import { hashPassword, verifyPassword } from "../src/auth/session";
import { decryptApiKey, encryptApiKey } from "../src/mcp/byok";

describe("auth password helpers", () => {
  test("hashes and verifies passwords without keeping the plain text", async () => {
    const plainText = "boss-password-123!";
    const hash = await hashPassword(plainText);

    expect(hash).not.toContain(plainText);
    await expect(verifyPassword(plainText, hash)).resolves.toBe(true);
    await expect(verifyPassword("wrong-password", hash)).resolves.toBe(false);
  });
});

describe("BYOK encryption helpers", () => {
  test("round-trips encrypted API keys using AES-256-GCM", () => {
    const secret = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
    const encrypted = encryptApiKey("sk-live-demo", secret);

    expect(encrypted).not.toContain("sk-live-demo");
    expect(decryptApiKey(encrypted, secret)).toBe("sk-live-demo");
  });
});

