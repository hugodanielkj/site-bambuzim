"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { toActionError, type ActionResult } from "@/server/errors";
import { createOrder, reportPayment } from "@/server/services/orders.service";

export type CheckoutState = { error?: string; fieldErrors?: { name?: string; phone?: string } };

const itemsJson = z
  .string()
  .transform((s, ctx) => {
    try {
      return JSON.parse(s) as unknown;
    } catch {
      ctx.addIssue({ code: "custom", message: "Sacola inválida" });
      return z.NEVER;
    }
  })
  .pipe(
    z.array(z.object({ productId: z.string(), size: z.string(), quantity: z.number() })).max(30),
  );

export async function placeOrderAction(
  _prev: CheckoutState,
  formData: FormData,
): Promise<CheckoutState> {
  const name = String(formData.get("name") ?? "");
  const phone = String(formData.get("phone") ?? "");
  const items = itemsJson.safeParse(String(formData.get("items") ?? "[]"));
  if (!items.success) return { error: "Não consegui ler sua sacola. Recarregue a página." };

  let token: string;
  try {
    ({ publicToken: token } = await createOrder({
      customerName: name,
      customerPhone: phone,
      items: items.data,
    }));
  } catch (error) {
    if (error instanceof z.ZodError) {
      const fieldErrors: CheckoutState["fieldErrors"] = {};
      for (const issue of error.issues) {
        if (issue.path[0] === "customerName") fieldErrors.name = issue.message;
        if (issue.path[0] === "customerPhone") fieldErrors.phone = issue.message;
      }
      if (fieldErrors.name || fieldErrors.phone) return { fieldErrors };
      return { error: "Alguma peça da sacola mudou. Revise e tente de novo." };
    }
    return { error: toActionError(error).error };
  }

  redirect(`/pedido/${token}?novo=1`);
}

export async function reportPaymentAction(token: string): Promise<ActionResult> {
  try {
    await reportPayment(token);
    revalidatePath(`/pedido/${token}`);
    return { ok: true, data: undefined };
  } catch (error) {
    return toActionError(error);
  }
}
