import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

function resolveKey(secret: string): Buffer {
  const hexMatch = /^[0-9a-f]{64}$/i.test(secret);

  if (hexMatch) {
    return Buffer.from(secret, "hex");
  }

  return createHash("sha256").update(secret).digest();
}

export function encryptApiKey(apiKey: string, secret: string): string {
  const iv = randomBytes(12);
  const key = resolveKey(secret);
  const cipher = createCipheriv("aes-256-gcm", key, iv);

  const encrypted = Buffer.concat([cipher.update(apiKey, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return Buffer.concat([iv, authTag, encrypted]).toString("base64");
}

export function decryptApiKey(payload: string, secret: string): string {
  const raw = Buffer.from(payload, "base64");
  const iv = raw.subarray(0, 12);
  const authTag = raw.subarray(12, 28);
  const encrypted = raw.subarray(28);
  const key = resolveKey(secret);
  const decipher = createDecipheriv("aes-256-gcm", key, iv);

  decipher.setAuthTag(authTag);

  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8");
}

export function maskApiKey(apiKey: string): string {
  if (apiKey.length <= 8) {
    return "********";
  }

  return `${apiKey.slice(0, 4)}****${apiKey.slice(-4)}`;
}
