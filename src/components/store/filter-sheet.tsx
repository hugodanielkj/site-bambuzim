"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { CloseIcon, SlidersIcon } from "@/components/icons";
import { Button, chipClasses, cx } from "@/components/ui";

export type FilterOption = { label: string; href: string; selected: boolean };
export type FilterGroup = { title: string; options: FilterOption[] };

type Props = {
  groups: FilterGroup[];
  activeCount: number;
  resultCount: number;
  clearHref: string;
};

/**
 * Filtros secundários (gênero e tamanho) numa gaveta que sobe do rodapé.
 * Na tela fica só o essencial: público + tipo. O resto aparece quando a cliente pede,
 * o que mantém a vitrine limpa. Cada opção é um link: o filtro vale na hora, e a
 * contagem do botão "Ver N peças" já mostra o resultado.
 */
export function FilterSheet({ groups, activeCount, resultCount, clearHref }: Props) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className={cx(chipClasses(activeCount > 0), "gap-1.5 !px-3.5")}
      >
        <SlidersIcon size={18} />
        Filtros
        {activeCount > 0 && (
          <span className="bg-pessego grid size-5 place-items-center rounded-full text-[0.68rem] text-white">
            {activeCount}
          </span>
        )}
      </button>

      {/* Portal no <body>: a barra de filtros usa backdrop-blur, que "prenderia" o fixed nela. */}
      {open &&
        createPortal(
          <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Filtros">
            <button
              type="button"
              aria-label="Fechar filtros"
              onClick={() => setOpen(false)}
              className="bg-tinta/25 animate-surge absolute inset-0 backdrop-blur-[2px]"
            />
            <div className="bg-creme shadow-flutua pb-safe animate-surge absolute inset-x-0 bottom-0 mx-auto max-w-xl rounded-t-[2rem] px-5 pt-3">
              <div className="bg-areia mx-auto mb-4 h-1 w-10 rounded-full" />
              <div className="mb-2 flex items-center justify-between">
                <h2 className="text-2xl">Filtros</h2>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Fechar"
                  className="text-musgo hover:bg-linho -mr-2 grid size-10 place-items-center rounded-full"
                >
                  <CloseIcon size={20} />
                </button>
              </div>

              <div className="max-h-[55dvh] space-y-6 overflow-y-auto py-3">
                {groups.map((group) => (
                  <section key={group.title}>
                    <h3 className="rotulo mb-3 font-sans">{group.title}</h3>
                    <div className="flex flex-wrap gap-2">
                      {group.options.map((o) => (
                        <Link
                          key={o.label}
                          href={o.href}
                          scroll={false}
                          replace
                          aria-current={o.selected ? "true" : undefined}
                          className={chipClasses(o.selected)}
                        >
                          {o.label}
                        </Link>
                      ))}
                    </div>
                  </section>
                ))}
              </div>

              <div className="border-areia mt-2 grid grid-cols-[auto_1fr] gap-3 border-t pt-4">
                <Link
                  href={clearHref}
                  scroll={false}
                  replace
                  className={cx(
                    "text-oliva grid h-14 place-items-center px-3 text-sm font-semibold underline underline-offset-4",
                    activeCount === 0 && "pointer-events-none opacity-40",
                  )}
                >
                  Limpar
                </Link>
                <Button size="lg" onClick={() => setOpen(false)}>
                  {resultCount === 0
                    ? "Nenhuma peça"
                    : `Ver ${resultCount} ${resultCount === 1 ? "peça" : "peças"}`}
                </Button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
