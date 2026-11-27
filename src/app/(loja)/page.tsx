import Image from "next/image";
import Link from "next/link";
import { ProductCard } from "@/components/store/product-card";
import { Badge, chipClasses } from "@/components/ui";
import { normalizeSize } from "@/domain/sizes";
import { listVisibleProducts, listVisibleSizes } from "@/server/services/products.service";
import { getStoreSettings } from "@/server/services/settings.service";
import panda from "../../../public/brand/panda.png";

const STEPS = [
  { n: "1", title: "Escolha", text: "peça e tamanho" },
  { n: "2", title: "Pague no Pix", text: "compramos na loja" },
  { n: "3", title: "Retire", text: "pertinho de você" },
];

export default async function StorefrontPage({
  searchParams,
}: {
  searchParams: Promise<{ tamanho?: string }>;
}) {
  const { tamanho } = await searchParams;
  const size = tamanho ? normalizeSize(tamanho) : undefined;
  const [settings, sizes, products] = await Promise.all([
    getStoreSettings(),
    listVisibleSizes(),
    listVisibleProducts({ size }),
  ]);

  return (
    <div className="px-5">
      <section className="pt-4 pb-7 text-center">
        <div className="flex justify-center">
          {settings.ordersOpen ? (
            <Badge tone="salvia">
              <span className="bg-salvia-400 size-1.5 rounded-full" />
              {settings.deadline ? `Pedidos ${settings.deadline}` : "Pedidos abertos"}
            </Badge>
          ) : (
            <Badge tone="pessego">Pedidos encerrados por enquanto</Badge>
          )}
        </div>
        <h1 className="mt-4 text-[2.1rem] leading-[1.1]">
          Novidades
          <br />
          <em className="text-pessego">da semana</em>
        </h1>
        {settings.announcement && (
          <p className="text-musgo mx-auto mt-4 max-w-xs text-[0.95rem] leading-relaxed">
            {settings.announcement}
          </p>
        )}

        <ol className="mx-auto mt-6 grid max-w-sm grid-cols-3 gap-2">
          {STEPS.map((s) => (
            <li key={s.n} className="bg-salvia-50 rounded-3xl px-2 py-2.5">
              <span className="font-display text-pessego text-lg italic">{s.n}</span>
              <p className="text-oliva mt-0.5 text-[0.8rem] font-bold">{s.title}</p>
              <p className="text-musgo text-[0.7rem] leading-tight">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {sizes.length > 1 && (
        <nav
          aria-label="Filtrar por tamanho"
          className="bg-creme/85 sticky top-16 z-20 -mx-5 mb-5 flex scrollbar-none gap-2 overflow-x-auto px-5 py-2 backdrop-blur-md"
        >
          <Link href="/" scroll={false} className={chipClasses(!size)}>
            Todos
          </Link>
          {sizes.map((s) => (
            <Link
              key={s}
              href={`/?tamanho=${encodeURIComponent(s)}`}
              scroll={false}
              className={chipClasses(size === s)}
            >
              {s}
            </Link>
          ))}
        </nav>
      )}

      {products.length > 0 ? (
        <div className="grid grid-cols-2 gap-x-4 gap-y-8">
          {products.map((p, i) => (
            <ProductCard key={p.id} product={p} priority={i < 4} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center py-16 text-center">
          <Image src={panda} alt="" className="w-28 opacity-80" />
          <p className="font-display text-oliva mt-5 text-xl">
            {size ? `Nada no tamanho ${size} ainda` : "Novidades chegando"}
          </p>
          <p className="text-musgo mt-2 text-sm">
            {size ? (
              <Link href="/" className="underline underline-offset-4">
                Ver todos os tamanhos
              </Link>
            ) : (
              "Estamos garimpando peças lindas. Volte em breve!"
            )}
          </p>
        </div>
      )}
    </div>
  );
}
