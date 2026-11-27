import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/login-form";
import { isAdmin } from "@/server/auth/session";
import panda from "../../../../public/brand/panda.png";

export const metadata: Metadata = { title: "Entrar", robots: { index: false } };

export default async function LoginPage() {
  if (await isAdmin()) redirect("/admin");
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-6 pb-20">
      <Image src={panda} alt="" className="mx-auto w-28" priority />
      <h1 className="mt-6 text-center text-3xl">Painel</h1>
      <p className="text-musgo mt-1 text-center text-sm tracking-[0.06em] lowercase">
        bambuzim baby
      </p>
      <LoginForm />
    </main>
  );
}
