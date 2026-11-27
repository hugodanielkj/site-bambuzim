import { sortSizes } from "./sizes";

/**
 * Lista de compras da V: tudo o que já foi pago e ainda não foi comprado,
 * agrupado por loja → peça → tamanho, somando quantidades.
 */

export type ShoppingInputItem = {
  itemId: string;
  orderCode: string;
  productId: string | null;
  productName: string;
  photoKey: string | null;
  store: string;
  size: string;
  quantity: number;
};

export type ShoppingSizeLine = {
  size: string;
  quantity: number;
  itemIds: string[];
  orderCodes: string[];
};

export type ShoppingProduct = {
  key: string;
  productName: string;
  photoKey: string | null;
  sizes: ShoppingSizeLine[];
  totalQuantity: number;
};

export type ShoppingStore = {
  store: string;
  products: ShoppingProduct[];
  totalQuantity: number;
};

const NO_STORE = "Sem loja definida";

export function buildShoppingList(items: readonly ShoppingInputItem[]): ShoppingStore[] {
  const stores = new Map<string, Map<string, ShoppingProduct>>();

  for (const item of items) {
    const storeName = item.store.trim() || NO_STORE;
    const products = stores.get(storeName) ?? new Map<string, ShoppingProduct>();
    stores.set(storeName, products);

    const productKey = item.productId ?? `nome:${item.productName}`;
    const product = products.get(productKey) ?? {
      key: productKey,
      productName: item.productName,
      photoKey: item.photoKey,
      sizes: [],
      totalQuantity: 0,
    };
    products.set(productKey, product);

    let line = product.sizes.find((s) => s.size === item.size);
    if (!line) {
      line = { size: item.size, quantity: 0, itemIds: [], orderCodes: [] };
      product.sizes.push(line);
    }
    line.quantity += item.quantity;
    line.itemIds.push(item.itemId);
    if (!line.orderCodes.includes(item.orderCode)) line.orderCodes.push(item.orderCode);
    product.totalQuantity += item.quantity;
  }

  return [...stores.entries()]
    .map(([store, products]) => {
      const list = [...products.values()].map((p) => {
        const order = sortSizes(p.sizes.map((s) => s.size));
        return {
          ...p,
          sizes: [...p.sizes].sort((a, b) => order.indexOf(a.size) - order.indexOf(b.size)),
        };
      });
      list.sort((a, b) => a.productName.localeCompare(b.productName, "pt-BR"));
      return {
        store,
        products: list,
        totalQuantity: list.reduce((s, p) => s + p.totalQuantity, 0),
      };
    })
    .sort((a, b) =>
      a.store === NO_STORE
        ? 1
        : b.store === NO_STORE
          ? -1
          : a.store.localeCompare(b.store, "pt-BR"),
    );
}
