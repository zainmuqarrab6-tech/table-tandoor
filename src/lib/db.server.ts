import mysql, { type Pool } from "mysql2/promise";

// Single shared connection pool so every request reuses open MySQL connections
// instead of opening a brand new connection each time.
let pool: Pool | null = null;

export function isMysqlConfigured(): boolean {
  const url = process.env["DATABASE_URL"];
  if (url && url.trim().length > 0) return true;
  return Boolean(process.env["MYSQL_HOST"] && process.env["MYSQL_USER"] && process.env["MYSQL_DATABASE"]);
}

export function getPool(): Pool {
  if (!isMysqlConfigured()) {
    throw new Error("MySQL is not configured. Copy .env.example to .env and set your MySQL credentials.");
  }

  if (pool) return pool;

  const url = process.env["DATABASE_URL"]?.trim();
  if (url) {
    pool = mysql.createPool({
      uri: url,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
    });
    return pool;
  }

  pool = mysql.createPool({
    host: process.env["MYSQL_HOST"],
    port: Number(process.env["MYSQL_PORT"] ?? "3306"),
    user: process.env["MYSQL_USER"],
    password: process.env["MYSQL_PASSWORD"] ?? "",
    database: process.env["MYSQL_DATABASE"],
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
  });

  return pool;
}
