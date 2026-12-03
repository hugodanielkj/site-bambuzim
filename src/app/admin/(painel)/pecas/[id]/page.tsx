import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductForm } from "@/components/admin/product-form";
import { ChevronLeftIcon } from "@/components/icons";
import { env } from "@/server/env";
import { getProduct, listKnownStoresAndBrands } from "@/server/services/products.service";
import { photoUrl } from "@/server/storage/images";

export const metadata: Metadata = { title: "Editar peça" };

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [product, suggestions] = await Promise.all([
    getProduct(id, { includeHidden: true }),
    listKnownStoresAndBrands(),
  ]);
  if (!product) notFound();

  return (
    <div>
      <Link
        href="/admin/pecas"
        className="text-musgo mb-2 -ml-2 inline-flex h-10 items-center gap-1 pr-3 text-sm"
      >
        <ChevronLeftIcon size={20} /> Peças
      </Link>
      <h1 className="mb-6 text-[2rem]">Editar peça</h1>
      <ProductForm
        suggestions={suggestions}
        baseUrl={env().PUBLIC_BASE_URL}
        product={{
          id: product.id,
          name: product.name,
          brand: product.brand,
          description: product.description,
          store: product.store,
          priceCents: product.priceCents,
          sizes: product.sizes,
          audience: product.audience,
          category: product.category,
          gender: product.gender,
          stock: product.stock,
          // Reservado = estoque − disponível (só para tamanhos com quantidade).
          reserved: Object.fromEntries(
            Object.entries(product.stock).map(([size, units]) => [
              size,
              Math.max(0, units - (product.available[size] ?? units)),
            ]),
          ),
          isVisible: product.isVisible,
          photos: product.photos.map((p) => ({ id: p.id, url: photoUrl(p.storageKey) })),
        }}
      />
    </div>
  );
}
