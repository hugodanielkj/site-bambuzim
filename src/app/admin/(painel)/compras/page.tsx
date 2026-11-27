import type { Metadata } from "next";
import Link from "next/link";
import { ActionButton } from "@/components/admin/action-button";
import { Badge } from "@/components/ui";
import { ITEM_STATUS_LABEL } from "@/domain/order-status";
import { getShoppingList } from "@/server/services/orders.service";
import { photoUrl } from "@/server/storage/images";
import { setItemsStatusAction } from "../../actions";

export const metadata: Metadata = { title: "Compras" };

/**
 * A tela que a V usa DENTRO da loja: só o que já foi pago, agrupado por loja,
 * com o tamanho e a quantidade grandes e um toque para marcar.
 */
export default async function ShoppingListPage() {
  const { toBuy, recentlyResolved } = await getShoppingList();
  const total = toBuy.reduce((s, store) => s + store.totalQuantity, 0);

  return (
    <div>
      <h1 className="text-[2rem]">Compras</h1>
      <p className="text-musgo mt-1 text-sm">
        {total > 0
          ? `${total} ${total === 1 ? "peça paga" : "peças pagas"} para comprar`
          : "Nada para comprar agora. Só aparecem peças com Pix confirmado."}
      </p>

      <div className="mt-6 space-y-8">
        {toBuy.map((store) => (
          <section key={store.store}>
            <div className="bg-creme/90 sticky top-0 z-10 -mx-5 flex items-baseline justify-between px-5 py-2 backdrop-blur">
              <h2 className="text-xl">📍 {store.store}</h2>
              <span className="text-musgo text-sm">{store.totalQuantity} peças</span>
            </div>
            <ul className="mt-2 space-y-3">
              {store.products.map((product) => (
                <li key={product.key} className="ring-areia/70 rounded-3xl bg-white/70 p-3 ring-1">
                  <div className="flex gap-3">
                    <div className="bg-linho h-24 w-20 shrink-0 overflow-hidden rounded-2xl">
                      {product.photoKey && (
                        <img
                          src={photoUrl(product.photoKey)}
                          alt=""
                          className="size-full object-cover"
                        />
                      )}
                    </div>
                    <p className="flex-1 pt-1 leading-snug font-semibold">{product.productName}</p>
                  </div>
                  <ul className="mt-3 space-y-2">
                    {product.sizes.map((line) => (
                      <li
                        key={line.size}
                        className="bg-linho/70 flex items-center gap-2 rounded-2xl p-2 pl-4"
                      >
                        <span className="flex-1">
                          <span className="font-display text-oliva text-2xl">{line.size}</span>
                          <span className="text-pessego ml-2 text-lg font-bold">
                            ×{line.quantity}
                          </span>
                          <span className="text-musgo block text-[0.7rem]">
                            {line.orderCodes.join(" · ")}
                          </span>
                        </span>
                        <ActionButton
                          action={setItemsStatusAction.bind(null, line.itemIds, "indisponivel")}
                          variant="ghost"
                          confirm={`Não encontrou ${product.productName} ${line.size}? As clientes serão marcadas para reembolso.`}
                        >
                          Não achei
                        </ActionButton>
                        <ActionButton
                          action={setItemsStatusAction.bind(null, line.itemIds, "comprado")}
                          pendingLabel="…"
                        >
                          Comprei
                        </ActionButton>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      {recentlyResolved.length > 0 && (
        <section className="mt-12">
          <h2 className="rotulo mb-3 font-sans">Marcadas recentemente</h2>
          <ul className="divide-areia/70 divide-y">
            {recentlyResolved.map((item) => (
              <li key={item.id} className="flex items-center gap-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">
                    {item.size} ×{item.quantity} · {item.productName}
                  </p>
                  <Link
                    href={`/admin/pedidos/${item.orderId}`}
                    className="text-musgo text-xs underline underline-offset-2"
                  >
                    {item.orderCode}
                  </Link>
                </div>
                <Badge tone={item.status === "comprado" ? "salvia" : "pessego"}>
                  {ITEM_STATUS_LABEL[item.status]}
                </Badge>
                <ActionButton
                  action={setItemsStatusAction.bind(null, [item.id], "pendente")}
                  variant="ghost"
                  size="md"
                >
                  Desfazer
                </ActionButton>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
