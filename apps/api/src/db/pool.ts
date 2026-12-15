import { Pool, PoolConfig } from 'pg';
import { env } from '../config/env';

let pool: Pool | null = null;

/** Neon rejects non-TLS connections. Local Postgres in docker compose does not use TLS. */
function databaseConfig(connectionString: string): PoolConfig {
  const remote = /(?:^|[?&])sslmode=(?:require|verify-ca|verify-full)(?:&|$)|neon\.tech/.test(
    connectionString,
  );
  const withoutChannelBinding = connectionString
    .replace(/([?&])channel_binding=[^&]*&?/g, '$1')
    .replace(/[?&]$/, '');
  const config: PoolConfig = {
    connectionString: withoutChannelBinding,
    max: remote ? 5 : 20,
  };
  if (remote) {
    config.connectionTimeoutMillis = 20000;
    config.ssl = { rejectUnauthorized: false };
  }
  return config;
}

export function getPool(): Pool {
  if (!pool) {
    pool = new Pool(databaseConfig(env.databaseUrl));
  }
  return pool;
}

export async function closePool(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
  }
}
