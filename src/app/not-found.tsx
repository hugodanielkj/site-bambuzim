import Image from "next/image";
import { LinkButton } from "@/components/ui";
import panda from "../../public/brand/panda.png";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col items-center justify-center px-6 text-center">
      <Image src={panda} alt="" className="w-28 opacity-80" />
      <h1 className="mt-6 text-2xl">Ops, não achamos esta página</h1>
      <p className="text-musgo mt-2">Talvez a peça tenha saído da vitrine.</p>
      <LinkButton href="/" className="mt-8">
        Ver vitrine
      </LinkButton>
    </main>
  );
}
