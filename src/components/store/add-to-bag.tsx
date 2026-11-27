"use client";

import Link from "next/link";
import { useState } from "react";
import { BagIcon, CheckIcon } from "@/components/icons";
import { buttonClasses, chipClasses, cx } from "@/components/ui";
import { formatBRL } from "@/domain/money";
import { cart, useCartCount } from "@/lib/cart";

type Props = {
  product: {
    id: string;
    name: string;
    priceCents: number;
    sizes: string[];
    photoUrl: string | null;
  };
  ordersOpen: boolean;
};

/**
 * Escolha de tamanho + botão fixo no rodapé (polegar alcança fácil).
 * Um único tamanho já vem selecionado: menos um toque para a cliente.
 */
export function AddToBag({ product, ordersOpen }: Props) {
  const [size, setSize] = useState<string | null>(
    product.sizes.length === 1 ? product.sizes[0]! : null,
  );
  const [justAdded, setJustAdded] = useState(false);
  const [nudge, setNudge] = useState(false);
  const count = useCartCount();

  const add = () => {
    if (!size) {
      setNudge(true);
      setTimeout(() => setNudge(false), 600);
      return;
    }
    cart.add({
      productId: product.id,
      size,
      name: product.name,
      priceCents: product.priceCents,
      photoUrl: product.photoUrl,
    });
    setJustAdded(true);
  };

  return (
    <>
      <fieldset className="mt-7">
        <legend className="mb-3 flex w-full items-baseline justify-between">
          <span className="text-oliva text-sm font-semibold">Tamanho</span>
          {!size && (
            <span className={cx("text-musgo text-xs", nudge && "text-pessego-700")}>
              escolha um
            </span>
          )}
        </legend>
        <div className={cx("flex flex-wrap gap-2", nudge && "animate-[surge_300ms]")}>
          {product.sizes.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                setSize(s);
                setJustAdded(false);
              }}
              aria-pressed={size === s}
              className={chipClasses(size === s)}
            >
              {s}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="bg-creme/90 pb-safe shadow-flutua fixed inset-x-0 bottom-0 z-30 mx-auto max-w-xl px-5 pt-3 backdrop-blur-md">
        {!ordersOpen ? (
          <p className="text-musgo py-3 text-center text-sm">Pedidos encerrados por enquanto 💛</p>
        ) : justAdded ? (
          <div className="animate-surge">
            <p className="text-oliva mb-2.5 flex items-center justify-center gap-2 text-sm font-semibold">
              <span className="bg-salvia-100 grid size-6 place-items-center rounded-full">
                <CheckIcon size={14} />
              </span>
              {size} adicionado à sacola
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Link href="/" className={cx(buttonClasses("secondary"), "whitespace-nowrap")}>
                Ver mais peças
              </Link>
              <Link href="/sacola" className={cx(buttonClasses("primary"), "whitespace-nowrap")}>
                Ver sacola ({count})
              </Link>
            </div>
          </div>
        ) : (
          <button type="button" onClick={add} className={buttonClasses("primary", "lg", true)}>
            <BagIcon size={20} />
            {size ? `Adicionar ${size} · ${formatBRL(product.priceCents)}` : "Escolha o tamanho"}
          </button>
        )}
      </div>
    </>
  );
}
