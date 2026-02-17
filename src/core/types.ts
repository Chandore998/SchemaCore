
export interface SchemaCache {
  version: number;
  generatedAt: string;
  database: string;

  schemas: {
    [schema: string]: {
      tables: {
        [table: string]: {
          schema: any;
          indexes: any;
        };
      };
    };
  };
}
