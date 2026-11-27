"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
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
 *
 * Usa o <dialog> nativo com showModal(): o navegador o desenha na "top layer", acima de
 * tudo, sem depender de z-index nem de onde o botão está (a barra de filtros é sticky,
 * rolável e tem backdrop-blur, o que prendia uma gaveta `position: fixed` dentro dela).
 * O bloqueio de rolagem é só CSS (`html:has(dialog[open])` em globals.css): fechou o
 * dialog, a página volta a rolar, sem estado que possa ficar "preso".
 */
export function FilterSheet({ groups, activeCount, resultCount, clearHref }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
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

      <dialog
        ref={dialogRef}
        aria-label="Filtros"
        // Esc e "voltar" do Android disparam close: mantém o estado em sincronia.
        onClose={() => setOpen(false)}
        // Toque fora da gaveta (no fundo escurecido) fecha.
        onClick={(e) => e.target === e.currentTarget && setOpen(false)}
        className={cx(
          "bg-creme text-tinta shadow-flutua pb-safe animate-gaveta",
          "fixed inset-x-0 top-auto bottom-0 m-0 mx-auto w-full max-w-xl",
          "max-h-[85dvh] rounded-t-[2rem] px-5 pt-3",
          "backdrop:bg-tinta/25 backdrop:backdrop-blur-[2px]",
        )}
      >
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
      </dialog>
    </>
  );
}
