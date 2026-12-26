import mysql, { type Pool } from "mysql2/promise";

// Single shared connection pool so every request reuses open MySQL connections
// instead of opening a brand new connection each time.
let pool: Pool | null = null;

function getMysqlConfig() {
  const url = process.env["DATABASE_URL"]?.trim();
  if (url) {
    return { type: "url" as const, url };
  }

  const host = process.env["MYSQL_HOST"]?.trim();
  const user = process.env["MYSQL_USER"]?.trim();
  const database = process.env["MYSQL_DATABASE"]?.trim();
  const port = Number(process.env["MYSQL_PORT"] ?? "3306");
  const password = process.env["MYSQL_PASSWORD"] ?? "";

  if (host && user && database) {
    return {
      type: "fields" as const,
      host,
      port: Number.isFinite(port) && port > 0 ? port : 3306,
      user,
      password,
      database,
    };
  }

  return null;
}

export function isMysqlConfigured(): boolean {
  return getMysqlConfig() !== null;
}

export function getPool(): Pool {
  const config = getMysqlConfig();
  if (!config) {
    throw new Error(
      "MySQL is not configured. Copy .env.example to .env and set your MySQL credentials.",
    );
  }

  if (pool) return pool;

  if (config.type === "url") {
    pool = mysql.createPool({
      uri: config.url,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
    });
    return pool;
  }

  pool = mysql.createPool({
    host: config.host,
    port: config.port,
    user: config.user,
    password: config.password,
    database: config.database,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
  });

  return pool;
}
