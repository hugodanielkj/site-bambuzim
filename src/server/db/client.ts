import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "../env";
import * as schema from "./schema";

export type Database = PostgresJsDatabase<typeof schema>;

type Cached = { db: Database; client: postgres.Sql; schema: typeof schema };

// Em desenvolvimento o Next recarrega módulos; guardamos a conexão no globalThis
// para não abrir um pool novo a cada alteração de arquivo.
// Mas o drizzle guarda o schema junto: se schema.ts mudou (ex.: coluna nova numa
// migração), a instância antiga não conhece as colunas novas e as consultas relacionais
// as omitem em silêncio. Por isso recriamos a conexão quando o schema muda.
const globalForDb = globalThis as unknown as { bambuzimDb?: Cached };

function create(): Cached {
  const client = postgres(env().DATABASE_URL, { max: 10 });
  return { db: drizzle(client, { schema }), client, schema };
}

export function db(): Database {
  const cached = globalForDb.bambuzimDb;
  if (!cached || cached.schema !== schema) {
    // `?.end` tolera instâncias guardadas por versões anteriores deste arquivo.
    void cached?.client?.end?.({ timeout: 5 });
    globalForDb.bambuzimDb = create();
  }
  return globalForDb.bambuzimDb!.db;
}

export type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
