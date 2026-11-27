import Image from "next/image";
import Link from "next/link";
import { FilterSheet, type FilterGroup } from "@/components/store/filter-sheet";
import { ProductCard } from "@/components/store/product-card";
import { Badge, chipClasses, cx } from "@/components/ui";
import {
  AUDIENCES,
  AUDIENCE_LABEL,
  findCategory,
  genderLabel,
  type Audience,
  type CatalogFilter,
} from "@/domain/catalog";
import { normalizeSize } from "@/domain/sizes";
import { getCatalog } from "@/server/services/products.service";
import { getStoreSettings } from "@/server/services/settings.service";
import panda from "../../../public/brand/panda.png";

const STEPS = [
  { n: "1", title: "Escolha", text: "peça e tamanho" },
  { n: "2", title: "Pague no Pix", text: "compramos na loja" },
  { n: "3", title: "Retire", text: "pertinho de você" },
];

/** Parâmetros da URL: ?para=adultos&tipo=perfumes&genero=feminino&tamanho=6M */
type Query = { para?: string; tipo?: string; genero?: string; tamanho?: string };

function parseFilter(q: Query): CatalogFilter {
  const audience: Audience = AUDIENCES.includes(q.para as Audience)
    ? (q.para as Audience)
    : "bebes";
  return {
    audience,
    category: q.tipo && findCategory(audience, q.tipo) ? q.tipo : undefined,
    gender: q.genero === "feminino" || q.genero === "masculino" ? q.genero : undefined,
    size: q.tamanho ? normalizeSize(q.tamanho) : undefined,
  };
}

function hrefFor(filter: Partial<CatalogFilter>): string {
  const params = new URLSearchParams();
  if (filter.audience && filter.audience !== "bebes") params.set("para", filter.audience);
  if (filter.category) params.set("tipo", filter.category);
  if (filter.gender) params.set("genero", filter.gender);
  if (filter.size) params.set("tamanho", filter.size);
  const qs = params.toString();
  return qs ? `/?${qs}` : "/";
}

export default async function StorefrontPage({ searchParams }: { searchParams: Promise<Query> }) {
  const query = await searchParams;
  let filter = parseFilter(query);
  const settings = await getStoreSettings();
  let { products, facets } = await getCatalog(filter);

  // Sem "?para=" e sem nada para bebês: abre direto em mamães & papais.
  if (!query.para && facets.audiences.length === 1 && facets.audiences[0] !== filter.audience) {
    filter = { ...filter, audience: facets.audiences[0]! };
    ({ products, facets } = await getCatalog(filter));
  }

  const filterGroups: FilterGroup[] = [];
  if (facets.genders.length > 0) {
    filterGroups.push({
      title: "Gênero",
      options: [
        {
          label: "Todos",
          href: hrefFor({ ...filter, gender: undefined }),
          selected: !filter.gender,
        },
        ...facets.genders.map((g) => ({
          label: genderLabel(filter.audience, g),
          href: hrefFor({ ...filter, gender: g }),
          selected: filter.gender === g,
        })),
      ],
    });
  }
  if (facets.sizes.length > 0) {
    filterGroups.push({
      title: "Tamanho",
      options: [
        { label: "Todos", href: hrefFor({ ...filter, size: undefined }), selected: !filter.size },
        ...facets.sizes.map((s) => ({
          label: s,
          href: hrefFor({ ...filter, size: s }),
          selected: filter.size === s,
        })),
      ],
    });
  }
  const activeCount = Number(Boolean(filter.gender)) + Number(Boolean(filter.size));
  const anyFilter = Boolean(filter.category || activeCount);
  const showCategoryRow = facets.categories.length > 1 || filter.category;

  return (
    <div className="px-5">
      {/* Filtro principal: para quem é. Fica no topo, separado do tutorial dos 3 passos. */}
      {facets.audiences.length > 1 && (
        <nav
          aria-label="Para quem"
          className="bg-linho mx-auto mt-3 grid max-w-sm grid-cols-2 gap-1 rounded-full p-1"
        >
          {facets.audiences.map((a) => (
            <Link
              key={a}
              href={hrefFor({ audience: a })}
              scroll={false}
              aria-current={filter.audience === a ? "page" : undefined}
              className={cx(
                "grid h-11 place-items-center rounded-full text-sm font-semibold transition-colors",
                filter.audience === a ? "bg-oliva text-creme shadow-macia" : "text-musgo",
              )}
            >
              {AUDIENCE_LABEL[a]}
            </Link>
          ))}
        </nav>
      )}

      <section className="pt-5 pb-7 text-center">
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

      {/* Tipo de produto (sempre à vista) + gênero e tamanho (na gaveta "Filtros") */}
      {(showCategoryRow || filterGroups.length > 0) && (
        <nav
          aria-label="Filtrar peças"
          className="bg-creme/85 sticky top-16 z-20 -mx-5 mb-5 flex scrollbar-none gap-2 overflow-x-auto px-5 py-2 backdrop-blur-md"
        >
          {filterGroups.length > 0 && (
            <>
              <FilterSheet
                groups={filterGroups}
                activeCount={activeCount}
                resultCount={products.length}
                clearHref={hrefFor({ audience: filter.audience, category: filter.category })}
              />
              {showCategoryRow && <span className="bg-areia my-2 w-px shrink-0" aria-hidden />}
            </>
          )}
          {showCategoryRow && (
            <>
              <Link
                href={hrefFor({ ...filter, category: undefined })}
                scroll={false}
                className={chipClasses(!filter.category)}
              >
                Tudo
              </Link>
              {facets.categories.map((c) => (
                <Link
                  key={c.slug}
                  href={hrefFor({ ...filter, category: c.slug })}
                  scroll={false}
                  className={chipClasses(filter.category === c.slug)}
                >
                  {c.label}
                </Link>
              ))}
            </>
          )}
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
            {anyFilter ? "Nada por aqui com esses filtros" : "Novidades chegando"}
          </p>
          <p className="text-musgo mt-2 text-sm">
            {anyFilter ? (
              <Link
                href={hrefFor({ audience: filter.audience })}
                className="underline underline-offset-4"
              >
                Ver todas as peças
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
