/**
 * Dados de demonstração para desenvolvimento: peças com fotos geradas.
 * Uso: npm run db:seed   (NÃO rode em produção: é só para ver o site preenchido)
 *
 * Idempotente: peças que já existem (mesmo nome) são puladas, então dá para rodar
 * de novo depois de acrescentar exemplos aqui.
 */
import sharp from "sharp";
import type { Audience, Gender } from "@/domain/catalog";
import { ONE_SIZE } from "@/domain/catalog";
import { listAllProducts, saveProduct } from "@/server/services/products.service";
import { DEFAULT_SETTINGS, updateStoreSettings } from "@/server/services/settings.service";

type Shape = "body" | "mochila" | "garrafa" | "relogio" | "perfume" | "oculos";

type Piece = {
  name: string;
  brand: string;
  store: string;
  price: number;
  sizes: string[];
  audience: Audience;
  category: string;
  gender: Gender;
  shape: Shape;
  colors: [string, string];
};

const PIECES: Piece[] = [
  // Bebês
  {
    name: "Macacão plush ursinho",
    brand: "Carter's",
    store: "Carter's Outlet",
    price: 8990,
    sizes: ["RN", "3M", "6M"],
    audience: "bebes",
    category: "roupas",
    gender: "unissex",
    shape: "body",
    colors: ["#e9dccb", "#d8c3a5"],
  },
  {
    name: "Conjunto moletom com capuz",
    brand: "GAP",
    store: "GAP Outlet",
    price: 15990,
    sizes: ["6M", "12M", "18M", "24M"],
    audience: "bebes",
    category: "roupas",
    gender: "masculino",
    shape: "body",
    colors: ["#3d4a6b", "#2d3754"],
  },
  {
    name: "Jaqueta + calça rosé",
    brand: "Tommy Hilfiger",
    store: "Tommy Outlet",
    price: 22990,
    sizes: ["3M", "6M", "9M"],
    audience: "bebes",
    category: "roupas",
    gender: "feminino",
    shape: "body",
    colors: ["#f2c9d0", "#e8b4be"],
  },
  {
    name: "Kit 3 bodies listrados",
    brand: "Carter's",
    store: "Carter's Outlet",
    price: 11990,
    sizes: ["RN", "3M", "6M", "9M", "12M"],
    audience: "bebes",
    category: "roupas",
    gender: "unissex",
    shape: "body",
    colors: ["#e5ecd1", "#c9d6a8"],
  },
  {
    name: "Vestido floral de algodão",
    brand: "GAP",
    store: "GAP Outlet",
    price: 9990,
    sizes: ["12M", "18M", "2T"],
    audience: "bebes",
    category: "roupas",
    gender: "feminino",
    shape: "body",
    colors: ["#fcefe4", "#f3d3b8"],
  },
  {
    name: "Pijama estrelinhas",
    brand: "Carter's",
    store: "Carter's Outlet",
    price: 7490,
    sizes: ["2T", "3T", "4T"],
    audience: "bebes",
    category: "roupas",
    gender: "unissex",
    shape: "body",
    colors: ["#dfe6ef", "#c3cfdf"],
  },
  {
    name: "Mochilinha dinossauro",
    brand: "Carter's",
    store: "Carter's Outlet",
    price: 13990,
    sizes: [ONE_SIZE],
    audience: "bebes",
    category: "mochilas",
    gender: "masculino",
    shape: "mochila",
    colors: ["#c9d6a8", "#a6b878"],
  },
  {
    name: "Garrafinha térmica coelho",
    brand: "Skip Hop",
    store: "Target",
    price: 8990,
    sizes: [ONE_SIZE],
    audience: "bebes",
    category: "garrafinhas",
    gender: "feminino",
    shape: "garrafa",
    colors: ["#f2c9d0", "#e8b4be"],
  },
  // Mamães & papais
  {
    name: "Relógio dourado clássico",
    brand: "Tommy Hilfiger",
    store: "Tommy Outlet",
    price: 74990,
    sizes: [ONE_SIZE],
    audience: "adultos",
    category: "relogios",
    gender: "feminino",
    shape: "relogio",
    colors: ["#e9d6a8", "#c9a96a"],
  },
  {
    name: "Relógio couro marrom",
    brand: "Tommy Hilfiger",
    store: "Tommy Outlet",
    price: 69990,
    sizes: [ONE_SIZE],
    audience: "adultos",
    category: "relogios",
    gender: "masculino",
    shape: "relogio",
    colors: ["#b08968", "#7f5539"],
  },
  {
    name: "Body splash Bare Vanilla",
    brand: "Victoria's Secret",
    store: "Victoria's Secret",
    price: 15990,
    sizes: [ONE_SIZE],
    audience: "adultos",
    category: "perfumes",
    gender: "feminino",
    shape: "perfume",
    colors: ["#f3d3b8", "#e3a77a"],
  },
  {
    name: "Óculos de sol aviador",
    brand: "Ray-Ban",
    store: "Sunglass Hut",
    price: 59990,
    sizes: [ONE_SIZE],
    audience: "adultos",
    category: "oculos",
    gender: "unissex",
    shape: "oculos",
    colors: ["#3d4a21", "#2c2f24"],
  },
  {
    name: "Pijama de cetim",
    brand: "Victoria's Secret",
    store: "Victoria's Secret",
    price: 32990,
    sizes: ["XS", "S", "M", "L"],
    audience: "adultos",
    category: "lingerie",
    gender: "feminino",
    shape: "body",
    colors: ["#f2c9d0", "#d99aa8"],
  },
];

