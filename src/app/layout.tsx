import type { Metadata, Viewport } from "next";
import { Fraunces, Quicksand } from "next/font/google";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  axes: ["SOFT", "opsz"],
  variable: "--font-fraunces",
  display: "swap",
});

const quicksand = Quicksand({
  subsets: ["latin"],
  variable: "--font-quicksand",
  display: "swap",
});

// Todas as páginas leem o banco a cada visita (vitrine sempre atualizada).
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "Bambuzim Baby", template: "%s · Bambuzim Baby" },
  description: "Amor, calor, cheirinho e carinho. Moda bebê dos outlets, sob encomenda para você.",
  appleWebApp: { title: "Bambuzim", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#fbf8f2",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${fraunces.variable} ${quicksand.variable}`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
