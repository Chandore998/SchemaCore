import { Pool } from "pg";
import {
  AdapterConfig,
  DatabaseAdapter,
  TableSchema,
  TableIndexes,
} from "../base/database-adapter.js";

export class PostgresAdapter implements DatabaseAdapter {
  readonly type = "postgres";

  private pool?: Pool;

  async connect(config: AdapterConfig): Promise<void> {
    this.pool = new Pool({
      connectionString: config.connectionString,
      host: config.host,
      port: config.port,
      user: config.user,
      password: config.password,
      database: config.database,
    });

    await this.pool.query("SELECT 1");
  }

  async disconnect(): Promise<void> {
    if (this.pool) {
      await this.pool.end();
      this.pool = undefined;
    }
  }

  private get db() {
    if (!this.pool) throw new Error("Adapter not connected");
    return this.pool;
  }

  async listSchemas(): Promise<string[]> {
    const res = await this.db.query(`
      SELECT schema_name
      FROM information_schema.schemata
      ORDER BY schema_name
    `);

    return res.rows.map((r) => r.schema_name);
  }

  async listTables(schema: string): Promise<string[]> {
    const res = await this.db.query(
      `
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = $1
        AND table_type = 'BASE TABLE'
      ORDER BY table_name
      `,
      [schema]
    );

    return res.rows.map((r) => r.table_name);
  }

  async getTableSchema(
    schema: string,
    table: string
  ): Promise<TableSchema> {
    const res = await this.db.query(
      `
      SELECT
        column_name,
        data_type,
        is_nullable,
        column_default
      FROM information_schema.columns
      WHERE table_schema = $1
        AND table_name = $2
      ORDER BY ordinal_position
      `,
      [schema, table]
    );

    return {
      schema,
      table,
      columns: res.rows.map((r) => ({
        name: r.column_name,
        type: r.data_type,
        nullable: r.is_nullable === "YES",
        default: r.column_default,
      })),
    };
  }

  async getTableIndexes(
    schema: string,
    table: string
  ): Promise<TableIndexes> {
    const res = await this.db.query(
      `
      SELECT
        i.relname AS index_name,
        ix.indisunique AS is_unique,
        array_agg(a.attname ORDER BY a.attnum) AS columns
      FROM pg_class t
      JOIN pg_namespace n ON n.oid = t.relnamespace
      JOIN pg_index ix ON t.oid = ix.indrelid
      JOIN pg_class i ON i.oid = ix.indexrelid
      JOIN pg_attribute a ON a.attrelid = t.oid
      WHERE n.nspname = $1
        AND t.relname = $2
      GROUP BY i.relname, ix.indisunique
      ORDER BY i.relname
      `,
      [schema, table]
    );

    return {
      schema,
      table,
      indexes: res.rows.map((r) => ({
        name: r.index_name,
        columns: r.columns || [],
        unique: r.is_unique,
      })),
    };
  }
}
