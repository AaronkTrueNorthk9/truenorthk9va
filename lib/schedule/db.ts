// Database layer: Cloudflare D1 via the "DB" binding (wrangler.jsonc).
// Local dev gets a local D1 through initOpenNextCloudflareForDev() in next.config.ts (stored in .wrangler/state).
import { getCloudflareContext } from "@opennextjs/cloudflare";

export type Row = Record<string, unknown>;
export type Stmt = { sql: string; params: unknown[] };
export interface Db {
  all<T = Row>(sql: string, ...params: unknown[]): Promise<T[]>;
  first<T = Row>(sql: string, ...params: unknown[]): Promise<T | null>;
  run(sql: string, ...params: unknown[]): Promise<{ changes: number }>;
  batch(stmts: Stmt[]): Promise<void>; // atomic: all succeed or none
}

type D1 = { prepare(sql: string): { bind(...p: unknown[]): { all(): Promise<{ results: Row[] }>; first(): Promise<Row | null>; run(): Promise<{ meta: { changes: number } }> } }; batch(s: unknown[]): Promise<unknown> };

const norm = (p: unknown[]) => p.map((v) => (v === undefined ? null : typeof v === "boolean" ? (v ? 1 : 0) : v));

function d1Db(d1: D1): Db {
  return {
    all: async (sql, ...p) => (await d1.prepare(sql).bind(...norm(p)).all()).results as never,
    first: async (sql, ...p) => (await d1.prepare(sql).bind(...norm(p)).first()) as never,
    run: async (sql, ...p) => ({ changes: (await d1.prepare(sql).bind(...norm(p)).run()).meta.changes }),
    batch: async (stmts) => { await d1.batch(stmts.map((s) => d1.prepare(s.sql).bind(...norm(s.params)))); },
  };
}

let seeded = false;

export async function getDb(): Promise<Db> {
  const { env } = await getCloudflareContext({ async: true });
  const d1 = (env as unknown as { DB?: D1 }).DB;
  if (!d1) throw new Error("Database binding DB is not configured.");
  const db = d1Db(d1);
  // Local preview only: fill an empty database with clearly marked SAMPLE data.
  if (!seeded && process.env.SEED_SAMPLE === "1" && process.env.NODE_ENV !== "production") {
    seeded = true;
    const n = (await db.first<{ n: number }>("SELECT COUNT(*) AS n FROM bookings"))?.n ?? 0;
    if (n === 0) await (await import("./sample")).seedSample(db);
  }
  return db;
}
