import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const config = [
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // As fotos são servidas já otimizadas pelo nosso pipeline (sharp → webp),
      // então <img> simples é intencional nas listas de produtos.
      "@next/next/no-img-element": "off",
    },
  },
  { ignores: [".next/**", "node_modules/**", "drizzle/**", "storage/**", "next-env.d.ts"] },
];

export default config;
