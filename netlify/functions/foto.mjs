// Sirve las fotos subidas desde el Modo desarrollador: GET /api/foto/:id
import { getStore } from "@netlify/blobs";

export default async (req, context) => {
  const id = context.params.id;
  if (!/^[a-z0-9]{6,40}$/.test(id || "")) return new Response("No encontrada", { status: 404 });
  const entry = await getStore("fotos").getWithMetadata(id, { type: "arrayBuffer" });
  if (entry === null) return new Response("No encontrada", { status: 404 });
  return new Response(entry.data, {
    headers: {
      "content-type": (entry.metadata && entry.metadata.tipo) || "image/webp",
      "cache-control": "public, max-age=31536000, immutable",
    },
  });
};

export const config = { path: "/api/foto/:id" };
