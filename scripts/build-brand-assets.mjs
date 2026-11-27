// Gera os assets de marca a partir do logo original (public/brand/logo-completo.webp).
// Uso: node scripts/build-brand-assets.mjs
import sharp from "sharp";

const SRC = "public/brand/logo-completo.webp";
const BG = 245; // cinza claro do fundo do logo original

const { data, info } = await sharp(SRC)
  .extract({ left: 200, top: 390, width: 670, height: 590 })
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });

for (let i = 0; i < data.length; i += 4) {
  const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
  const chroma = Math.max(r, g, b) - Math.min(r, g, b);
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  if (chroma < 24) {
    // Pixel neutro: vira traço escuro com transparência proporcional.
    const alpha = Math.max(0, Math.min(1, (BG - lum) / (BG - 20)));
    data[i] = 43;
    data[i + 1] = 45;
    data[i + 2] = 38;
    data[i + 3] = Math.round(alpha * 255);
  }
}

const panda = sharp(data, { raw: info }).png();
await panda.clone().resize({ width: 400 }).toFile("public/brand/panda.png");

// Ícones (favicon / atalho na tela inicial) com o panda sobre círculo sálvia.
const pandaSmall = await sharp(data, { raw: info }).resize({ width: 380 }).png().toBuffer();
const circle = Buffer.from(
  `<svg width="512" height="512"><rect width="512" height="512" rx="256" fill="#E4EBCF"/></svg>`,
);
const square = Buffer.from(
  `<svg width="512" height="512"><rect width="512" height="512" fill="#FAF6EE"/></svg>`,
);
await sharp(circle)
  .composite([{ input: pandaSmall, gravity: "center" }])
  .png()
  .toFile("src/app/icon.png");
const apple = await sharp(square)
  .composite([{ input: pandaSmall, gravity: "center" }])
  .png()
  .toBuffer();
await sharp(apple).resize(180).png().toFile("src/app/apple-icon.png");
console.log("assets gerados");
