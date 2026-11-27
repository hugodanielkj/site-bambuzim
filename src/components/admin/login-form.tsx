"use client";

import { useActionState } from "react";
import { loginAction } from "@/app/admin/actions";
import { Button, ErrorNote, Input } from "@/components/ui";

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, {});
  return (
    <form action={action} className="mt-10 space-y-4">
      <Input
        type="password"
        name="password"
        placeholder="Senha"
        autoComplete="current-password"
        aria-label="Senha"
        required
        autoFocus
      />
      <ErrorNote>{state.error}</ErrorNote>
      <Button type="submit" size="lg" block disabled={pending}>
        {pending ? "Entrando…" : "Entrar"}
      </Button>
    </form>
  );
}
