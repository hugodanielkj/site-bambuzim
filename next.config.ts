import type { NextConfig } from "next";

// Atrás de um túnel/proxy (ex.: Cloudflare Tunnel), o Host que chega ao Next pode ser
// "localhost:3000" enquanto o navegador envia Origin = domínio público. O Next bloqueia
// Server Actions nesse caso (proteção CSRF), a menos que a origem pública esteja liberada.
// Atenção: no modo standalone este valor é gravado NA BUILD (por isso o Dockerfile recebe
// PUBLIC_BASE_URL como build arg).
const publicHost = (() => {
  try {
    return process.env.PUBLIC_BASE_URL ? new URL(process.env.PUBLIC_BASE_URL).host : undefined;
  } catch {
    return undefined;
  }
})();

const nextConfig: NextConfig = {
  // Gera um servidor enxuto em .next/standalone para a imagem Docker de produção.
  output: "standalone",
  // sharp e postgres rodam só no servidor; não devem entrar no bundle.
  serverExternalPackages: ["sharp", "postgres"],
  experimental: {
    serverActions: {
      // Até 5 fotos por peça. Já chegam comprimidas pelo navegador (~300–600 KB cada).
      bodySizeLimit: "15mb",
      allowedOrigins: publicHost ? [publicHost] : undefined,
    },
  },
  poweredByHeader: false,
};

export default nextConfig;
