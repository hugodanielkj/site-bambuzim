import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "../env";
import * as schema from "./schema";

export type Database = PostgresJsDatabase<typeof schema>;

// Em desenvolvimento o Next recarrega módulos; guardamos a conexão no globalThis
// para não abrir um pool novo a cada alteração de arquivo.
const globalForDb = globalThis as unknown as { bambuzimDb?: Database };

function createDb(): Database {
  const client = postgres(env().DATABASE_URL, { max: 10 });
  return drizzle(client, { schema });
}

export function db(): Database {
  globalForDb.bambuzimDb ??= createDb();
  return globalForDb.bambuzimDb;
}

export type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
