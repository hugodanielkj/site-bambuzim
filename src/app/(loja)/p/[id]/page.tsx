import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeftIcon } from "@/components/icons";
import { AddToBag } from "@/components/store/add-to-bag";
import { Gallery } from "@/components/store/gallery";
import { Divider } from "@/components/ui";
import { isOneSize } from "@/domain/catalog";
import { formatBRL } from "@/domain/money";
import { publicUrl } from "@/server/env";
import { getProduct } from "@/server/services/products.service";
import { getStoreSettings } from "@/server/services/settings.service";
import { photoUrl } from "@/server/storage/images";

type Props = { params: Promise<{ id: string }> };

/** Prévia bonita quando o link é colado no grupo do WhatsApp. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getProduct((await params).id);
  if (!product) return { title: "Peça não encontrada" };
  const cover = product.photos[0];
  const description = isOneSize(product.sizes)
    ? formatBRL(product.priceCents)
    : `${formatBRL(product.priceCents)} · Tamanhos ${product.sizes.join(", ")}`;
  return {
    title: product.name,
    description,
    openGraph: {
      title: product.name,
      description,
      images: cover ? [{ url: publicUrl(photoUrl(cover.storageKey, "lg")) }] : [],
    },
  };
}

export default async function ProductPage({ params }: Props) {
  const { id } = await params;
  const [product, settings] = await Promise.all([getProduct(id), getStoreSettings()]);
  if (!product) notFound();

  const cover = product.photos[0];

  return (
    <article className="px-5 pt-1">
      <Link
        href="/"
        className="text-musgo hover:text-oliva mb-3 -ml-2 inline-flex h-10 items-center gap-1 rounded-full pr-3 pl-1 text-sm"
      >
        <ChevronLeftIcon size={20} /> Vitrine
      </Link>

      <Gallery
        alt={product.name}
        photos={product.photos.map((p) => ({
          src: photoUrl(p.storageKey, "lg"),
          width: p.width,
          height: p.height,
        }))}
      />

      <header className="mt-6">
        {product.brand && <p className="rotulo">{product.brand}</p>}
        <h1 className="mt-1 text-[1.75rem] leading-tight">{product.name}</h1>
        <p className="text-oliva mt-2 text-xl font-semibold">{formatBRL(product.priceCents)}</p>
      </header>

      {product.description && (
        <p className="text-musgo mt-4 leading-relaxed whitespace-pre-line">{product.description}</p>
      )}

      <AddToBag
        ordersOpen={settings.ordersOpen}
        product={{
          id: product.id,
          name: product.name,
          priceCents: product.priceCents,
          sizes: product.sizes,
          available: product.available,
          photoUrl: cover ? photoUrl(cover.storageKey, "sm") : null,
        }}
      />

      <Divider className="mt-9 mb-6" />
      <dl className="text-musgo space-y-3 text-sm">
        <div>
          <dt className="text-oliva font-semibold">Sob encomenda</dt>
          <dd>
            Compramos sua peça na loja depois do seu Pix. Se não encontrarmos, devolvemos o valor.
          </dd>
        </div>
        {settings.pickupInfo && (
          <div>
            <dt className="text-oliva font-semibold">Retirada</dt>
            <dd className="whitespace-pre-line">{settings.pickupInfo}</dd>
          </div>
        )}
      </dl>

      {/* espaço para a barra fixa do rodapé não cobrir o conteúdo */}
      <div className="h-24" aria-hidden="true" />
    </article>
  );
}
