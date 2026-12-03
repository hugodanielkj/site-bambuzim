import Link from "next/link";
import { isOneSize } from "@/domain/catalog";
import { formatBRL } from "@/domain/money";
import { LOW_STOCK_THRESHOLD } from "@/domain/stock";
import type { Product } from "@/server/services/products.service";
import { photoUrl } from "@/server/storage/images";

export function ProductCard({ product, priority }: { product: Product; priority?: boolean }) {
  const cover = product.photos[0];
  // Só peças com estoque contado em todos os tamanhos e poucas unidades no total.
  const units = product.sizes.map((s) => product.available[s]);
  const fewLeft =
    units.length > 0 &&
    units.every((u) => typeof u === "number") &&
    (units as number[]).reduce((a, b) => a + b, 0) <= LOW_STOCK_THRESHOLD;
  return (
    <Link href={`/p/${product.id}`} className="group animate-surge block">
      <div className="rounded-nuvem bg-linho relative aspect-[4/5] overflow-hidden">
        {cover && (
          <img
            src={photoUrl(cover.storageKey, "sm")}
            alt={product.name}
            loading={priority ? "eager" : "lazy"}
            decoding="async"
            className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        )}
        {fewLeft && (
          <span className="bg-creme/90 text-pessego-700 absolute top-3 left-3 rounded-full px-2.5 py-1 text-[0.65rem] font-bold tracking-wide backdrop-blur">
            Últimas unidades
          </span>
        )}
        {product.photos.length > 1 && (
          <span className="bg-creme/85 text-musgo absolute right-3 bottom-3 rounded-full px-2 py-0.5 text-[0.65rem] font-semibold backdrop-blur">
            {product.photos.length} fotos
          </span>
        )}
      </div>
      <div className="px-1 pt-3">
        {product.brand && <p className="rotulo">{product.brand}</p>}
        <h3 className="text-tinta mt-0.5 font-sans text-[0.95rem] leading-snug font-semibold">
          {product.name}
        </h3>
        <p className="mt-1 flex items-baseline justify-between gap-2">
          <span className="text-oliva font-semibold">{formatBRL(product.priceCents)}</span>
          {!isOneSize(product.sizes) && (
            <span className="text-musgo truncate text-xs">{product.sizes.join(" · ")}</span>
          )}
        </p>
      </div>
    </Link>
  );
}
