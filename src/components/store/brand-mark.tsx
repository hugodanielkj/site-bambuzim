import Image from "next/image";
import Link from "next/link";
import panda from "../../../public/brand/panda.png";

export function BrandMark({ href = "/", subtitle }: { href?: string; subtitle?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2.5" aria-label="Bambuzim Baby — início">
      <Image src={panda} alt="" width={40} height={35} priority className="h-[35px] w-auto" />
      <span className="flex flex-col leading-none">
        <span className="text-pessego text-[1.05rem] font-medium tracking-[0.06em] lowercase">
          bambuzim baby
        </span>
        {subtitle && <span className="rotulo mt-1 !text-[0.6rem]">{subtitle}</span>}
      </span>
    </Link>
  );
}
