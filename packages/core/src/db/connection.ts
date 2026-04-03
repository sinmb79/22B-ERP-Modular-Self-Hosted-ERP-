import postgres from "postgres";

import type { AppConfig } from "../config/settings";

export type Database = ReturnType<typeof postgres>;

let dbInstance: Database | null = null;

export function getDatabase(config: AppConfig): Database {
  if (!dbInstance) {
    dbInstance = postgres(config.databaseUrl, {
      max: 5,
      idle_timeout: 5
    });
  }

  return dbInstance;
}

export async function closeDatabase(): Promise<void> {
  if (dbInstance) {
    await dbInstance.end({ timeout: 5 });
    dbInstance = null;
  }
}

