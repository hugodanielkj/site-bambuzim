"use client";

import { useState } from "react";
import { CheckIcon, ShareIcon } from "@/components/icons";
import { Button } from "@/components/ui";

/**
 * Abre a folha de compartilhamento do celular (WhatsApp aparece direto).
 * Em computador, copia o link.
 */
export function ShareButton({
  url,
  text,
  label = "Compartilhar",
  variant = "secondary",
  block,
}: {
  url: string;
  text: string;
  label?: string;
  variant?: "primary" | "secondary";
  block?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ text: `${text}\n${url}` });
        return;
      } catch {
        // a V cancelou o compartilhamento: tudo bem
        return;
      }
    }
    await navigator.clipboard.writeText(`${text}\n${url}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  return (
    <Button type="button" variant={variant} block={block} onClick={share}>
      {copied ? <CheckIcon size={18} /> : <ShareIcon size={18} />}
      {copied ? "Link copiado" : label}
    </Button>
  );
}
