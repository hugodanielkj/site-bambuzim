/**
 * Dados de demonstração para desenvolvimento: algumas peças com fotos geradas.
 * Uso: npm run db:seed   (NÃO rode em produção: é só para ver o site preenchido)
 */
import sharp from "sharp";
import { saveProduct } from "@/server/services/products.service";
import { DEFAULT_SETTINGS, updateStoreSettings } from "@/server/services/settings.service";

const PIECES = [
  {
    name: "Macacão plush ursinho",
    brand: "Carter's",
    store: "Carter's Outlet",
    price: 8990,
    sizes: ["RN", "3M", "6M"],
    colors: ["#e9dccb", "#d8c3a5"],
  },
  {
    name: "Conjunto moletom com capuz",
    brand: "GAP",
    store: "GAP Outlet",
    price: 15990,
    sizes: ["6M", "12M", "18M", "24M"],
    colors: ["#3d4a6b", "#2d3754"],
  },
  {
    name: "Jaqueta + calça rosé",
    brand: "Tommy Hilfiger",
    store: "Tommy Outlet",
    price: 22990,
    sizes: ["3M", "6M", "9M"],
    colors: ["#f2c9d0", "#e8b4be"],
  },
  {
    name: "Kit 3 bodies listrados",
    brand: "Carter's",
    store: "Carter's Outlet",
    price: 11990,
    sizes: ["RN", "3M", "6M", "9M", "12M"],
    colors: ["#e5ecd1", "#c9d6a8"],
  },
  {
    name: "Vestido floral de algodão",
    brand: "GAP",
    store: "GAP Outlet",
    price: 9990,
    sizes: ["12M", "18M", "2T"],
    colors: ["#fcefe4", "#f3d3b8"],
  },
  {
    name: "Pijama estrelinhas",
    brand: "Carter's",
    store: "Carter's Outlet",
    price: 7490,
    sizes: ["2T", "3T", "4T"],
    colors: ["#dfe6ef", "#c3cfdf"],
  },
];

/** Foto fictícia: fundo em degradê com a silhueta de um bodyzinho. */
async function fakePhoto([from, to]: string[], variant: number): Promise<File> {
  const svg = `
  <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1500">
    <defs><linearGradient id="g" x1="0" y1="0" x2="${variant % 2}" y2="1">
      <stop offset="0" stop-color="#fbf8f2"/><stop offset="1" stop-color="#f1ebdf"/></linearGradient></defs>
    <rect width="1200" height="1500" fill="url(#g)"/>
    <g transform="translate(600 ${760 + variant * 10}) scale(${1.25 - variant * 0.12})">
      <path d="M-170 -330 Q-60 -260 0 -260 Q60 -260 170 -330 L330 -200 L250 -60 L190 -100 L190 260
               Q190 330 120 340 L40 340 Q0 300 -40 340 L-120 340 Q-190 330 -190 260 L-190 -100 L-250 -60 L-330 -200 Z"
            fill="${from}" stroke="${to}" stroke-width="10" stroke-linejoin="round"/>
      <path d="M-60 -262 Q0 -200 60 -262" fill="none" stroke="${to}" stroke-width="10" stroke-linecap="round"/>
    </g>
  </svg>`;
  const buffer = await sharp(Buffer.from(svg)).jpeg({ quality: 85 }).toBuffer();
  return new File([new Uint8Array(buffer)], `foto-${variant}.jpg`, { type: "image/jpeg" });
}

await updateStoreSettings({
  ...DEFAULT_SETTINGS,
  deadline: "até sexta, 6/12",
  pickupInfo: "Moema, São Paulo — a partir de 15/12.\nCombinamos o horário pelo WhatsApp.",
  whatsapp: "11987654321",
});

for (const piece of PIECES) {
  const files = await Promise.all([0, 1, 2].map((v) => fakePhoto(piece.colors, v)));
  const { id } = await saveProduct({
    input: {
      name: piece.name,
      brand: piece.brand,
      store: piece.store,
      description: "",
      priceCents: piece.price,
      sizes: piece.sizes,
      isVisible: true,
    },
    photoSlots: files.map((_, i) => ({ newIndex: i })),
    newFiles: files,
  });
  console.log(`✓ ${piece.name} (${id})`);
}

console.log("Seed concluído.");
process.exit(0);
