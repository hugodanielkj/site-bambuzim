import { eq } from "drizzle-orm";
import { z } from "zod";
import { normalizeBrPhone } from "@/domain/phone";
import { db } from "../db/client";
import { settings } from "../db/schema";

export const storeSettingsSchema = z.object({
  /** Quando falso, a vitrine continua visível mas não aceita pedidos. */
  ordersOpen: z.boolean(),
  /** Texto livre exibido na vitrine. Ex.: "Pedidos até sexta, 6/12". */
  deadline: z.string().trim().max(80),
  /** Onde e quando retirar. Ex.: "Moema, SP — a partir de 10/12". */
  pickupInfo: z.string().trim().max(240),
  /** WhatsApp da V (só dígitos, com 55). */
  whatsapp: z.string().trim().max(20),
  /** Recado curto no topo da vitrine. */
  announcement: z.string().trim().max(160),
});

export type StoreSettings = z.infer<typeof storeSettingsSchema>;

export const DEFAULT_SETTINGS: StoreSettings = {
  ordersOpen: true,
  deadline: "",
  pickupInfo: "",
  whatsapp: "",
  announcement: "Peças escolhidas a dedo nos outlets, compradas sob encomenda para você.",
};

const KEY = "store";

export async function getStoreSettings(): Promise<StoreSettings> {
  const row = await db().query.settings.findFirst({ where: eq(settings.key, KEY) });
  const parsed = storeSettingsSchema.partial().safeParse(row?.value ?? {});
  return { ...DEFAULT_SETTINGS, ...(parsed.success ? parsed.data : {}) };
}

export async function updateStoreSettings(input: StoreSettings): Promise<StoreSettings> {
  const whatsapp = input.whatsapp ? (normalizeBrPhone(input.whatsapp) ?? "") : "";
  const value = storeSettingsSchema.parse({ ...input, whatsapp });
  await db()
    .insert(settings)
    .values({ key: KEY, value })
    .onConflictDoUpdate({ target: settings.key, set: { value } });
  return value;
}
