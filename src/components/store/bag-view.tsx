"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { placeOrderAction, type CheckoutState } from "@/app/(loja)/actions";
import { CloseIcon, MinusIcon, PlusIcon } from "@/components/icons";
import { Button, Card, ErrorNote, Field, Input, LinkButton } from "@/components/ui";
import { formatBRL } from "@/domain/money";
import { cart, loadCustomer, saveCustomer, useCart } from "@/lib/cart";
import panda from "../../../public/brand/panda.png";

export function BagView({ ordersOpen, pickupInfo }: { ordersOpen: boolean; pickupInfo: string }) {
  const items = useCart();
  const [state, formAction, pending] = useActionState<CheckoutState, FormData>(
    placeOrderAction,
    {},
  );
  const [customer, setCustomer] = useState({ name: "", phone: "" });

  // Preenche com os dados da última compra (localStorage só existe no navegador).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- leitura única do localStorage após montar
    setCustomer(loadCustomer());
  }, []);

  const total = items.reduce((sum, i) => sum + i.priceCents * i.quantity, 0);
  const count = items.reduce((sum, i) => sum + i.quantity, 0);

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center px-5 py-16 text-center">
        <Image src={panda} alt="" className="w-28 opacity-80" />
        <h1 className="mt-6 text-2xl">Sua sacola está vazia</h1>
        <p className="text-musgo mt-2">Que tal dar uma olhadinha nas novidades?</p>
        <LinkButton href="/" className="mt-8">
          Ver vitrine
        </LinkButton>
      </div>
    );
  }

  return (
    <div className="px-5 pt-2">
      <h1 className="text-[1.9rem]">Sacola</h1>
      <p className="text-musgo mt-1 text-sm">
        {count} {count === 1 ? "peça" : "peças"}
      </p>

      <ul className="divide-areia/70 mt-6 divide-y">
        {items.map((item) => (
          <li key={`${item.productId}:${item.size}`} className="animate-surge flex gap-4 py-4">
            <Link
              href={`/p/${item.productId}`}
              className="bg-linho h-24 w-20 shrink-0 overflow-hidden rounded-2xl"
            >
              {item.photoUrl && (
                <img src={item.photoUrl} alt="" className="size-full object-cover" />
              )}
            </Link>
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex items-start justify-between gap-2">
                <p className="leading-snug font-semibold">{item.name}</p>
                <button
                  type="button"
                  onClick={() => cart.remove(item)}
                  aria-label={`Remover ${item.name}`}
                  className="text-musgo hover:bg-linho -mt-1 -mr-2 grid size-9 shrink-0 place-items-center rounded-full"
                >
                  <CloseIcon size={18} />
                </button>
              </div>
              <p className="text-musgo text-sm">Tamanho {item.size}</p>
              <div className="mt-auto flex items-center justify-between pt-2">
                <div className="ring-areia flex items-center rounded-full ring-1">
                  <button
                    type="button"
                    onClick={() => cart.setQuantity(item, item.quantity - 1)}
                    aria-label="Diminuir quantidade"
                    className="text-oliva grid size-9 place-items-center"
                  >
                    <MinusIcon size={16} />
                  </button>
                  <span className="w-6 text-center text-sm font-semibold tabular-nums">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => cart.setQuantity(item, item.quantity + 1)}
                    aria-label="Aumentar quantidade"
                    className="text-oliva grid size-9 place-items-center"
                  >
                    <PlusIcon size={16} />
                  </button>
                </div>
                <p className="text-oliva font-semibold">
                  {formatBRL(item.priceCents * item.quantity)}
                </p>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <div className="border-areia mt-2 flex items-baseline justify-between border-t pt-5">
        <span className="text-musgo">Total</span>
        <span className="font-display text-oliva text-2xl">{formatBRL(total)}</span>
      </div>

      {ordersOpen ? (
        <form
          action={(formData) => {
            saveCustomer({
              name: String(formData.get("name") ?? ""),
              phone: String(formData.get("phone") ?? ""),
            });
            formAction(formData);
          }}
          className="mt-8 space-y-5"
        >
          <input
            type="hidden"
            name="items"
            value={JSON.stringify(
              items.map((i) => ({ productId: i.productId, size: i.size, quantity: i.quantity })),
            )}
          />
          <Card className="space-y-5">
            <p className="text-musgo text-sm">Para quem é o pedido?</p>
            <Field label="Seu nome" error={state.fieldErrors?.name}>
              <Input
                name="name"
                autoComplete="name"
                required
                minLength={2}
                value={customer.name}
                onChange={(e) => setCustomer({ ...customer, name: e.target.value })}
              />
            </Field>
            <Field
              label="WhatsApp"
              hint="Avisamos por aqui quando suas peças chegarem"
              error={state.fieldErrors?.phone}
            >
              <Input
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="(11) 98765-4321"
                required
                value={customer.phone}
                onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
              />
            </Field>
          </Card>

          <ErrorNote>{state.error}</ErrorNote>

          <Button type="submit" size="lg" block disabled={pending}>
            {pending ? "Um instante…" : `Continuar para o Pix · ${formatBRL(total)}`}
          </Button>

          <p className="text-musgo px-2 text-center text-xs leading-relaxed">
            Compramos suas peças na loja depois do Pix. Se alguma não estiver disponível, devolvemos
            o valor.
            {pickupInfo && (
              <>
                <br />
                Retirada: {pickupInfo}
              </>
            )}
          </p>
        </form>
      ) : (
        <p className="rounded-nuvem bg-pessego-50 text-pessego-700 mt-8 p-5 text-center text-sm">
          Os pedidos desta rodada foram encerrados. Sua sacola fica guardada para a próxima! 💛
        </p>
      )}
    </div>
  );
}
