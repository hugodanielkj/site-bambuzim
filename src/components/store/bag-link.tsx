"use client";

import Link from "next/link";
import { BagIcon } from "@/components/icons";
import { useCartCount } from "@/lib/cart";

export function BagLink() {
  const count = useCartCount();
  return (
    <Link
      href="/sacola"
      className="text-oliva hover:bg-linho relative -mr-2 grid size-11 place-items-center rounded-full"
      aria-label={count ? `Sacola com ${count} ${count === 1 ? "peça" : "peças"}` : "Sacola vazia"}
    >
      <BagIcon size={24} />
      {count > 0 && (
        <span className="animate-surge bg-pessego absolute top-1 right-0.5 grid size-5 place-items-center rounded-full text-[0.7rem] font-bold text-white">
          {count}
        </span>
      )}
    </Link>
  );
}