const SHAPES: Record<Shape, (from: string, to: string) => string> = {
  body: (f, t) => `
    <path d="M-170 -330 Q-60 -260 0 -260 Q60 -260 170 -330 L330 -200 L250 -60 L190 -100 L190 260
             Q190 330 120 340 L40 340 Q0 300 -40 340 L-120 340 Q-190 330 -190 260 L-190 -100 L-250 -60 L-330 -200 Z"
          fill="${f}" stroke="${t}" stroke-width="10" stroke-linejoin="round"/>
    <path d="M-60 -262 Q0 -200 60 -262" fill="none" stroke="${t}" stroke-width="10" stroke-linecap="round"/>`,
  mochila: (f, t) => `
    <path d="M-90 -260 Q0 -360 90 -260" fill="none" stroke="${t}" stroke-width="22" stroke-linecap="round"/>
    <rect x="-230" y="-260" width="460" height="560" rx="150" fill="${f}" stroke="${t}" stroke-width="10"/>
    <rect x="-150" y="40" width="300" height="190" rx="70" fill="none" stroke="${t}" stroke-width="10"/>`,
  garrafa: (f, t) => `
    <rect x="-70" y="-360" width="140" height="90" rx="30" fill="${t}"/>
    <rect x="-150" y="-280" width="300" height="620" rx="110" fill="${f}" stroke="${t}" stroke-width="10"/>
    <circle cx="-50" cy="-80" r="18" fill="${t}"/><circle cx="50" cy="-80" r="18" fill="${t}"/>`,
  relogio: (f, t) => `
    <rect x="-80" y="-380" width="160" height="760" rx="60" fill="${t}"/>
    <circle r="190" fill="#fbf8f2" stroke="${f}" stroke-width="40"/>
    <path d="M0 0 L0 -110 M0 0 L80 40" stroke="${t}" stroke-width="12" stroke-linecap="round"/>`,
  perfume: (f, t) => `
    <rect x="-50" y="-330" width="100" height="90" rx="20" fill="${t}"/>
    <rect x="-210" y="-240" width="420" height="560" rx="90" fill="${f}" stroke="${t}" stroke-width="10"/>
    <rect x="-130" y="-20" width="260" height="120" rx="20" fill="#fbf8f2" opacity="0.7"/>`,
  oculos: (f, t) => `
    <path d="M-330 -60 Q-180 -120 -40 -60 M40 -60 Q180 -120 330 -60" fill="none" stroke="${t}" stroke-width="16"/>
    <ellipse cx="-180" cy="40" rx="150" ry="120" fill="${f}" stroke="${t}" stroke-width="14"/>
    <ellipse cx="180" cy="40" rx="150" ry="120" fill="${f}" stroke="${t}" stroke-width="14"/>
    <path d="M-30 0 Q0 -30 30 0" fill="none" stroke="${t}" stroke-width="14"/>`,
};

/** Foto fictícia: fundo em degradê creme com a silhueta do produto. */
async function fakePhoto(piece: Piece, variant: number): Promise<File> {
  const [from, to] = piece.colors;
  const svg = `
  <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1500">
    <defs><linearGradient id="g" x1="0" y1="0" x2="${variant % 2}" y2="1">
      <stop offset="0" stop-color="#fbf8f2"/><stop offset="1" stop-color="#f1ebdf"/></linearGradient></defs>
    <rect width="1200" height="1500" fill="url(#g)"/>
    <g transform="translate(600 ${760 + variant * 10}) scale(${1.25 - variant * 0.12})">
      ${SHAPES[piece.shape](from, to)}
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

const existing = new Set((await listAllProducts()).map((p) => p.name));

for (const piece of PIECES) {
  if (existing.has(piece.name)) {
    console.log(`· ${piece.name} (já existe)`);
    continue;
  }
  const files = await Promise.all([0, 1, 2].map((v) => fakePhoto(piece, v)));
  const { id } = await saveProduct({
    input: {
      name: piece.name,
      brand: piece.brand,
      store: piece.store,
      description: "",
      priceCents: piece.price,
      sizes: piece.sizes,
      audience: piece.audience,
      category: piece.category,
      gender: piece.gender,
      isVisible: true,
    },
    photoSlots: files.map((_, i) => ({ newIndex: i })),
    newFiles: files,
  });
  console.log(`✓ ${piece.name} (${id})`);
}

console.log("Seed concluído.");
process.exit(0);
