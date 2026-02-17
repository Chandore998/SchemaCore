import fs from "fs/promises";
import path from "path";

import { PostgresAdapter } from "../adapters/postgres/postgres-adapter.js";
import { DatabaseAdapter } from "../adapters/base/database-adapter.js";
import { SchemaCache } from "./types.js";

const CACHE_DIR = path.resolve("caches");
const CACHE_FILE = path.join(CACHE_DIR, "schema.json");

export class SchemaService {
  private adapter: DatabaseAdapter;
  private initialized = false;

  constructor() {
    // For now: hardcoded postgres
    // Later → config factory
    this.adapter = new PostgresAdapter();
  }

  private async ensureInitialized() {
    if (this.initialized) return;

    await this.adapter.connect({
      host: process.env.DB_HOST || "localhost",
      port: Number(process.env.DB_PORT || 5432),
      user: process.env.DB_USER || "postgres",
      password: process.env.DB_PASSWORD || "postgres",
      database: process.env.DB_NAME || "postgres",
    });

    this.initialized = true;
  }

  // ---------- CACHE HELPERS ----------

  private async loadCache(): Promise<SchemaCache | null> {
    try {
      const raw = await fs.readFile(CACHE_FILE, "utf-8");
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  private async saveCache(data: SchemaCache) {
    await fs.mkdir(CACHE_DIR, { recursive: true });
    await fs.writeFile(CACHE_FILE, JSON.stringify(data, null, 2), "utf-8");
  }

  private async ensureCache(): Promise<SchemaCache> {
    let cache = await this.loadCache();

    if (cache) return cache;

    console.log("Building schema cache...");

    await this.ensureInitialized();

    const schemas = await this.adapter.listSchemas();

    const newCache: SchemaCache = {
      version: 1,
      generatedAt: new Date().toISOString(),
      database: process.env.DB_NAME || "postgres",
      schemas: {},
    };

    for (const schema of schemas) {
      const tables = await this.adapter.listTables(schema);

      newCache.schemas[schema] = { tables: {} };

      for (const table of tables) {
        const tableSchema = await this.adapter.getTableSchema(
          schema,
          table
        );

        const indexes = await this.adapter.getTableIndexes(
          schema,
          table
        );

        newCache.schemas[schema].tables[table] = {
          schema: tableSchema,
          indexes,
        };
      }
    }

    await this.saveCache(newCache);
    return newCache;
  }

  // ---------- PUBLIC METHODS ----------

  async listSchemas(): Promise<string[]> {
    const cache = await this.ensureCache();
    return Object.keys(cache.schemas);
  }

  async listTables(schema: string): Promise<string[]> {
    const cache = await this.ensureCache();

    if (!cache.schemas[schema]) return [];

    return Object.keys(cache.schemas[schema].tables);
  }

  async getTableSchema(schema: string, table: string) {
    const cache = await this.ensureCache();

    return cache.schemas?.[schema]?.tables?.[table]?.schema || null;
  }

  async getTableIndexes(schema: string, table: string) {
    const cache = await this.ensureCache();

    return cache.schemas?.[schema]?.tables?.[table]?.indexes || null;
  }
}
