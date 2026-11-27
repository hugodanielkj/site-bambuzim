"use client";

import { useState, useTransition } from "react";
import { Button, cx } from "@/components/ui";
import type { ActionResult } from "@/server/errors";

type Props = Omit<React.ComponentProps<typeof Button>, "onClick" | "className"> & {
  /** Server Action já "amarrada" aos argumentos (ex.: confirmPaymentAction.bind(null, id)). */
  action: () => Promise<ActionResult<unknown>>;
  /** Pergunta antes de executar ações difíceis de desfazer. */
  confirm?: string;
  pendingLabel?: string;
  /** Classes do contêiner (layout: flex-1, ml-auto...). */
  className?: string;
  /** Classes do botão em si (tamanho, padding...). */
  buttonClassName?: string;
};

/** Botão que executa uma Server Action, mostra "carregando" e exibe o erro, se houver. */
export function ActionButton({
  action,
  confirm,
  pendingLabel,
  children,
  className,
  buttonClassName,
  block,
  ...props
}: Props) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();

  return (
    <span className={cx("inline-flex flex-col", block && "w-full", className)}>
      <Button
        {...props}
        block={block}
        className={buttonClassName}
        type="button"
        disabled={pending || props.disabled}
        onClick={() => {
          if (confirm && !window.confirm(confirm)) return;
          setError(undefined);
          startTransition(async () => {
            const result = await action();
            if (!result.ok) setError(result.error);
          });
        }}
      >
        {pending && pendingLabel ? pendingLabel : children}
      </Button>
      {error && <span className="text-pessego-700 mt-1.5 text-xs">{error}</span>}
    </span>
  );
}
