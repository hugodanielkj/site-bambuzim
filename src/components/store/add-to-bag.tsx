"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { BagIcon, CheckIcon } from "@/components/icons";
import { buttonClasses, chipClasses, cx } from "@/components/ui";
import { isOneSize } from "@/domain/catalog";
import { LOW_STOCK_THRESHOLD } from "@/domain/stock";
import { formatBRL } from "@/domain/money";
import { cart, useCartCount } from "@/lib/cart";

type Props = {
  product: {
    id: string;
    name: string;
    priceCents: number;
    sizes: string[];
    photoUrl: string | null;
    /** Unidades disponíveis por tamanho (null = sob demanda). */
    available: Record<string, number | null>;
  };
  ordersOpen: boolean;
};

/**
 * Escolha de tamanho + botão fixo no rodapé (polegar alcança fácil).
 * - Um único tamanho já vem selecionado: menos um toque para a cliente.
 * - Produto de tamanho único (garrafinha, perfume) nem mostra a escolha.
 * - Tocar no botão sem tamanho leva a tela até os tamanhos e chama atenção para eles.
 */
export function AddToBag({ product, ordersOpen }: Props) {
  const oneSize = isOneSize(product.sizes);
  const isAvailable = (s: string) => product.available[s] !== 0;
  const orderable = product.sizes.filter(isAvailable);
  const soldOut = orderable.length === 0;
  const [size, setSize] = useState<string | null>(orderable.length === 1 ? orderable[0]! : null);
  const unitsLeft = size ? product.available[size] : null;
  const [justAdded, setJustAdded] = useState(false);
  const [nudge, setNudge] = useState(0);
  const sizesRef = useRef<HTMLFieldSetElement>(null);
  const count = useCartCount();

  const add = () => {
    if (!size) {
      sizesRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      // muda a "key" da animação para ela tocar de novo a cada toque
      setNudge((n) => n + 1);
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
      {!oneSize && (
        <fieldset ref={sizesRef} className="mt-7 scroll-mt-24">
          <legend className="mb-3 flex w-full items-baseline justify-between">
            <span className="text-oliva text-sm font-semibold">Tamanho</span>
            {!size && (
              <span
                className={cx(
                  "text-xs transition-colors",
                  nudge ? "text-pessego-700 font-semibold" : "text-musgo",
                )}
              >
                escolha um
              </span>
            )}
          </legend>
          <div
            key={nudge}
            className={cx(
              "-m-1.5 flex flex-wrap gap-2 rounded-3xl p-1.5 transition-shadow duration-300",
              nudge > 0 && !size && "animate-chamar ring-pessego/40 ring-2",
            )}
          >
            {product.sizes.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setSize(s);
                  setJustAdded(false);
                }}
                aria-pressed={size === s}
                disabled={!isAvailable(s)}
                aria-label={isAvailable(s) ? s : `${s} (esgotado)`}
                className={chipClasses(size === s, !isAvailable(s))}
              >
                {s}
              </button>
            ))}
          </div>
          {unitsLeft !== null && unitsLeft !== undefined && unitsLeft <= LOW_STOCK_THRESHOLD && (
            <p className="text-pessego-700 mt-3 text-sm font-semibold">
              {unitsLeft === 1 ? "Última unidade" : `Últimas ${unitsLeft} unidades`} no {size}
            </p>
          )}
        </fieldset>
      )}

      {oneSize &&
        unitsLeft !== null &&
        unitsLeft !== undefined &&
        unitsLeft > 0 &&
        unitsLeft <= LOW_STOCK_THRESHOLD && (
          <p className="text-pessego-700 mt-6 text-sm font-semibold">
            {unitsLeft === 1 ? "Última unidade" : `Últimas ${unitsLeft} unidades`}
          </p>
        )}

      <div className="bg-creme/90 pb-safe shadow-flutua fixed inset-x-0 bottom-0 z-30 mx-auto max-w-xl px-5 pt-3 backdrop-blur-md">
        {soldOut ? (
          <p className="text-musgo py-3 text-center text-sm">Esgotado por enquanto 😔</p>
        ) : !ordersOpen ? (
          <p className="text-musgo py-3 text-center text-sm">Pedidos encerrados por enquanto 💛</p>
        ) : justAdded ? (
          <div className="animate-surge">
            <p className="text-oliva mb-2.5 flex items-center justify-center gap-2 text-sm font-semibold">
              <span className="bg-salvia-100 grid size-6 place-items-center rounded-full">
                <CheckIcon size={14} />
              </span>
              {oneSize ? "Adicionado à sacola" : `${size} adicionado à sacola`}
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
            {!size
              ? "Escolha o tamanho"
              : oneSize
                ? `Adicionar · ${formatBRL(product.priceCents)}`
                : `Adicionar ${size} · ${formatBRL(product.priceCents)}`}
          </button>
        )}
      </div>
    </>
  );
}
