// Nube del catálogo Astrovè: guarda los cambios del Modo desarrollador en Netlify Blobs.
// GET  /api/catalogo.js  -> script que la página carga (window.__NUBE = datos guardados o null)
// POST /api/catalogo     -> { clave, accion: "login" | "guardar" | "foto" | "clave" | "borrar", ... }
import { getStore } from "@netlify/blobs";
import { createHash, randomBytes } from "node:crypto";

// Contraseña inicial "astrove2026" (solo su huella SHA-256). Se cambia desde el panel.
const CLAVE_INICIAL = "8612a101bac38f4598ac055bde63aec220240762ae349113b091b9b12509b659";
const sha = (t) => createHash("sha256").update(String(t)).digest("hex");
const json = (o, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

export default async (req) => {
  const datos = getStore({ name: "catalogo", consistency: "strong" });
  const url = new URL(req.url);

  if (req.method === "GET") {
    const d = await datos.get("datos", { type: "json" });
    if (url.pathname.endsWith(".js")) {
      const js = "window.__NUBE=" + JSON.stringify(d || null).replace(/</g, "\\u003c") + ";";
      return new Response(js, { headers: { "content-type": "application/javascript; charset=utf-8", "cache-control": "no-store" } });
    }
    return json({ datos: d || null });
  }
  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);

  let body;
  try { body = await req.json(); } catch { return json({ error: "Solicitud inválida" }, 400); }

  const guardada = (await datos.get("clave")) || CLAVE_INICIAL;
  if (sha(body.clave || "") !== guardada) {
    await new Promise((r) => setTimeout(r, 900)); // frena intentos repetidos
    return json({ error: "Contraseña incorrecta" }, 401);
  }

  switch (body.accion) {
    case "login":
      return json({ ok: true });

    case "guardar": {
      const g = body.datos;
      if (!g || g.v !== 1 || !Array.isArray(g.PERFUMES) || typeof g.NOTAS !== "object") return json({ error: "Datos incompletos" }, 400);
      const txt = JSON.stringify(g);
      if (txt.length > 4_000_000) return json({ error: "El catálogo es demasiado grande" }, 413);
      // respaldo de la versión anterior antes de reemplazarla
      const prev = await datos.get("datos");
      if (prev) await datos.set("respaldo/" + new Date().toISOString(), prev);
      await datos.set("datos", txt);
      return json({ ok: true, guardado: new Date().toISOString() });
    }

    case "foto": {
      const m = /^data:(image\/(?:png|jpeg|webp|avif|gif));base64,(.+)$/.exec(body.imagen || "");
      if (!m) return json({ error: "Imagen inválida" }, 400);
      const buf = Buffer.from(m[2], "base64");
      if (buf.length > 3_000_000) return json({ error: "La foto pesa demasiado" }, 413);
      const id = Date.now().toString(36) + randomBytes(4).toString("hex");
      await getStore("fotos").set(id, buf, { metadata: { tipo: m[1] } });
      return json({ ok: true, url: "/api/foto/" + id });
    }

    case "clave": {
      const n = String(body.nueva || "");
      if (n.length < 4) return json({ error: "Usa al menos 4 caracteres" }, 400);
      await datos.set("clave", sha(n));
      return json({ ok: true });
    }

    case "borrar": {
      const prev = await datos.get("datos");
      if (prev) await datos.set("respaldo/" + new Date().toISOString(), prev);
      await datos.delete("datos");
      return json({ ok: true });
    }

    default:
      return json({ error: "Acción desconocida" }, 400);
  }
};

export const config = { path: ["/api/catalogo", "/api/catalogo.js"] };
