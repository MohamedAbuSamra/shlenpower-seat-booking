import { Injectable, OnModuleDestroy } from '@nestjs/common';
import type { Pool, PoolClient } from 'pg';
import { closePool, getPool } from './pool';

export type Queryable = Pick<Pool | PoolClient, 'query'>;

@Injectable()
export class DatabaseService implements OnModuleDestroy {
  get pool(): Pool {
    return getPool();
  }

  async onModuleDestroy(): Promise<void> {
    await closePool();
  }

  async withTransaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await fn(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}
