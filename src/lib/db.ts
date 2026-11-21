import mysql, { type Pool } from "mysql2/promise";

const globalForPool = globalThis as typeof globalThis & {
  habitFlowPool?: Pool;
};

export function getPool(): Pool {
  if (!process.env.DATABASE_URL) {
    throw new Error(
      "DATABASE_URL is missing. Copy .env.example to .env.local and configure MySQL.",
    );
  }

  if (!globalForPool.habitFlowPool) {
    globalForPool.habitFlowPool = mysql.createPool(process.env.DATABASE_URL);
  }

  return globalForPool.habitFlowPool;
}
