/* =====================================================================
   MODO DESARROLLADOR · carga de cambios guardados. NO EDITAR
   Si guardaste cambios desde el modo desarrollador, este archivo los
   aplica encima de productos.js y notas.js antes de que se dibuje la página.
   ===================================================================== */
(function(){
  var KEY = 'astrove-dev-datos';
  function copia(o){ return JSON.parse(JSON.stringify(o)); }
  function reemplazaLista(dst, src){ dst.length = 0; Array.prototype.push.apply(dst, src || []); }
  function reemplazaObj(dst, src){ Object.keys(dst).forEach(function(k){ delete dst[k]; }); Object.assign(dst, src || {}); }

  // Copia del original (lo que viene en los archivos), por si quieres descartar
  window.__DEV_ORIG = copia({ ENVIO:ENVIO, PROMO:PROMO, CODIGOS:CODIGOS, PAGOS:PAGOS, NEGOCIO:NEGOCIO,
    TAMANOS:TAMANOS, PORTADA_PERFUMES:PORTADA_PERFUMES, PERFUMES:PERFUMES, NOTAS:NOTAS });

  // Si el sitio está en Netlify, api/catalogo.js ya cargó lo guardado en la nube (window.__NUBE).
  // Sin nube (vista previa), se usan los cambios guardados en este navegador.
  window.__DEV_NUBE = ('__NUBE' in window);
  var g = null;
  if (window.__DEV_NUBE) g = window.__NUBE;
  else { try { g = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch(e) {} }
  if (g && g.v === 1) {
    try {
      if (g.ENVIO) reemplazaObj(ENVIO, g.ENVIO);
      if (g.PROMO) reemplazaObj(PROMO, g.PROMO);
      if (g.CODIGOS) reemplazaObj(CODIGOS, g.CODIGOS);
      if (g.PAGOS) reemplazaLista(PAGOS, g.PAGOS);
      if (g.NEGOCIO) reemplazaObj(NEGOCIO, g.NEGOCIO);
      if (g.PORTADA_PERFUMES) reemplazaLista(PORTADA_PERFUMES, g.PORTADA_PERFUMES);
      if (g.PERFUMES) reemplazaLista(PERFUMES, g.PERFUMES);
      if (g.NOTAS) reemplazaObj(NOTAS, g.NOTAS);
      window.__DEV_ACTIVO = g.savedAt || true;
    } catch(e) { console.warn('[editor] no se pudieron aplicar los cambios guardados', e); }
  }

  // Todo perfume necesita su ficha de notas (aunque esté vacía) para que la página no falle
  PERFUMES.forEach(function(p){ if (!NOTAS[p.nombre]) NOTAS[p.nombre] = {}; });

  // Estado limpio para el editor (antes de que la página agregue sus campos internos)
  window.__DEV_BASE = copia({ ENVIO:ENVIO, PROMO:PROMO, CODIGOS:CODIGOS, PAGOS:PAGOS, NEGOCIO:NEGOCIO,
    TAMANOS:TAMANOS, PORTADA_PERFUMES:PORTADA_PERFUMES, PERFUMES:PERFUMES, NOTAS:NOTAS });
})();
