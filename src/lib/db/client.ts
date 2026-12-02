// SUB ZERO X OS — SQLite Database Client (Node 22 native node:sqlite)
// Persists cleanly to ./data/subzerox.db with auto-migration & idempotent seeding.

import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { SQLITE_SCHEMA } from "./schema";
import { seedIfNeeded } from "./seed";
import { ensureSecuritySeed } from "./ensure-security-tables";

const globalForDb = globalThis as unknown as {
  __subzeroxDb?: DatabaseSync;
};

export function getDb(): DatabaseSync {
  if (globalForDb.__subzeroxDb) {
    return globalForDb.__subzeroxDb;
  }

  let dbPath = process.env.VERCEL
    ? "/tmp/subzerox.db"
    : process.env.DATABASE_PATH
    ? path.resolve(/*turbopackIgnore: true*/ process.cwd(), process.env.DATABASE_PATH)
    : path.join(process.cwd(), "data", "subzerox.db");

  try {
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  } catch {
    // Fallback for read-only serverless environments
    dbPath = "/tmp/subzerox.db";
  }

  const db = new DatabaseSync(dbPath);
  db.exec(SQLITE_SCHEMA);
  seedIfNeeded(db);
  ensureSecuritySeed(db);

  globalForDb.__subzeroxDb = db;
  return db;
}

export function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
