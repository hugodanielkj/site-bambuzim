/**
 * Erro de regra de negócio com mensagem pronta para mostrar à usuária.
 * Erros inesperados (bugs, banco fora do ar) NÃO usam esta classe: são logados
 * e a usuária vê uma mensagem genérica.
 */
export class UserFacingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UserFacingError";
  }
}

export type ActionResult<T = void> = { ok: true; data: T } | { ok: false; error: string };

export function toActionError(error: unknown): { ok: false; error: string } {
  if (error instanceof UserFacingError) return { ok: false, error: error.message };
  if (error instanceof Error && error.name === "InvalidImageError") {
    return { ok: false, error: error.message };
  }
  console.error(error);
  return { ok: false, error: "Algo deu errado. Tente de novo em instantes." };
}
