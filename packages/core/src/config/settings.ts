export interface AppConfig {
  port: number;
  mcpPort: number;
  databaseUrl: string;
  sessionSecret: string;
  encryptionKey: string;
  corsOrigin: string;
  seedEmail: string;
  seedPassword: string;
}

export interface ThemeOption {
  id: string;
  label: string;
  description: string;
}

export type AIProviderId = "openai" | "claude" | "google";

export interface AIPreferences {
  preferredProvider: AIProviderId;
  models: Record<AIProviderId, string>;
}

export const themeOptions: ThemeOption[] = [
  { id: "default", label: "Default", description: "Balanced teal shell for everyday ERP work." },
  { id: "warm", label: "Warm", description: "Amber-toned workspace for softer back-office workflows." },
  { id: "modern", label: "Modern", description: "Cool violet surfaces with sharper contrast." },
  { id: "classic", label: "Classic", description: "Golden paper-like palette inspired by ledgers." },
  { id: "dark", label: "Dark", description: "Low-light cockpit for longer operating sessions." }
];

export const defaultAiPreferences: AIPreferences = {
  preferredProvider: "openai",
  models: {
    openai: "gpt-5.4-mini",
    claude: "claude-sonnet-4-20250514",
    google: "gemini-2.5-flash"
  }
};

const defaultEncryptionKey =
  "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  return {
    port: Number(env.PORT ?? "4000"),
    mcpPort: Number(env.MCP_PORT ?? "4001"),
    databaseUrl: env.DATABASE_URL ?? "postgres://erp:changeme@localhost:5432/erp",
    sessionSecret:
      env.SESSION_SECRET ?? "22b-erp-dev-session-secret-please-change-me-in-production",
    encryptionKey: env.ENCRYPTION_KEY ?? defaultEncryptionKey,
    corsOrigin: env.CORS_ORIGIN ?? "http://localhost:3000",
    seedEmail: env.ADMIN_EMAIL ?? "admin@22b.local",
    seedPassword: env.ADMIN_PASSWORD ?? "changeme123!"
  };
}
