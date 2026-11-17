# Astrovè Parfums · Catálogo

Catálogo de decants y perfumes completos con **Modo desarrollador** y nube.

- La página está en `public/` (entrada: `computadora.html`).
- Hasta abajo de cada sección está el botón **Modo desarrollador**. Contraseña inicial: `astrove2026` (cámbiala desde el panel, pestaña *Publicar y respaldo*).
- Lo que guardas en el panel se guarda en la nube del sitio (Netlify Blobs) y lo ven todos al recargar. No hace falta volver a subir archivos.
- Cada vez que guardas, la versión anterior queda respaldada en la nube.
- `public/productos.js` y `public/notas.js` son el catálogo base. Si en el panel eliges "Volver al catálogo original", se muestra lo que hay en esos archivos.

## Cómo funciona la nube

- `netlify/functions/catalogo.mjs`: guarda y entrega el catálogo (`/api/catalogo`), revisa la contraseña en el servidor.
- `netlify/functions/foto.mjs`: entrega las fotos subidas desde el panel (`/api/foto/...`).
- Netlify instala `@netlify/blobs` solo al publicar desde este repositorio.
