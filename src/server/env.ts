import { z } from "zod";

/**
 * Variáveis de ambiente validadas na primeira leitura.
 * Falha cedo e com mensagem clara se algo obrigatório faltar.
 */
const schema = z.object({
  DATABASE_URL: z.string().url(),
  PUBLIC_BASE_URL: z.string().url().default("http://localhost:3000"),
  ADMIN_PASSWORD: z.string().min(8, "ADMIN_PASSWORD precisa ter pelo menos 8 caracteres"),
  SESSION_SECRET: z.string().min(32, "SESSION_SECRET precisa ter pelo menos 32 caracteres"),
  STORAGE_DIR: z.string().default("./storage"),
  PIX_KEY: z.string().default(""),
  PIX_MERCHANT_NAME: z.string().default("BAMBUZIM BABY"),
  PIX_MERCHANT_CITY: z.string().default("SAO PAULO"),
});

export type Env = z.infer<typeof schema>;

let cached: Env | undefined;

export function env(): Env {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`);
    throw new Error(`Configuração inválida no .env:\n${issues.join("\n")}`);
  }
  cached = parsed.data;
  return cached;
}

export function publicUrl(path: string): string {
  return new URL(path, env().PUBLIC_BASE_URL).toString();
}
