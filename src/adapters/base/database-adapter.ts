
// This file defines the base interface for database adapters, which can be implemented for different database types (e.g., PostgreSQL, MySQL, etc.). 
// It includes methods for connecting to the database, listing schemas and tables, and retrieving table schemas and indexes. 
// The types defined here are simplified for demonstration purposes and may need to be expanded for real-world use cases.

export type SchemaName = string;
export type TableName = string;

// We assume all columns are of type string and nullable
export interface ColumnInfo {
  name: string;
  type: string;
  nullable: boolean;
  default?: string | null;
}

// We assume indexes are per table and not per schema
export interface IndexInfo {
  name: string;
  columns: string[];
  unique: boolean;
}

// We assume the schema name is included in the table name
export interface TableSchema {
  schema: string;
  table: string;
  columns: ColumnInfo[];
}

// We assume indexes are per table and not per schema
export interface TableIndexes {
  schema: string;
  table: string;
  indexes: IndexInfo[];
}

export interface AdapterConfig {
  connectionString?: string;
  host?: string;
  port?: number;
  user?: string;
  password?: string;
  database: string;
}

export interface DatabaseAdapter {
  readonly type: string;

  connect(config: AdapterConfig): Promise<void>;
  disconnect(): Promise<void>;

  listSchemas(): Promise<SchemaName[]>;
  listTables(schema: SchemaName): Promise<TableName[]>;

  getTableSchema(
    schema: SchemaName,
    table: TableName
  ): Promise<TableSchema>;

  getTableIndexes(
    schema: SchemaName,
    table: TableName
  ): Promise<TableIndexes>;
}
