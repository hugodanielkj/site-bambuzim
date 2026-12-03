import type { Metadata } from "next";
import Link from "next/link";
import { ActionButton } from "@/components/admin/action-button";
import { EyeIcon, EyeOffIcon, PlusIcon } from "@/components/icons";
import { LinkButton, cx } from "@/components/ui";
import { categoryLabel } from "@/domain/catalog";
import { stockSummary } from "@/domain/stock";
import { formatBRL } from "@/domain/money";
import { listAllProducts } from "@/server/services/products.service";
import { photoUrl } from "@/server/storage/images";
import { setVisibilityAction } from "../../actions";

export const metadata: Metadata = { title: "Peças" };

export default async function AdminProductsPage() {
  const products = await listAllProducts();
  const visible = products.filter((p) => p.isVisible).length;

  return (
    <div>
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-[2rem]">Peças</h1>
          <p className="text-musgo text-sm">
            {visible} na vitrine
            {products.length > visible ? ` · ${products.length - visible} ocultas` : ""}
          </p>
        </div>
        <LinkButton href="/admin/pecas/nova">
          <PlusIcon size={18} /> Nova
        </LinkButton>
      </div>

      {products.length === 0 ? (
        <p className="text-musgo py-16 text-center">
          Nenhuma peça ainda. Toque em <b>+</b> e fotografe a primeira! 📸
        </p>
      ) : (
        <ul className="mt-6 grid grid-cols-2 gap-x-3 gap-y-5">
          {products.map((p) => (
            <li key={p.id} className={cx("animate-surge", !p.isVisible && "opacity-55")}>
              <Link href={`/admin/pecas/${p.id}`} className="block">
                <div className="bg-linho aspect-[4/5] overflow-hidden rounded-3xl">
                  {p.photos[0] && (
                    <img
                      src={photoUrl(p.photos[0].storageKey)}
                      alt=""
                      loading="lazy"
                      className="size-full object-cover"
                    />
                  )}
                </div>
                <p className="mt-2 truncate text-sm font-semibold">{p.name}</p>
                <p className="text-musgo text-xs">
                  {formatBRL(p.priceCents)} · {categoryLabel(p.audience, p.category)}
                </p>
                <p
                  className={cx(
                    "text-xs",
                    stockSummary(p.sizes, p.available) === "Esgotada"
                      ? "text-pessego-700 font-semibold"
                      : "text-musgo",
                  )}
                >
                  {stockSummary(p.sizes, p.available)}
                </p>
              </Link>
              <ActionButton
                action={setVisibilityAction.bind(null, p.id, !p.isVisible)}
                variant="ghost"
                className="-ml-3"
                buttonClassName="!h-9 !px-3 text-xs"
              >
                {p.isVisible ? <EyeIcon size={16} /> : <EyeOffIcon size={16} />}
                {p.isVisible ? "Na vitrine" : "Oculta"}
              </ActionButton>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
