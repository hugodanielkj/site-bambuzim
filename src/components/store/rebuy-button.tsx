"use client";

import { useRouter } from "next/navigation";
import { BagIcon } from "@/components/icons";
import { Button } from "@/components/ui";
import { cart } from "@/lib/cart";

type Item = {
  productId: string | null;
  size: string;
  quantity: number;
  name: string;
  priceCents: number;
  photoUrl: string | null;
};

/**
 * Pedido expirado: devolve as peças para a sacola com um toque, para a cliente
 * não precisar procurar tudo de novo. O preço é revisto pelo servidor no checkout.
 */
export function RebuyButton({ items }: { items: Item[] }) {
  const router = useRouter();
  const available = items.filter((i): i is Item & { productId: string } => Boolean(i.productId));
  if (available.length === 0) return null;

  return (
    <Button
      size="lg"
      block
      onClick={() => {
        for (const item of available) {
          for (let n = 0; n < item.quantity; n++) {
            cart.add({
              productId: item.productId,
              size: item.size,
              name: item.name,
              priceCents: item.priceCents,
              photoUrl: item.photoUrl,
            });
          }
        }
        router.push("/sacola");
      }}
    >
      <BagIcon size={20} /> Colocar as peças na sacola de novo
    </Button>
  );
}
