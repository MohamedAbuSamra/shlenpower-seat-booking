import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';
import { getPool, closePool } from './db/pool';

async function main(): Promise<void> {
  const pool = getPool();
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  const dir = join(__dirname, 'db', 'migrations');
  const migrations = readdirSync(dir)
    .filter((f) => f.endsWith('.sql'))
    .sort();
  for (const file of migrations) {
    const id = file.replace(/\.sql$/, '');
    const { rows } = await pool.query('SELECT 1 FROM schema_migrations WHERE id = $1', [id]);
    if (rows.length > 0) {
      continue;
    }
    const sql = readFileSync(join(dir, file), 'utf8');
    await pool.query('BEGIN');
    try {
      await pool.query(sql);
      await pool.query('INSERT INTO schema_migrations (id) VALUES ($1)', [id]);
      await pool.query('COMMIT');
      console.log(`Applied migration ${file}`);
    } catch (e) {
      await pool.query('ROLLBACK');
      throw e;
    }
  }
  await closePool();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
