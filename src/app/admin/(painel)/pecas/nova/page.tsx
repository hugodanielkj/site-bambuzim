import type { Metadata } from "next";
import { ProductForm } from "@/components/admin/product-form";
import { env } from "@/server/env";
import { listKnownStoresAndBrands } from "@/server/services/products.service";

export const metadata: Metadata = { title: "Nova peça" };

export default async function NewProductPage() {
  const suggestions = await listKnownStoresAndBrands();
  return (
    <div>
      <h1 className="mb-6 text-[2rem]">Nova peça</h1>
      <ProductForm suggestions={suggestions} baseUrl={env().PUBLIC_BASE_URL} />
    </div>
  );
}
