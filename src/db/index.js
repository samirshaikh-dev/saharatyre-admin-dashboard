import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { CONFIG } from "@/config/config";
import * as schema from "./schema";

let dbInstance = null;

export function getDb() {
  if (dbInstance) {
    return dbInstance;
  }

  const databaseUrl = CONFIG.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL environment variable is not configured.");
  }

  const sql = neon(databaseUrl);
  dbInstance = drizzle(sql, { schema });
  return dbInstance;
}
