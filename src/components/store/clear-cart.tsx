"use client";

import { useEffect } from "react";
import { cart } from "@/lib/cart";

/** Esvazia a sacola quando a cliente chega na página do pedido recém-criado. */
export function ClearCart() {
  useEffect(() => {
    cart.clear();
    // Remove o ?novo=1 da URL para o link guardado ficar limpo.
    window.history.replaceState(null, "", window.location.pathname);
  }, []);
  return null;
}
