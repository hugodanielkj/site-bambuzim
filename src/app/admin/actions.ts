"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { ITEM_STATUSES } from "@/domain/order-status";
import { parseBRL } from "@/domain/money";
import {
  allowLoginAttempt,
  checkPassword,
  endSession,
  requireAdmin,
  startSession,
} from "@/server/auth/session";
import { toActionError, UserFacingError, type ActionResult } from "@/server/errors";
import {
  cancelOrder,
  confirmPayment,
  markItemRefunded,
  markPickedUp,
  rejectPaymentReport,
  reopenExpiredOrder,
  setItemsStatus,
} from "@/server/services/orders.service";
import {
  deleteProduct,
  saveProduct,
  setProductVisibility,
  type PhotoSlot,
  type ProductInput,
} from "@/server/services/products.service";
import { getStoreSettings, updateStoreSettings } from "@/server/services/settings.service";

/** Executa uma ação do painel: exige login, trata erros e atualiza as telas. */
async function adminAction<T = undefined>(run: () => Promise<T>): Promise<ActionResult<T>> {
  await requireAdmin();
  try {
    const data = await run();
    revalidatePath("/", "layout");
    return { ok: true, data };
  } catch (error) {
    return toActionError(error);
  }
}

// --- Sessão -----------------------------------------------------------------

export async function loginAction(
  _prev: { error?: string },
  formData: FormData,
): Promise<{ error?: string }> {
  const ip = (await headers()).get("x-forwarded-for") ?? "local";
  if (!allowLoginAttempt(ip)) return { error: "Muitas tentativas. Espere um minutinho." };
  if (!checkPassword(String(formData.get("password") ?? ""))) {
    return { error: "Senha incorreta" };
  }
  await startSession();
  redirect("/admin");
}

export async function logoutAction() {
  await endSession();
  redirect("/admin/entrar");
}

// --- Pedidos ----------------------------------------------------------------

export async function confirmPaymentAction(orderId: string) {
  return adminAction(() => confirmPayment(orderId));
}

export async function rejectPaymentAction(orderId: string) {
  return adminAction(() => rejectPaymentReport(orderId));
}

export async function reopenExpiredOrderAction(orderId: string) {
  return adminAction(() => reopenExpiredOrder(orderId));
}

export async function cancelOrderAction(orderId: string) {
  return adminAction(() => cancelOrder(orderId));
}

export async function markPickedUpAction(orderId: string, pickedUp: boolean) {
  return adminAction(() => markPickedUp(orderId, pickedUp));
}

export async function setItemsStatusAction(itemIds: string[], status: string) {
  return adminAction(() => setItemsStatus(itemIds, z.enum(ITEM_STATUSES).parse(status)));
}

export async function markRefundedAction(itemId: string, refunded: boolean) {
  return adminAction(() => markItemRefunded(itemId, refunded));
}

// --- Peças ------------------------------------------------------------------

const photoSlotsSchema = z.array(
  z.union([
    z.object({ existingId: z.uuid() }),
    z.object({ newIndex: z.number().int().min(0).max(10) }),
  ]),
);

function parseStock(value: FormDataEntryValue | null): Record<string, unknown> {
  try {
    const parsed = JSON.parse(String(value ?? "{}"));
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export async function saveProductAction(
  productId: string | null,
  formData: FormData,
): Promise<ActionResult<{ id: string }>> {
  return adminAction(async () => {
    const priceCents = parseBRL(String(formData.get("price") ?? ""));
    if (priceCents === null) throw new UserFacingError("Preço inválido. Ex.: 89,90");

    let photoSlots: PhotoSlot[];
    try {
      photoSlots = photoSlotsSchema.parse(JSON.parse(String(formData.get("photoSlots") ?? "[]")));
    } catch {
      throw new UserFacingError("Fotos inválidas, recarregue a página");
    }
    const newFiles = formData.getAll("newPhotos").filter((f): f is File => f instanceof File);

    try {
      return await saveProduct({
        id: productId ?? undefined,
        photoSlots,
        newFiles,
        input: {
          name: String(formData.get("name") ?? ""),
          brand: String(formData.get("brand") ?? ""),
          description: String(formData.get("description") ?? ""),
          store: String(formData.get("store") ?? ""),
          priceCents,
          sizes: formData.getAll("sizes").map(String),
          audience: String(formData.get("audience") ?? "") as ProductInput["audience"],
          category: String(formData.get("category") ?? ""),
          gender: String(formData.get("gender") ?? "") as ProductInput["gender"],
          stock: parseStock(formData.get("stock")),
          isVisible: formData.get("isVisible") !== "false",
        },
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        throw new UserFacingError(error.issues[0]?.message ?? "Confira os campos");
      }
      throw error;
    }
  });
}

export async function setVisibilityAction(productId: string, isVisible: boolean) {
  return adminAction(() => setProductVisibility(productId, isVisible));
}

export async function deleteProductAction(productId: string) {
  const result = await adminAction(() => deleteProduct(productId));
  if (result.ok) redirect("/admin/pecas");
  return result;
}

// --- Ajustes ----------------------------------------------------------------

export async function saveSettingsAction(_prev: ActionResult | null, formData: FormData) {
  return adminAction(async () => {
    await updateStoreSettings({
      ordersOpen: formData.get("ordersOpen") === "on",
      deadline: String(formData.get("deadline") ?? ""),
      pickupInfo: String(formData.get("pickupInfo") ?? ""),
      whatsapp: String(formData.get("whatsapp") ?? ""),
      announcement: String(formData.get("announcement") ?? ""),
      paymentWindowMinutes: Number(formData.get("paymentWindowMinutes") ?? 5),
    });
  });
}

export async function setOrdersOpenAction(open: boolean) {
  return adminAction(async () => {
    await updateStoreSettings({ ...(await getStoreSettings()), ordersOpen: open });
  });
}
