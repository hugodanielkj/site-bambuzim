"use client";

import { useSyncExternalStore } from "react";

/**
 * Sacola da cliente, guardada no localStorage (sem login).
 * Os preços aqui servem só para exibição: o servidor recalcula tudo no checkout.
 */
export type CartItem = {
  productId: string;
  size: string;
  quantity: number;
  name: string;
  priceCents: number;
  photoUrl: string | null;
};

const KEY = "bz:sacola:v1";
const MAX_QUANTITY = 10;
const EMPTY: CartItem[] = [];

let cache: CartItem[] | null = null;
const listeners = new Set<() => void>();

function read(): CartItem[] {
  if (cache) return cache;
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    cache = Array.isArray(parsed) ? (parsed as CartItem[]) : [];
  } catch {
    cache = [];
  }
  return cache;
}

function write(items: CartItem[]) {
  cache = items;
  localStorage.setItem(KEY, JSON.stringify(items));
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage); // sincroniza entre abas
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

const sameLine = (
  a: Pick<CartItem, "productId" | "size">,
  b: Pick<CartItem, "productId" | "size">,
) => a.productId === b.productId && a.size === b.size;

export const cart = {
  add(item: Omit<CartItem, "quantity">) {
    const items = read();
    const existing = items.find((i) => sameLine(i, item));
    write(
      existing
        ? items.map((i) =>
            sameLine(i, item) ? { ...i, quantity: Math.min(MAX_QUANTITY, i.quantity + 1) } : i,
          )
        : [...items, { ...item, quantity: 1 }],
    );
  },
  setQuantity(line: Pick<CartItem, "productId" | "size">, quantity: number) {
    const q = Math.max(0, Math.min(MAX_QUANTITY, quantity));
    write(
      q === 0
        ? read().filter((i) => !sameLine(i, line))
        : read().map((i) => (sameLine(i, line) ? { ...i, quantity: q } : i)),
    );
  },
  remove(line: Pick<CartItem, "productId" | "size">) {
    write(read().filter((i) => !sameLine(i, line)));
  },
  clear() {
    write([]);
  },
};

export function useCart(): CartItem[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function useCartCount(): number {
  return useCart().reduce((sum, i) => sum + i.quantity, 0);
}

/** Lembra nome e WhatsApp da cliente para a próxima compra. */
const CUSTOMER_KEY = "bz:cliente:v1";
export type SavedCustomer = { name: string; phone: string };

export function loadCustomer(): SavedCustomer {
  try {
    const value = JSON.parse(localStorage.getItem(CUSTOMER_KEY) ?? "{}");
    return { name: String(value.name ?? ""), phone: String(value.phone ?? "") };
  } catch {
    return { name: "", phone: "" };
  }
}

export function saveCustomer(customer: SavedCustomer) {
  localStorage.setItem(CUSTOMER_KEY, JSON.stringify(customer));
}
