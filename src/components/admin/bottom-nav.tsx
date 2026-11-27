"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { HangerIcon, HomeIcon, ListCheckIcon, PlusIcon, ReceiptIcon } from "@/components/icons";
import { cx } from "@/components/ui";

const ITEMS = [
  { href: "/admin", label: "Início", icon: HomeIcon, exact: true },
  { href: "/admin/pedidos", label: "Pedidos", icon: ReceiptIcon },
  { href: "/admin/pecas/nova", label: "Nova peça", icon: PlusIcon, primary: true },
  { href: "/admin/compras", label: "Compras", icon: ListCheckIcon },
  { href: "/admin/pecas", label: "Peças", icon: HangerIcon },
];

/** Navegação no polegar: as 4 tarefas da V + o botão de cadastrar no centro. */
export function BottomNav({ badges }: { badges: Partial<Record<string, number>> }) {
  const pathname = usePathname();
  return (
    <nav className="bg-creme/92 pb-safe shadow-flutua fixed inset-x-0 bottom-0 z-40 mx-auto max-w-xl backdrop-blur-md">
      <ul className="grid grid-cols-5 items-end px-2 pt-2">
        {ITEMS.map(({ href, label, icon: Icon, exact, primary }) => {
          const active =
            href === "/admin/pecas"
              ? pathname.startsWith(href) && pathname !== "/admin/pecas/nova"
              : exact
                ? pathname === href
                : pathname.startsWith(href);
          const badge = badges[href];
          return (
            <li key={href} className="flex justify-center">
              <Link
                href={href}
                className={cx(
                  "relative flex flex-col items-center gap-1 text-[0.68rem] font-semibold",
                  active ? "text-oliva" : "text-musgo",
                )}
                aria-current={active ? "page" : undefined}
              >
                {primary ? (
                  <span className="bg-oliva text-creme shadow-macia ring-creme -mt-5 grid size-14 place-items-center rounded-full ring-4">
                    <Icon size={26} />
                  </span>
                ) : (
                  <span
                    className={cx(
                      "grid h-8 w-14 place-items-center rounded-full",
                      active && "bg-salvia-100",
                    )}
                  >
                    <Icon size={22} />
                  </span>
                )}
                {label}
                {!!badge && (
                  <span className="bg-pessego absolute -top-1 right-1 grid h-5 min-w-5 place-items-center rounded-full px-1 text-[0.65rem] text-white">
                    {badge}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
