import { WhatsAppIcon } from "@/components/icons";
import { BagLink } from "@/components/store/bag-link";
import { BrandMark } from "@/components/store/brand-mark";
import { whatsappLink } from "@/domain/whatsapp";
import { getStoreSettings } from "@/server/services/settings.service";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const settings = await getStoreSettings();

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col">
      <header className="bg-creme/85 sticky top-0 z-30 backdrop-blur-md">
        <div className="flex h-16 items-center justify-between px-5">
          <BrandMark />
          <BagLink />
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="px-5 pt-14 pb-10 text-center">
        <p className="font-display text-oliva text-lg italic">amor, calor, cheirinho e carinho</p>
        {settings.whatsapp && (
          <a
            href={whatsappLink(settings.whatsapp, "Oi! Vim pela vitrine da Bambuzim 💛")}
            className="text-musgo hover:text-oliva mt-4 inline-flex items-center gap-2 text-sm"
          >
            <WhatsAppIcon size={18} /> Fale com a gente
          </a>
        )}
      </footer>
    </div>
  );
}
