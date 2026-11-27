import { storage } from "@/server/storage/storage";

/**
 * Serve as fotos salvas no storage local. As chaves têm UUID, então o conteúdo
 * de uma URL nunca muda: podemos deixar o navegador guardar em cache "para sempre".
 */
export async function GET(_request: Request, ctx: RouteContext<"/media/[...key]">) {
  const { key } = await ctx.params;
  const path = key.join("/");
  if (!path.endsWith(".webp")) return new Response("Not found", { status: 404 });

  const data = await storage().get(path);
  if (!data) return new Response("Not found", { status: 404 });

  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
