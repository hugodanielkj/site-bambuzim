import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { env } from "../env";

/**
 * Sessão do painel da V: senha única (ADMIN_PASSWORD) e cookie assinado com HMAC.
 * Há uma só administradora, então não precisamos de tabela de usuários.
 */

const COOKIE = "bz_admin";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 dias: a V não precisa logar toda hora

function sign(payload: string): string {
  return createHmac("sha256", env().SESSION_SECRET).update(payload).digest("base64url");
}

function safeEqual(a: string, b: string): boolean {
  // Compara hashes de tamanho fixo para não vazar o tamanho da senha.
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

export function checkPassword(password: string): boolean {
  return safeEqual(password, env().ADMIN_PASSWORD);
}

export function createSessionValue(now = Date.now()): string {
  const payload = Buffer.from(JSON.stringify({ exp: now + MAX_AGE_SECONDS * 1000 })).toString(
    "base64url",
  );
  return `${payload}.${sign(payload)}`;
}

export function isValidSessionValue(value: string | undefined, now = Date.now()): boolean {
  if (!value) return false;
  const [payload, signature] = value.split(".");
  if (!payload || !signature || !safeEqual(signature, sign(payload))) return false;
  try {
    const { exp } = JSON.parse(Buffer.from(payload, "base64url").toString()) as { exp: number };
    return typeof exp === "number" && exp > now;
  } catch {
    return false;
  }
}

export async function startSession(): Promise<void> {
  (await cookies()).set(COOKIE, createSessionValue(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function endSession(): Promise<void> {
  (await cookies()).delete(COOKIE);
}

export async function isAdmin(): Promise<boolean> {
  return isValidSessionValue((await cookies()).get(COOKIE)?.value);
}

/** Use no topo de toda página e Server Action do painel. */
export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) redirect("/admin/entrar");
}

// Limite simples de tentativas de login (em memória; suficiente para 1 servidor local).
const attempts = new Map<string, { count: number; resetAt: number }>();
export function allowLoginAttempt(clientKey: string, now = Date.now()): boolean {
  const entry = attempts.get(clientKey);
  if (!entry || entry.resetAt < now) {
    attempts.set(clientKey, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  entry.count += 1;
  return entry.count <= 5;
}
