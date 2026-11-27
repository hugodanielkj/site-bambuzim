import type { Metadata } from "next";
import { BottomNav } from "@/components/admin/bottom-nav";
import { requireAdmin } from "@/server/auth/session";
import { getDashboard } from "@/server/services/orders.service";

export const metadata: Metadata = {
  title: { default: "Painel", template: "%s · Painel Bambuzim" },
  robots: { index: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const dashboard = await getDashboard();

  return (
    <div className="mx-auto min-h-dvh max-w-xl px-5 pt-6 pb-32">
      {children}
      <BottomNav
        badges={{
          "/admin/pedidos": dashboard.paymentToConfirm,
          "/admin/compras": dashboard.unitsToBuy,
        }}
      />
    </div>
  );
}
