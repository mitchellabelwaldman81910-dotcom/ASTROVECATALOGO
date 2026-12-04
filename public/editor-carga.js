/* =====================================================================
   MODO DESARROLLADOR · carga de cambios guardados. NO EDITAR
   Si guardaste cambios desde el modo desarrollador, este archivo los
   aplica encima de productos.js y notas.js antes de que se dibuje la página.
   ===================================================================== */

/* Fotos: si una falla, se reintenta sola (y si es .avif y el equipo no lo soporta, usa la copia .webp) */
document.addEventListener('error', function (e) {
  var im = e.target; if (!im || im.tagName !== 'IMG') return;
  var s = im.getAttribute('src') || ''; if (!s || s.indexOf('data:') === 0) return;
  var base = s.replace(/([?&])rt=[^&]*$/, '').replace(/[?&]$/, '');
  if (/\.avif$/i.test(base) && !im.dataset.wb) { e.stopPropagation(); im.dataset.wb = '1'; im.src = base.replace(/\.avif$/i, '.webp'); return; }
  var n = +(im.dataset.rt || 0);
  if (n < 3) { e.stopPropagation(); im.dataset.rt = n + 1;
    setTimeout(function () { if (im.isConnected) im.src = base + (base.indexOf('?') > -1 ? '&' : '?') + 'rt=' + (n + 1) + '-' + Date.now(); }, 600 * (n + 1)); }
}, true);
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
      if (g.TAMANOS && g.TAMANOS.length) reemplazaLista(TAMANOS, g.TAMANOS.slice().sort(function(a,b){ return a.ml - b.ml; }));
      if (g.PORTADA_PERFUMES) reemplazaLista(PORTADA_PERFUMES, g.PORTADA_PERFUMES);
      if (g.PERFUMES) reemplazaLista(PERFUMES, g.PERFUMES);
      if (g.NOTAS) reemplazaObj(NOTAS, g.NOTAS);
      window.__DEV_ACTIVO = g.savedAt || true;
    } catch(e) { console.warn('[editor] no se pudieron aplicar los cambios guardados', e); }
  }

  // Cinta de aviso e Instagram editables
  try {
    var mq = document.getElementById('marq');
    var ev = NEGOCIO.evento, d = new Date(),
        hoy = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    var evOn = ev && ev.activo && +ev.pct > 0 && !(ev.desde && ev.desde > hoy) && !(ev.hasta && ev.hasta < hoy);
    if (mq && evOn) {
      var tx = ev.aviso || ((ev.nombre || 'Oferta especial') + ' · −' + ev.pct + '% ' + (ev.aplica === 'dec' ? 'en todos los decants' : ev.aplica === 'full' ? 'en perfumes completos' : 'en toda la tienda'));
      var sp0 = mq.querySelector('span'); if (sp0) sp0.textContent = [tx, tx, tx].join(' · ');
      mq.style.display = '';
    } else if (mq) {
      if (NEGOCIO.avisoActivo === false) mq.style.display = 'none';
      else if (NEGOCIO.aviso) { var t = String(NEGOCIO.aviso); var sp = mq.querySelector('span'); if (sp) sp.textContent = [t, t, t].join(' · '); }
    }
    var ig = document.getElementById('ig');
    if (ig && NEGOCIO.instagram && /^https?:\/\//.test(NEGOCIO.instagram)) ig.href = NEGOCIO.instagram;
  } catch (e) {}

  // Todo perfume necesita su ficha de notas (aunque esté vacía) para que la página no falle
  PERFUMES.forEach(function(p){ if (!NOTAS[p.nombre]) NOTAS[p.nombre] = {}; });

  // Estado limpio para el editor (antes de que la página agregue sus campos internos)
  window.__DEV_BASE = copia({ ENVIO:ENVIO, PROMO:PROMO, CODIGOS:CODIGOS, PAGOS:PAGOS, NEGOCIO:NEGOCIO,
    TAMANOS:TAMANOS, PORTADA_PERFUMES:PORTADA_PERFUMES, PERFUMES:PERFUMES, NOTAS:NOTAS });
})();
