/* =====================================================================
   MODO DESARROLLADOR · editor del catálogo con contraseña. NO EDITAR
   Botón al final de cada sección: "Modo desarrollador".
   Contraseña inicial: astrove2026 (se cambia desde el mismo panel).
   ===================================================================== */
(function(){
'use strict';
var KEY='astrove-dev-datos', KCLAVE='astrove-dev-clave', KSES='astrove-dev-sesion';
var CLAVE_INICIAL='8612a101bac38f4598ac055bde63aec220240762ae349113b091b9b12509b659';
var B=window.__DEV_BASE; if(!B) return;
var ML=(B.TAMANOS||[]).map(function(t){return t.ml});

/* ---------- utilidades ---------- */
function $(s,r){return (r||document).querySelector(s)}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function copia(o){return JSON.parse(JSON.stringify(o))}
function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);return true}catch(e){return false}}
function ss(k,v){try{if(v===undefined)return sessionStorage.getItem(k);if(v===null)sessionStorage.removeItem(k);else sessionStorage.setItem(k,v)}catch(e){}}
function sha(t){
  if(window.crypto&&crypto.subtle&&window.TextEncoder){
    return crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)).then(function(b){return Array.prototype.map.call(new Uint8Array(b),function(x){return ('0'+x.toString(16)).slice(-2)}).join('')});
  }
  return Promise.resolve('plano:'+t);
}
function claveGuardada(){return ls(KCLAVE)||CLAVE_INICIAL}
var NUBE=!!window.__DEV_NUBE;
function api(accion,extra){
  var b={accion:accion,clave:ss('astrove-dev-c')||''};if(extra)for(var k in extra)b[k]=extra[k];
  return fetch('api/catalogo',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)}).then(function(r){
    return r.json().catch(function(){return {}}).then(function(j){if(!r.ok){var e=new Error(j.error||('Error '+r.status));e.status=r.status;throw e}return j})});
}
function errNube(e){if(e&&e.status===401){ss(KSES,null);ss('astrove-dev-c',null);aviso('Tu sesión expiró o cambió la contraseña. Entra de nuevo.',1)}else aviso('No se pudo guardar en la nube: '+(e&&e.message||'sin conexión'),1)}
function num(v){var n=parseFloat(String(v).replace(/[^0-9.\-]/g,''));return isNaN(n)?null:n}

/* ---------- estado del editor ---------- */
var D, sucio=false, abierto=-1, tab=window.__DEV_NUBE?'ped':'perf', filtro='';
function cargarEstado(){
  D=copia(B);
  var usadas={};
  D.PERFUMES.forEach(function(p){p.notas=copia(D.NOTAS[p.nombre]||{});usadas[p.nombre]=1});
  D.huerfanas={};Object.keys(D.NOTAS).forEach(function(k){if(!usadas[k])D.huerfanas[k]=D.NOTAS[k]});
  sucio=false;
}
function armar(){ // vuelve a la forma de productos.js / notas.js
  var notas={};Object.keys(D.huerfanas).forEach(function(k){if(Object.keys(D.huerfanas[k]||{}).length)notas[k]=D.huerfanas[k]});
  var perf=D.PERFUMES.map(function(p){
    var o={nombre:p.nombre,casa:p.casa,foto:p.foto||'',decants:{}};
    ML.forEach(function(m){if(p.decants&&p.decants[m]!=null&&p.decants[m]!=='')o.decants[m]=Number(p.decants[m])});
    Object.keys(p.decants||{}).forEach(function(m){if(ML.indexOf(Number(m))<0&&p.decants[m]!=null)o.decants[m]=Number(p.decants[m])});
    o.completo=p.completo==='consultar'?'consultar':(Number(p.completo)||0);
    if(p.color)o.color=p.color;
    if(p.destacado)o.destacado=true;
    if(p.foto2)o.foto2=p.foto2;
    if(p.categoria)o.categoria=p.categoria;
    if(p.para)o.para=p.para;
    if(p.nuevo)o.nuevo=true;
    if(p.agotado)o.agotado=true;
    if(p.agotadoDec&&!p.agotado)o.agotadoDec=true;
    var ag=(p.agotadoMl||[]).filter(function(m){return m==='full'||o.decants[m]!=null});if(ag.length&&!p.agotado)o.agotadoMl=ag;
    if(p.oferta&&+p.oferta.pct>0)o.oferta={pct:Math.min(90,+p.oferta.pct),hasta:p.oferta.hasta||''};
    var n={};Object.keys(p.notas||{}).forEach(function(k){var v=p.notas[k];if(v!==''&&v!=null&&v!==0)n[k]=v});
    if(Object.keys(n).length)notas[p.nombre]=n;
    return o;
  });
  return {v:1,savedAt:new Date().toISOString(),ENVIO:D.ENVIO,PROMO:D.PROMO,CODIGOS:D.CODIGOS,PAGOS:D.PAGOS,NEGOCIO:D.NEGOCIO,
    TAMANOS:D.TAMANOS,PORTADA_PERFUMES:D.PORTADA_PERFUMES.filter(function(n){return D.PERFUMES.some(function(p){return p.nombre===n})}),PERFUMES:perf,NOTAS:notas};
}

/* ---------- archivos para publicar ---------- */
function jsStr(s){return JSON.stringify(String(s==null?'':s))}
function objCorto(o){return '{ '+Object.keys(o).map(function(k){return (/^[A-Za-z_$][\w$]*$/.test(k)||/^\d+$/.test(k)?k:jsStr(k))+': '+JSON.stringify(o[k])}).join(', ')+' }'}
function productosJS(g){
  var L=[];
  L.push('/* =====================================================================');
  L.push('   ASTROVÈ PARFUMS · AQUÍ EDITAS TODO');
  L.push('   Archivo generado desde el Modo desarrollador ('+new Date().toLocaleString('es-MX')+').');
  L.push('   Lo más fácil es editar desde la página: botón "Modo desarrollador" hasta abajo.');
  L.push('   Si lo editas a mano, cambia solo lo que está entre comillas o los números.');
  L.push('   ===================================================================== */','');
  L.push('/* ---------- ENVÍO Y PAGOS ---------- */');
  L.push('const ENVIO = '+JSON.stringify(g.ENVIO,null,2)+';');
  L.push('const PROMO = '+objCorto(g.PROMO)+';   // al superar el monto en decants, cada artículo más lleva este % de descuento');
  L.push('const CODIGOS = '+objCorto(g.CODIGOS)+';    // código: % de descuento');
  L.push('const PAGOS = '+JSON.stringify(g.PAGOS)+';','');
  L.push('/* ---------- 1. DATOS DEL NEGOCIO Y TEXTOS ---------- */');
  L.push('const NEGOCIO = '+JSON.stringify(g.NEGOCIO,null,2)+';','');
  L.push('/* ---------- 2. TAMAÑOS DE DECANT Y SUS ATOMIZACIONES ---------- */');
  L.push('const TAMANOS = [');
  L.push(g.TAMANOS.map(function(t){return '  '+objCorto(t)}).join(',\n'));
  L.push('];','');
  L.push('/* ---------- 3. TUS PERFUMES ---------- */');
  L.push('/* Perfumes de la portada, en orden. Escribe el nombre exacto. */');
  L.push('const PORTADA_PERFUMES = '+JSON.stringify(g.PORTADA_PERFUMES)+';','');
  L.push('const PERFUMES = [');
  L.push(g.PERFUMES.map(function(p){
    var s='  { nombre: '+jsStr(p.nombre)+', casa: '+jsStr(p.casa)+', foto: '+jsStr(p.foto)+',\n    decants: '+(Object.keys(p.decants).length?objCorto(p.decants):'{}')+', completo: '+JSON.stringify(p.completo);
    if(p.color)s+=', color: '+jsStr(p.color);
    if(p.destacado)s+=', destacado: true';
    if(p.foto2)s+=', foto2: '+jsStr(p.foto2);
    if(p.categoria)s+=', categoria: '+jsStr(p.categoria);
    if(p.para)s+=', para: '+jsStr(p.para);
    if(p.nuevo)s+=', nuevo: true';
    if(p.agotado)s+=', agotado: true';
    if(p.agotadoDec&&!p.agotado)s+=', agotadoDec: true';
    if(p.agotadoMl)s+=', agotadoMl: '+JSON.stringify(p.agotadoMl);
    if(p.oferta)s+=', oferta: '+objCorto(p.oferta);
    return s+' }';
  }).join(',\n'));
  L.push('];','');
  return L.join('\n');
}
function notasJS(g){
  var L=['/* =====================================================================','   NOTAS DE CADA PERFUME','   Generado desde el Modo desarrollador. La clave es el nombre exacto del perfume.','   proyeccion / duracion: 1 a 5.','   ===================================================================== */','const NOTAS = {'];
  Object.keys(g.NOTAS).forEach(function(k){
    var n=g.NOTAS[k],c=[];
    ['tipo','salida','corazon','fondo','ocasion'].forEach(function(f){if(n[f])c.push('    '+f+': '+jsStr(n[f]))});
    var m=[];if(n.proyeccion)m.push('proyeccion: '+Number(n.proyeccion));if(n.duracion)m.push('duracion: '+Number(n.duracion));
    if(m.length)c.push('    '+m.join(', '));
    Object.keys(n).forEach(function(f){if(['tipo','salida','corazon','fondo','ocasion','proyeccion','duracion'].indexOf(f)<0)c.push('    '+(/^[A-Za-z_$][\w$]*$/.test(f)?f:jsStr(f))+': '+JSON.stringify(n[f]))});
    L.push('  '+jsStr(k)+': {\n'+c.join(',\n')+' },');
  });
  L.push('};','');
  return L.join('\n');
}
function descargar(nombre,texto,tipo){
  try{
    var b=new Blob([texto],{type:tipo||'text/javascript;charset=utf-8'}),u=URL.createObjectURL(b),a=document.createElement('a');
    a.href=u;a.download=nombre;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(u);a.remove()},1500);
    aviso('Descargando '+nombre);
  }catch(e){aviso('No se pudo descargar. Usa "Copiar".',1)}
}
function copiar(texto,que){
  (navigator.clipboard?navigator.clipboard.writeText(texto):Promise.reject()).then(function(){aviso(que+' copiado')},function(){
    var t=document.createElement('textarea');t.value=texto;document.body.appendChild(t);t.select();try{document.execCommand('copy');aviso(que+' copiado')}catch(e){aviso('No se pudo copiar',1)}t.remove();
  });
}

/* ---------- estilos ---------- */
var css=''
+'#dev-pie{display:flex;flex-direction:column;align-items:center;gap:6px;padding:36px 16px 120px;font:13px/1.4 -apple-system,BlinkMacSystemFont,"Inter","Segoe UI",Roboto,sans-serif;color:#4a4f66}'
+'#dev-pie button{display:inline-flex;align-items:center;gap:8px;padding:9px 16px;border-radius:999px;border:1px solid #b9bdd2;background:rgba(255,255,255,.7);color:#2b3050;font:inherit;cursor:pointer}'
+'#dev-pie button:hover{background:#fff;border-color:#1f4fbf}#dev-pie small{font-size:12px;color:#5a5f78}'
+'.dv{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;background:rgba(14,16,30,.55);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);font:14px/1.45 -apple-system,BlinkMacSystemFont,"Inter","Segoe UI",Roboto,sans-serif;color:#141729}'
+'.dv *{box-sizing:border-box}.dv button,.dv input,.dv select,.dv textarea{font:inherit;color:inherit}'
+'.dv-log{width:min(380px,calc(100vw - 32px));background:#fff;border-radius:18px;padding:24px;box-shadow:0 20px 60px rgba(0,0,0,.35);display:flex;flex-direction:column;gap:12px}'
+'.dv-log h2{margin:0;font-size:19px}.dv-log p{margin:0;color:#4a4f66;font-size:13px}'
+'.dv-in{width:100%;height:42px;padding:0 12px;border-radius:10px;border:1px solid #c3c7da;background:#fff;outline:none}.dv-in:focus{border-color:#1f4fbf;box-shadow:0 0 0 3px rgba(31,79,191,.18)}'
+'textarea.dv-in{height:auto;min-height:64px;padding:9px 12px;resize:vertical}'
+'.dv-bt{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:40px;padding:0 16px;border-radius:10px;border:1px solid #c3c7da;background:#fff;cursor:pointer;white-space:nowrap}.dv-bt:hover{border-color:#1f4fbf}'
+'.dv-bt.pr{background:#1f4fbf;border-color:#1f4fbf;color:#fff}.dv-bt.pr:hover{background:#183f9a}'
+'.dv-bt.rj{color:#a3261b;border-color:#e2b4ae}.dv-bt.rj:hover{border-color:#a3261b;background:#fdf1ef}.dv-bt.sm{height:32px;padding:0 10px;font-size:13px;border-radius:8px}'
+'.dv-err{color:#a3261b;font-size:13px;min-height:18px}'
+'.dv-pn{width:min(980px,100vw);height:min(100dvh,100vh);background:#f3f5fe;display:flex;flex-direction:column;box-shadow:0 20px 60px rgba(0,0,0,.35)}'
+'@media(min-width:1000px){.dv-pn{height:calc(100dvh - 40px);border-radius:18px;overflow:hidden}}'
+'.dv-hd{display:flex;align-items:center;gap:12px;padding:14px 18px;background:#141729;color:#fff}.dv-hd h2{margin:0;font-size:16px;font-weight:600;letter-spacing:.02em}'
+'.dv-hd .dv-st{font-size:12px;padding:3px 10px;border-radius:999px;background:rgba(255,255,255,.12);color:#dfe3ff}.dv-hd .dv-x{margin-left:auto;background:transparent;border-color:rgba(255,255,255,.35);color:#fff}'
+'.dv-tb{display:flex;gap:4px;padding:10px 14px 0;background:#141729;overflow-x:auto;scrollbar-width:none}'
+'.dv-tb button{padding:9px 14px;border:0;border-radius:10px 10px 0 0;background:transparent;color:#c9cdf0;cursor:pointer;white-space:nowrap}.dv-tb button[aria-selected=true]{background:#f3f5fe;color:#141729;font-weight:600}'
+'.dv-bd{flex:1;overflow-y:auto;padding:18px}'
+'.dv-ft{display:flex;align-items:center;gap:10px;padding:12px 18px;border-top:1px solid #d9dcea;background:#fff;flex-wrap:wrap}.dv-ft span{color:#4a4f66;font-size:13px;margin-right:auto}.dv-ft span.cg{color:#a35a00;font-weight:600}'
+'.dv-bar{display:flex;gap:10px;margin-bottom:14px;flex-wrap:wrap}.dv-bar .dv-in{flex:1;min-width:180px}'
+'.dv-it{background:#fff;border:1px solid #dcdfec;border-radius:14px;margin-bottom:10px;overflow:hidden}'
+'.dv-row{display:flex;align-items:center;gap:12px;padding:10px 12px}'
+'.dv-row img,.dv-row .ni{width:46px;height:56px;object-fit:contain;border-radius:8px;background:#f0f1f7;flex:none}'
+'.dv-row .tx{flex:1;min-width:0}.dv-row b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.dv-row small{display:block;color:#5a5f78;font-size:12px}'
+'.dv-row .ac{display:flex;gap:6px;flex:none}'
+'.dv-tag{display:inline-block;font-size:11px;padding:1px 7px;border-radius:999px;background:#e7ebfb;color:#1f3f8f;margin-left:6px;vertical-align:1px}'
+'.dv-fm{padding:4px 16px 18px;border-top:1px solid #e6e8f2;display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px 16px}'
+'.dv-fm h3{grid-column:1/-1;margin:14px 0 0;font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#4a4f66}'
+'.dv-f{display:flex;flex-direction:column;gap:5px}.dv-f>span{font-size:12px;color:#3d4260;font-weight:600}.dv-f.w{grid-column:1/-1}'
+'.dv-ck{display:flex;align-items:center;gap:8px;font-size:14px;cursor:pointer}.dv-ck input{width:18px;height:18px;accent-color:#1f4fbf}'
+'.dv-ml{grid-column:1/-1;display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:8px}'
+'.dv-ph{grid-column:1/-1;display:flex;gap:12px;align-items:flex-start;flex-wrap:wrap}.dv-ph img{width:90px;height:110px;object-fit:contain;background:#f0f1f7;border-radius:10px}.dv-ph .dv-f{flex:1;min-width:220px}'
+'.dv-fa{grid-column:1/-1;display:flex;gap:8px;flex-wrap:wrap;padding-top:6px}'
+'.dv-card{background:#fff;border:1px solid #dcdfec;border-radius:14px;padding:16px;margin-bottom:14px}.dv-card h3{margin:0 0 4px;font-size:15px}.dv-card p{margin:0 0 12px;color:#4a4f66;font-size:13px}'
+'.dv-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px 16px}'
+'.dv-cod{display:flex;gap:8px;align-items:center;margin-bottom:8px}.dv-cod .dv-in{flex:1}.dv-cod .dv-in.p{flex:0 0 90px}'
+'.dv-acts{display:flex;gap:8px;flex-wrap:wrap}'
+'.dv-toast{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:100000;padding:10px 16px;border-radius:10px;background:#141729;color:#fff;font:14px -apple-system,BlinkMacSystemFont,"Inter","Segoe UI",Roboto,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.3)}.dv-toast.e{background:#a3261b}'
+'.dv-vac{padding:30px;text-align:center;color:#5a5f78}.dv-tag.nv{background:#141729;color:#fff}.dv-tag.of{background:#1f4fbf;color:#fff}.dv-tag.ag{background:#fbe3e0;color:#8a2418}'
+'.dv-pd{background:#fff;border:1px solid #dcdfec;border-radius:14px;padding:14px 16px;margin-bottom:12px;display:flex;flex-direction:column;gap:10px}.dv-pd-h{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.dv-pd-h b{font-size:15px}.dv-pd-h small{color:#5a5f78}.dv-pd-h select{margin-left:auto;width:auto;height:34px}'
+'.dv-pd ul{margin:0;padding-left:18px;font-size:13px;line-height:1.5}.dv-pd .tt{display:flex;flex-wrap:wrap;gap:4px 16px;font-size:13px;color:#3d4260}.dv-pd .tt b{color:#141729}.dv-pd .cl{font-size:13px;color:#3d4260;line-height:1.45}'
+'.dv-est{display:inline-block;font-size:11px;padding:2px 9px;border-radius:999px;font-weight:600}.dv-est.nuevo{background:#fff1d6;color:#7a4a00}.dv-est.confirmado{background:#e7ebfb;color:#1f3f8f}.dv-est.entregado{background:#dff3e6;color:#1c5c33}.dv-est.cancelado{background:#eceef3;color:#5a5f78}'
+'.dv-kpi{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin-bottom:14px}.dv-kpi div{background:#fff;border:1px solid #dcdfec;border-radius:12px;padding:12px 14px}.dv-kpi small{display:block;font-size:12px;color:#5a5f78}.dv-kpi b{font-size:20px}'
+'.dv h2,.dv h3{font-family:inherit!important;letter-spacing:normal!important;text-transform:none!important}.dv .dv-hd h2{font-size:16px!important;line-height:1.2!important;margin:0!important}.dv .dv-log h2{font-size:19px!important;margin:0!important}.dv .dv-card h3{font-size:15px!important}.dv .dv-fm h3{font-size:12px!important;letter-spacing:.14em!important;text-transform:uppercase!important}'
+'.dv input[type=checkbox]{-webkit-appearance:checkbox!important;appearance:auto!important;display:inline-block!important;opacity:1!important;position:static!important;visibility:visible!important;width:18px!important;height:18px!important;margin:0!important;pointer-events:auto!important}';
var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

function aviso(t,err){var o=$('.dv-toast');if(o)o.remove();var d=document.createElement('div');d.className='dv-toast'+(err?' e':'');d.setAttribute('role','status');d.textContent=t;document.body.appendChild(d);setTimeout(function(){d.remove()},2600)}

/* ---------- botón hasta abajo ---------- */
function pie(){
  var v=document.getElementById('view');if(!v||document.getElementById('dev-pie'))return;
  var f=document.createElement('footer');f.id='dev-pie';
  f.innerHTML='<button type="button" data-dv="entrar"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>Modo desarrollador</button>'+(window.__DEV_ACTIVO&&!NUBE?'<small>Mostrando cambios guardados en este navegador</small>':'');
  v.appendChild(f);
}
var vw=document.getElementById('view');
if(vw){new MutationObserver(pie).observe(vw,{childList:true});pie()}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('#dev-pie [data-dv="entrar"]');if(b)entrar()});

/* ---------- acceso ---------- */
function entrar(){if(ss(KSES)==='1'){abrirPanel();return}login()}
function login(){
  cerrar();
  var o=document.createElement('div');o.className='dv';o.id='dv';
  o.innerHTML='<form class="dv-log" autocomplete="off"><h2>Modo desarrollador</h2><p>Escribe la contraseña para editar el catálogo.</p><label class="dv-f"><span>Contraseña</span><input class="dv-in" type="password" id="dv-pw" autocomplete="current-password"></label><div class="dv-err" id="dv-er" aria-live="polite"></div><div class="dv-acts"><button class="dv-bt pr" type="submit">Entrar</button><button class="dv-bt" type="button" data-dv="cerrar">Cancelar</button></div></form>';
  document.body.appendChild(o);$('#dv-pw').focus();
  o.addEventListener('click',function(e){if(e.target===o||e.target.closest('[data-dv="cerrar"]'))cerrar()});
  $('form',o).addEventListener('submit',function(e){e.preventDefault();var v=$('#dv-pw').value;
    var bt=$('button[type=submit]',o);bt.disabled=true;bt.textContent='Entrando…';
    var fin=function(ok,msg){bt.disabled=false;bt.textContent='Entrar';if(ok){ss(KSES,'1');edicion();abrirPanel()}else{$('#dv-er').textContent=msg;$('#dv-pw').select()}};
    if(NUBE){ss('astrove-dev-c',v);api('login').then(function(){fin(true)},function(e){ss('astrove-dev-c',null);fin(false,e.status===401?'Contraseña incorrecta.':'No hay conexión con la nube.')});return}
    sha(v).then(function(h){fin(h===claveGuardada(),'Contraseña incorrecta.')})});
}
function cerrar(){var o=document.getElementById('dv');if(o)o.remove();document.removeEventListener('keydown',esc_)}
function esc_(e){if(e.key==='Escape'&&!$('.dv-fm'))salirPanel()}
function salirPanel(){if(sucio&&!window.confirm('Tienes cambios sin guardar. ¿Salir de todos modos?'))return;cerrar()}

/* ---------- panel ---------- */
function abrirPanel(){
  cerrar();cargarEstado();abierto=-1;
  var o=document.createElement('div');o.className='dv';o.id='dv';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label','Modo desarrollador');
  o.innerHTML='<div class="dv-pn"><div class="dv-hd"><h2>Modo desarrollador</h2><span class="dv-st">'+esc(B.NEGOCIO.nombre||'Catálogo')+'</span><button class="dv-bt sm dv-x" type="button" data-dv="salir">Cerrar</button></div>'
   +'<div class="dv-tb" role="tablist"></div><div class="dv-bd" id="dv-bd"></div>'
   +'<div class="dv-ft"><span id="dv-est"></span><button class="dv-bt" type="button" data-dv="descartarSesion">Deshacer lo de ahora</button><button class="dv-bt pr" type="button" data-dv="guardar">'+(NUBE?'Guardar y publicar':'Guardar y ver en la página')+'</button></div></div>';
  document.body.appendChild(o);
  o.addEventListener('click',clic);o.addEventListener('input',entrada);o.addEventListener('change',cambio);
  document.addEventListener('keydown',esc_);
  pintar();
}
function marcar(){sucio=true;var e=$('#dv-est');if(e){e.textContent='Hay cambios sin guardar';e.className='cg'}}
function estado(){var e=$('#dv-est');if(!e)return;if(sucio){e.textContent='Hay cambios sin guardar';e.className='cg'}else{e.textContent=NUBE?'Conectado a la nube · todo guardado':(window.__DEV_ACTIVO?'Este navegador ya muestra cambios guardados':'Sin cambios');e.className=''}}

var TABS=[['ped','Pedidos'],['perf','Perfumes'],['her','Herramientas'],['tie','Tienda'],['neg','Negocio y textos'],['env','Envío, pagos y códigos'],['pub','Publicar y respaldo']];
function pintar(){
  $('.dv-tb').innerHTML=TABS.map(function(t){return '<button type="button" role="tab" aria-selected="'+(tab===t[0])+'" data-dv="tab" data-t="'+t[0]+'">'+t[1]+(t[0]==='perf'?' ('+D.PERFUMES.length+')':'')+'</button>'}).join('');
  var bd=$('#dv-bd'),y=bd.scrollTop;
  bd.innerHTML=({ped:vPed,perf:vPerf,her:vHer,tie:vTie,neg:vNeg,env:vEnv,pub:vPub})[tab]();
  bd.scrollTop=y;estado();
}

/* ---- campos ---- */
function campo(lbl,path,val,o){o=o||{};
  var id='dv-'+path.replace(/[^a-z0-9]/gi,'-'),t=o.area?'<textarea class="dv-in" id="'+id+'" data-p="'+path+'" rows="'+(o.rows||3)+'">'+esc(val)+'</textarea>'
   :'<input class="dv-in" id="'+id+'" data-p="'+path+'" type="'+(o.type||'text')+'"'+(o.min!=null?' min="'+o.min+'"':'')+(o.ph?' placeholder="'+esc(o.ph)+'"':'')+' value="'+esc(val)+'">';
  return '<label class="dv-f'+(o.w?' w':'')+'" for="'+id+'"><span>'+lbl+'</span>'+t+'</label>';
}
function ck(lbl,path,on){return '<label class="dv-ck"><input type="checkbox" data-p="'+path+'"'+(on?' checked':'')+'>'+lbl+'</label>'}

/* ---- perfumes ---- */
function resumen(p){
  var ms=ML.filter(function(m){return p.decants&&p.decants[m]!=null&&p.decants[m]!==''});
  var a=ms.length?'Decants desde $'+Math.min.apply(null,ms.map(function(m){return Number(p.decants[m])})):'Sin precios de decant';
  var c=p.completo==='consultar'?'completo: consultar':(Number(p.completo)?'completo $'+Number(p.completo).toLocaleString('es-MX'):'');
  return a+(c?' · '+c:'');
}
function vPerf(){
  var q=filtro.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
  var h='<div class="dv-bar"><label class="dv-f" style="flex:1;min-width:200px"><span>Buscar</span><input class="dv-in" type="search" data-dv-q value="'+esc(filtro)+'" placeholder="Nombre o marca"></label><div style="display:flex;align-items:flex-end"><button class="dv-bt pr" type="button" data-dv="nuevo">+ Agregar perfume</button></div></div>';
  var n=0;
  D.PERFUMES.forEach(function(p,i){
    var k=(p.nombre+' '+p.casa).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
    if(q&&k.indexOf(q)<0&&abierto!==i)return;n++;
    var port=D.PORTADA_PERFUMES.indexOf(p.nombre)>-1;
    h+='<div class="dv-it" id="dv-it-'+i+'"><div class="dv-row">'+(p.foto?'<img alt="" src="'+esc(p.foto)+'">':'<span class="ni" aria-hidden="true"></span>')
      +'<div class="tx"><b>'+esc(p.nombre||'(sin nombre)')+etiq(p)+'</b><small>'+esc(p.casa||'')+' · '+esc(resumen(p))+'</small></div>'
      +'<div class="ac"><button class="dv-bt sm" type="button" data-dv="sube" data-i="'+i+'" aria-label="Subir '+esc(p.nombre)+'"'+(i===0?' disabled':'')+'>↑</button><button class="dv-bt sm" type="button" data-dv="baja" data-i="'+i+'" aria-label="Bajar '+esc(p.nombre)+'"'+(i===D.PERFUMES.length-1?' disabled':'')+'>↓</button><button class="dv-bt sm'+(abierto===i?' pr':'')+'" type="button" data-dv="editar" data-i="'+i+'" aria-expanded="'+(abierto===i)+'">'+(abierto===i?'Listo':'Editar')+'</button></div></div>'
      +(abierto===i?formPerf(p,i):'')+'</div>';
  });
  if(!n)h+='<div class="dv-vac">No hay perfumes que coincidan.</div>';
  return h;
}
function formPerf(p,i){
  var P='P.'+i+'.',n=p.notas||{},port=D.PORTADA_PERFUMES.indexOf(p.nombre)>-1,cons=p.completo==='consultar';
  var h='<div class="dv-fm">';
  h+='<h3>Datos</h3>'+campo('Nombre del perfume',P+'nombre',p.nombre)+campo('Marca / casa',P+'casa',p.casa);
  h+='<label class="dv-f"><span>Color del brillo</span><input class="dv-in" type="color" data-p="'+P+'color" value="'+esc(p.color||'#1f4fbf')+'" style="padding:4px"></label>';
  h+='<div class="dv-f"><span>Dónde aparece</span>'+ck('En el carrusel de inicio',P+'destacado',p.destacado)+ck('En la portada',P+'portada',port)+ck('Nuevo (etiqueta y sección Novedades)',P+'nuevo',p.nuevo)+'</div>';
  h+='<div class="dv-ph">'+(p.foto?'<img alt="Foto actual" src="'+esc(p.foto)+'">':'')+'<div class="dv-f"><span>Foto</span>'
    +'<input class="dv-in" data-p="'+P+'foto" value="'+esc(p.foto&&p.foto.indexOf('data:')===0?'(foto subida desde aquí)':p.foto)+'" placeholder="fotos/mi-foto.jpg o https://…" aria-label="Ruta o enlace de la foto">'
    +'<label class="dv-bt sm" style="align-self:flex-start;cursor:pointer">Subir foto desde el equipo<input type="file" accept="image/*" data-foto="'+i+'" style="position:absolute;width:1px;height:1px;opacity:0"></label></div></div>';
  h+='<div class="dv-ph">'+(p.foto2?'<img alt="Segunda foto" src="'+esc(p.foto2)+'">':'')+'<div class="dv-f"><span>Segunda foto (opcional, se alterna con la primera en el catálogo)</span>'
    +'<input class="dv-in" data-p="'+P+'foto2" value="'+esc(p.foto2&&p.foto2.indexOf('data:')===0?'(foto subida desde aquí)':(p.foto2||''))+'" placeholder="fotos/otra-foto.jpg" aria-label="Ruta de la segunda foto">'
    +'<label class="dv-bt sm" style="align-self:flex-start;cursor:pointer">Subir segunda foto<input type="file" accept="image/*" data-foto2="'+i+'" style="position:absolute;width:1px;height:1px;opacity:0"></label></div></div>';
  h+='<label class="dv-f"><span>Sección / categoría</span><select class="dv-in" data-p="'+P+'categoria">'+[['','Automática (según la marca)'],['Diseñador','Diseñador'],['Árabe','Árabe'],['Nicho','Nicho']].map(function(o){return '<option value="'+o[0]+'"'+((p.categoria||'')===o[0]?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select></label>';
  h+='<label class="dv-f"><span>Para quién</span><select class="dv-in" data-p="'+P+'para">'+[['','Automático'],['el','Para él'],['ella','Para ella']].map(function(o){return '<option value="'+o[0]+'"'+((p.para||'')===o[0]?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select></label>';
  h+='<h3>Precios de decant (MXN) · deja vacío si no vendes ese tamaño</h3><div class="dv-ml">'+ML.map(function(m){return campo(m+' ml','P.'+i+'.decants.'+m,(p.decants&&p.decants[m]!=null)?p.decants[m]:'',{type:'number',min:0})}).join('')+'</div>';
  h+='<h3>Frasco completo</h3>'+campo('Precio completo (0 = no se vende)',P+'completo',cons?'':(p.completo||0),{type:'number',min:0})+'<div class="dv-f" style="justify-content:flex-end">'+ck('Mostrar “consultar precio”',P+'consultar',cons)+'</div>';
  var agl=p.agotadoMl||[],conDec=ML.filter(function(m){return p.decants&&p.decants[m]!=null&&p.decants[m]!==''});
  h+='<h3>Disponibilidad</h3><div class="dv-f w">'+ck('Todo agotado (decants y frasco completo)',P+'agotado',p.agotado)+'</div>';
  if(!p.agotado&&conDec.length)h+='<div class="dv-f w">'+ck('Solo decants agotados (sigue visible en Decants con la etiqueta Agotado; el frasco completo no cambia)',P+'agotadoDec',p.agotadoDec)+'</div>';
  if(!p.agotado&&(conDec.length||Number(p.completo)||cons))h+='<div class="dv-ml">'+conDec.map(function(m){return ck(m+' ml agotado',P+'ag.'+m,agl.indexOf(m)>-1)}).join('')+(Number(p.completo)||cons?ck('Completo agotado',P+'ag.full',agl.indexOf('full')>-1):'')+'</div>';
  var of=p.oferta||{};
  h+='<h3>Oferta · los precios bajan solos en la tienda</h3>'+campo('Descuento (%) · vacío = sin oferta',P+'oferta.pct',of.pct||'',{type:'number',min:0})+campo('Termina el (opcional)',P+'oferta.hasta',of.hasta||'',{type:'date'});
  h+='<h3>Ficha y notas</h3>'+campo('Concentración (tipo)','N.'+i+'.tipo',n.tipo||'',{ph:'Eau de Parfum'})+campo('Ocasión','N.'+i+'.ocasion',n.ocasion||'',{ph:'Noche, clima frío…'});
  h+=campo('Notas de salida (separadas por coma)','N.'+i+'.salida',n.salida||'',{area:1,rows:2,w:1});
  h+=campo('Notas de corazón','N.'+i+'.corazon',n.corazon||'',{area:1,rows:2,w:1});
  h+=campo('Notas de fondo','N.'+i+'.fondo',n.fondo||'',{area:1,rows:2,w:1});
  ['proyeccion','duracion'].forEach(function(f){h+='<label class="dv-f"><span>'+(f==='proyeccion'?'Proyección':'Duración')+' (1 a 5)</span><select class="dv-in" data-p="N.'+i+'.'+f+'"><option value="">Sin dato</option>'+[1,2,3,4,5].map(function(v){return '<option'+(Number(n[f])===v?' selected':'')+'>'+v+'</option>'}).join('')+'</select></label>'});
  h+='<div class="dv-fa"><button class="dv-bt sm" type="button" data-dv="duplicar" data-i="'+i+'">Duplicar</button><button class="dv-bt sm rj" type="button" data-dv="borrar" data-i="'+i+'">Eliminar perfume</button></div>';
  return h+'</div>';
}

/* ---- tienda: cinta, instagram, decant del día, más buscados, tamaños ---- */
function vTie(){
  var N=D.NEGOCIO,h='<div class="dv-card"><h3>Cinta de aviso (arriba de la página)</h3><p>El texto que corre en la franja negra de arriba.</p><div class="dv-g">'
    +'<div class="dv-f w">'+ck('Mostrar la cinta','G.avisoActivo',N.avisoActivo!==false)+'</div>'
    +campo('Texto de la cinta','G.aviso',N.aviso||'Recuerda ver el Decant del día',{w:1})+'</div></div>';
  h+='<div class="dv-card"><h3>Redes sociales</h3><div class="dv-g">'+campo('Enlace de Instagram','G.instagram',N.instagram||'https://www.instagram.com/astrove_parfums/',{w:1})+'</div></div>';
  h+='<div class="dv-card"><h3>Decant del día</h3><p>Cada día la tienda elige un decant al azar y le baja el precio. Aquí lo prendes o apagas y eliges cuánto descuento lleva.</p><div class="dv-g">'
    +'<div class="dv-f">'+ck('Activar el Decant del día','G.diaActivo',N.diaActivo!==false)+'</div>'
    +campo('Descuento del día (%)','G.diaPct',N.diaPct||12,{type:'number',min:1})+'</div></div>';
  h+='<div class="dv-card"><h3>Lo más buscado</h3><p>Los perfumes del filtro “Lo más buscado” en Perfumes completos. Escribe el nombre exacto, uno por renglón.</p><div class="dv-g">'
    +campo('Perfumes (uno por renglón)','L.masBuscados',(N.masBuscados&&N.masBuscados.length?N.masBuscados:['Uomo Born in Roma Coral Fantasy','Le Male Elixir','Odyssey Mandarin Sky','Hawas Kobra','Nitro Red']).join('\n'),{area:1,rows:5,w:1})+'</div></div>';
  h+='<div class="dv-card"><h3>Tamaños de decant</h3><p>Los mililitros que vendes y cuántas atomizaciones rinde cada uno. Después de guardar, el tamaño nuevo aparece en los precios de cada perfume.</p>';
  D.TAMANOS.forEach(function(t,k){h+='<div class="dv-cod"><input class="dv-in p" type="number" min="1" aria-label="Mililitros" data-tam="'+k+'" data-tf="ml" value="'+esc(t.ml)+'"><span>ml · atomizaciones de</span><input class="dv-in p" type="number" min="0" aria-label="Atomizaciones mínimas" data-tam="'+k+'" data-tf="a0" value="'+esc(t.atom[0])+'"><span>a</span><input class="dv-in p" type="number" min="0" aria-label="Atomizaciones máximas" data-tam="'+k+'" data-tf="a1" value="'+esc(t.atom[1])+'"><button class="dv-bt sm rj" type="button" data-dv="quitaTam" data-k="'+k+'">Quitar</button></div>'});
  h+='<button class="dv-bt sm" type="button" data-dv="nuevoTam">+ Agregar tamaño</button></div>';
  return h;
}

/* ---- herramientas: cambios a muchos perfumes a la vez ---- */
var HSEL={},hQ='',hF='todos';
function hLista(){var q=hQ.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  return D.PERFUMES.map(function(p,i){return {p:p,i:i}}).filter(function(x){var p=x.p,k=(p.nombre+' '+p.casa).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),dec=p.decants&&Object.keys(p.decants).length,full=Number(p.completo)>0||p.completo==='consultar';
    if(q&&k.indexOf(q)<0)return false;
    return hF==='todos'||(hF==='dec'&&dec)||(hF==='full'&&full)||(hF==='of'&&p.oferta&&p.oferta.pct)||(hF==='ag'&&(p.agotado||p.agotadoDec||(p.agotadoMl||[]).length))||(hF==='nv'&&p.nuevo)||(hF==='sin'&&!dec&&!Number(p.completo))})}
function vEvento(){var e=D.NEGOCIO.evento||{};
  return '<div class="dv-card" style="border:2px solid #141729"><h3>Evento de descuento (Black Friday, Buen Fin, aniversario…)</h3><p>Un solo interruptor pone en descuento TODA la tienda. Los perfumes llevan la etiqueta con el nombre del evento, el precio anterior tachado, y la cinta de arriba anuncia el evento. Si un perfume ya tiene una oferta mayor, se queda con la mayor. Al terminar la fecha se apaga solo.</p><div class="dv-g">'
   +'<div class="dv-f w">'+ck('<b>Activar evento</b>','V.activo',!!e.activo)+'</div>'
   +campo('Nombre del evento','V.nombre',e.nombre||'Black Friday',{ph:'Black Friday'})
   +campo('Descuento para todos (%)','V.pct',e.pct||'',{type:'number',min:1,ph:'20'})
   +'<label class="dv-f"><span>Aplica a</span><select class="dv-in" data-p="V.aplica">'+[['todo','Decants y frascos completos'],['dec','Solo decants'],['full','Solo frascos completos']].map(function(o){return '<option value="'+o[0]+'"'+((e.aplica||'todo')===o[0]?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select></label>'
   +campo('Empieza el (opcional)','V.desde',e.desde||'',{type:'date'})
   +campo('Termina el (opcional)','V.hasta',e.hasta||'',{type:'date'})
   +campo('Texto de la cinta durante el evento (opcional)','V.aviso',e.aviso||'',{w:1,ph:'BLACK FRIDAY · 20% EN TODA LA TIENDA'})
   +'</div><div class="dv-acts" style="margin-top:12px"><button class="dv-bt pr" type="button" data-dv="guardar">Guardar y publicar evento</button></div></div>';
}
function vHer(){
  var l=hLista(),n=Object.keys(HSEL).length;
  var F=[['todos','Todos'],['dec','Con decants'],['full','Con completo'],['of','En oferta'],['ag','Agotados'],['nv','Nuevos'],['sin','Sin precio']];
  var h=vEvento()+'<div class="dv-card"><h3>Cambiar muchos perfumes a la vez</h3><p>1) Elige los perfumes. 2) Escoge qué hacerles. 3) Toca “Guardar y publicar” abajo.</p>'
   +'<div class="dv-bar"><label class="dv-f" style="flex:1;min-width:200px"><span>Buscar</span><input class="dv-in" type="search" data-dv-hq value="'+esc(hQ)+'" placeholder="Nombre o marca (ej. Lattafa)"></label></div>'
   +'<div class="dv-acts" style="margin-bottom:10px">'+F.map(function(f){return '<button class="dv-bt sm'+(hF===f[0]?' pr':'')+'" type="button" data-dv="hF" data-f="'+f[0]+'" aria-pressed="'+(hF===f[0])+'">'+f[1]+'</button>'}).join('')+'</div>'
   +'<div class="dv-acts" style="margin-bottom:10px;align-items:center"><button class="dv-bt sm" type="button" data-dv="hTodos">Seleccionar los '+l.length+' de la lista</button><button class="dv-bt sm" type="button" data-dv="hNada">Quitar selección</button><b style="font-size:14px">'+n+' seleccionado'+(n===1?'':'s')+'</b></div>'
   +'<div style="max-height:300px;overflow:auto;border:1px solid #dcdfec;border-radius:12px;background:#fff">'+l.map(function(x){var p=x.p;return '<label class="dv-ck" style="padding:8px 12px;border-bottom:1px solid #eef0f6"><input type="checkbox" data-hsel="'+x.i+'"'+(HSEL[x.i]?' checked':'')+'><span style="flex:1">'+esc(p.nombre)+' <small style="color:#5a5f78">· '+esc(p.casa)+'</small></span>'+etiq(p)+'</label>'}).join('')+(l.length?'':'<div class="dv-vac">No hay perfumes con ese filtro.</div>')+'</div></div>';
  h+='<div class="dv-card"><h3>Ofertas</h3><div class="dv-g">'+'<label class="dv-f"><span>Descuento (%)</span><input class="dv-in" id="dv-h-pct" type="number" min="1" max="90" placeholder="15"></label><label class="dv-f"><span>Termina el (opcional)</span><input class="dv-in" id="dv-h-hasta" type="date"></label></div><div class="dv-acts" style="margin-top:10px"><button class="dv-bt pr" type="button" data-dv="hOferta">Poner oferta a los seleccionados</button><button class="dv-bt" type="button" data-dv="hQuitaOferta">Quitar oferta</button></div></div>';
  h+='<div class="dv-card"><h3>Subir o bajar precios</h3><p>Usa un número positivo para subir (10 = +10%) o negativo para bajar (-10). Los precios quedan terminando en 0.</p><div class="dv-g"><label class="dv-f"><span>Cambio (%)</span><input class="dv-in" id="dv-h-aj" type="number" placeholder="10"></label><label class="dv-f"><span>Aplicar a</span><select class="dv-in" id="dv-h-donde"><option value="ambos">Decants y frasco completo</option><option value="dec">Solo decants</option><option value="full">Solo frasco completo</option></select></label></div><div class="dv-acts" style="margin-top:10px"><button class="dv-bt pr" type="button" data-dv="hPrecio">Cambiar precios</button></div></div>';
  h+='<div class="dv-card"><h3>Etiquetas y disponibilidad</h3><div class="dv-acts"><button class="dv-bt" type="button" data-dv="hNuevo">Marcar como Nuevo</button><button class="dv-bt" type="button" data-dv="hQuitaNuevo">Quitar Nuevo</button><button class="dv-bt" type="button" data-dv="hAgotar">Marcar agotados</button><button class="dv-bt" type="button" data-dv="hAgotarDec">Agotar solo decants (siguen visibles)</button><button class="dv-bt" type="button" data-dv="hDisp">Marcar disponibles</button><button class="dv-bt" type="button" data-dv="hCarr">Poner en el carrusel</button><button class="dv-bt" type="button" data-dv="hQuitaCarr">Quitar del carrusel</button></div></div>';
  h+='<div class="dv-card"><h3>Pasar a decants con los mismos precios</h3><p>Pon precios por tamaño y se aplican a todos los seleccionados (útil para pasar completos a decants).</p><div class="dv-ml">'+ML.map(function(m){return '<label class="dv-f"><span>'+m+' ml ($)</span><input class="dv-in" id="dv-h-d'+m+'" type="number" min="0"></label>'}).join('')+'</div><div class="dv-acts" style="margin-top:10px"><button class="dv-bt pr" type="button" data-dv="hDecants">Poner estos precios de decant</button></div></div>';
  return h;
}
function hAplicar(fn){var ks=Object.keys(HSEL);if(!ks.length){aviso('Primero elige perfumes en la lista',1);return}ks.forEach(function(k){var p=D.PERFUMES[+k];if(p)fn(p)});marcar();aviso('Listo en '+ks.length+' perfume'+(ks.length===1?'':'s')+'. Toca “Guardar y publicar”.');pintar()}
function r10e(x){return Math.max(10,Math.round(x/10)*10)}

/* ---- negocio ---- */
function vNeg(){
  var N=D.NEGOCIO,h='<div class="dv-card"><h3>Datos del negocio</h3><p>Nombre, WhatsApp y el saludo con el que llegan los pedidos.</p><div class="dv-g">';
  h+=campo('Nombre','G.nombre',N.nombre)+campo('Subtítulo','G.subtitulo',N.subtitulo)+campo('Etiqueta','G.etiqueta',N.etiqueta)
    +campo('Lada (52 = México)','G.lada',N.lada)+campo('WhatsApp (sin lada ni espacios)','G.whatsapp',N.whatsapp)
    +campo('Saludo del pedido por WhatsApp','G.saludoPedido',N.saludoPedido,{area:1,rows:2,w:1});
  h+='</div></div><div class="dv-card"><h3>Sección de decants</h3><div class="dv-g">'+campo('Título','G.decantsTitulo',N.decantsTitulo,{w:1})+campo('Texto','G.decantsTexto',N.decantsTexto,{area:1,w:1});
  (N.pasos||[]).forEach(function(ps,k){h+=campo('Paso '+(k+1)+' · título','G.pasos.'+k+'.0',ps[0])+campo('Paso '+(k+1)+' · texto','G.pasos.'+k+'.1',ps[1],{area:1,rows:2})});
  h+=campo('Ventajas (una por renglón)','L.ventajas',(N.ventajas||[]).join('\n'),{area:1,rows:4,w:1});
  h+='</div></div><div class="dv-card"><h3>Sección de perfumes completos</h3><div class="dv-g">'+campo('Título','G.completosTitulo',N.completosTitulo,{w:1})+campo('Texto','G.completosTexto',N.completosTexto,{area:1,w:1})
    +campo('Sellos (uno por renglón)','L.completosSellos',(N.completosSellos||[]).join('\n'),{area:1,rows:3})+campo('Aviso','G.completosAviso',N.completosAviso,{area:1,rows:3});
  return h+'</div></div>';
}
/* ---- envío, pagos, códigos ---- */
function vEnv(){
  var E=D.ENVIO,h='<div class="dv-card"><h3>Envío</h3><div class="dv-g">'+campo('Zona','E.zona',E.zona)+campo('Costo de envío ($)','E.costo',E.costo,{type:'number',min:0})+campo('Gratis desde ($)','E.gratisDesde',E.gratisDesde,{type:'number',min:0})+campo('Texto del envío','E.nota',E.nota,{area:1,rows:2,w:1})+'</div></div>';
  h+='<div class="dv-card"><h3>Promoción por monto</h3><p>Al superar el monto en decants, cada artículo extra lleva este descuento.</p><div class="dv-g">'+campo('Monto ($)','R.monto',D.PROMO.monto,{type:'number',min:0})+campo('Descuento (%)','R.descuento',D.PROMO.descuento,{type:'number',min:0})+'</div></div>';
  h+='<div class="dv-card"><h3>Códigos de descuento</h3><p>El cliente escribe el código en el carrito.</p>';
  Object.keys(D.CODIGOS).forEach(function(c,k){h+='<div class="dv-cod"><input class="dv-in" aria-label="Código" data-cod="'+k+'" value="'+esc(c)+'"><input class="dv-in p" type="number" min="0" max="100" aria-label="Porcentaje del código '+esc(c)+'" data-codp="'+k+'" value="'+esc(D.CODIGOS[c])+'"><span aria-hidden="true">%</span><button class="dv-bt sm rj" type="button" data-dv="quitaCod" data-k="'+k+'" aria-label="Quitar código '+esc(c)+'">Quitar</button></div>'});
  h+='<button class="dv-bt sm" type="button" data-dv="nuevoCod">+ Agregar código</button></div>';
  h+='<div class="dv-card"><h3>Formas de pago</h3><div class="dv-g">'+campo('Una por renglón','L.PAGOS',D.PAGOS.join('\n'),{area:1,rows:3,w:1})+'</div></div>';
  return h;
}
/* ---- publicar ---- */
function vPub(){
  if(NUBE)return '<div class="dv-card"><h3>Guardar y publicar</h3><p>Tus cambios se guardan en la nube del sitio. En cuanto tocas “Guardar y publicar”, cualquier persona que abra o recargue la página ya ve la versión nueva, en cualquier celular o computadora.</p><div class="dv-acts"><button class="dv-bt pr" type="button" data-dv="guardar">Guardar y publicar</button></div></div>'
   +'<div class="dv-card"><h3>Respaldo</h3><p>Cada vez que guardas, la versión anterior queda respaldada en la nube. Además puedes descargar una copia a tu equipo.</p><div class="dv-acts"><button class="dv-bt" type="button" data-dv="bajaResp">Descargar respaldo (.json)</button><label class="dv-bt" style="cursor:pointer">Cargar respaldo<input type="file" accept=".json,application/json" data-resp style="position:absolute;width:1px;height:1px;opacity:0"></label><button class="dv-bt" type="button" data-dv="bajaProd">Descargar productos.js</button><button class="dv-bt" type="button" data-dv="bajaNot">Descargar notas.js</button></div></div>'
   +'<div class="dv-card"><h3>Versiones anteriores</h3><p>Cada vez que guardas, la versión de antes se queda guardada. Si algo salió mal, regresa a una de ellas.</p>'+(VERS===undefined?'<button class="dv-bt" type="button" data-dv="verVer">Ver versiones guardadas</button>':VERS===null?'<div class="dv-vac">Cargando…</div>':(VERS.length?VERS.map(function(k){return '<div class="dv-cod"><span style="flex:1">'+esc(new Date(k.slice(9)).toLocaleString('es-MX'))+'</span><button class="dv-bt sm" type="button" data-dv="restVer" data-k="'+esc(k)+'">Regresar a esta</button></div>'}).join(''):'<div class="dv-vac">Todavía no hay versiones anteriores.</div>'))+'</div>'
   +'<div class="dv-card"><h3>Volver al original</h3><p>Quita lo guardado en la nube y la página vuelve a mostrar los archivos productos.js y notas.js originales. Lo actual queda respaldado.</p><div class="dv-acts"><button class="dv-bt rj" type="button" data-dv="original">Volver al catálogo original</button></div></div>'
   +claveCard();
  return '<div class="dv-card"><h3>1. Guardar en este navegador</h3><p>“Guardar y ver en la página” aplica tus cambios al instante, pero solo en este navegador. Tus clientes todavía no los ven.</p><div class="dv-acts"><button class="dv-bt pr" type="button" data-dv="guardar">Guardar y ver en la página</button></div></div>'
   +'<div class="dv-card"><h3>2. Publicar para todos</h3><p>Descarga estos dos archivos y reemplaza los que están en la carpeta del sitio (junto a computadora.html). Al subir la carpeta a Netlify, todos verán los cambios. Si la descarga no funciona aquí, usa “Copiar” y pégalo en el archivo.</p><div class="dv-acts"><button class="dv-bt pr" type="button" data-dv="bajaProd">Descargar productos.js</button><button class="dv-bt" type="button" data-dv="bajaNot">Descargar notas.js</button><button class="dv-bt" type="button" data-dv="copProd">Copiar productos.js</button><button class="dv-bt" type="button" data-dv="copNot">Copiar notas.js</button></div></div>'
   +'<div class="dv-card"><h3>Respaldo</h3><p>Guarda todo el catálogo en un archivo para pasarlo a otro equipo o recuperarlo después.</p><div class="dv-acts"><button class="dv-bt" type="button" data-dv="bajaResp">Descargar respaldo (.json)</button><label class="dv-bt" style="cursor:pointer">Cargar respaldo<input type="file" accept=".json,application/json" data-resp style="position:absolute;width:1px;height:1px;opacity:0"></label></div></div>'
   +'<div class="dv-card"><h3>Volver al original</h3><p>Borra los cambios guardados en este navegador y muestra el catálogo tal como viene en los archivos.</p><div class="dv-acts"><button class="dv-bt rj" type="button" data-dv="original">Borrar cambios guardados</button></div></div>'
   +claveCard();
}
function claveCard(){
  return '<div class="dv-card"><h3>Contraseña</h3><p>'+(NUBE?'La nueva contraseña se guarda en la nube y sirve en cualquier equipo.':'La nueva contraseña se guarda en este navegador.')+'</p><form class="dv-g" data-clave><label class="dv-f"><span>Nueva contraseña</span><input class="dv-in" type="password" id="dv-c1" autocomplete="new-password" minlength="4" required></label><label class="dv-f"><span>Repítela</span><input class="dv-in" type="password" id="dv-c2" autocomplete="new-password" required></label><div class="dv-f" style="justify-content:flex-end"><button class="dv-bt" type="submit">Cambiar contraseña</button></div></form><div class="dv-acts" style="margin-top:12px"><button class="dv-bt" type="button" data-dv="logout">Cerrar sesión de desarrollador</button></div></div>';
}

/* ---------- eventos ---------- */
function setPath(path,raw,el){
  var a=path.split('.'),t=a[0];
  if(t==='P'){var i=+a[1],p=D.PERFUMES[i],f=a[2];
    if(f==='decants'){p.decants=p.decants||{};var v=num(raw);if(v===null)delete p.decants[a[3]];else p.decants[a[3]]=v}
    else if(f==='destacado'||f==='nuevo'){p[f]=el.checked}
    else if(f==='agotado'){p.agotado=el.checked;setTimeout(pintar,0)}
    else if(f==='agotadoDec'){p.agotadoDec=el.checked}
    else if(f==='ag'){var key=a[3]==='full'?'full':Number(a[3]);p.agotadoMl=(p.agotadoMl||[]).filter(function(x){return x!==key});if(el.checked)p.agotadoMl.push(key)}
    else if(f==='oferta'){p.oferta=p.oferta||{};if(a[3]==='pct'){var pc=num(raw);if(pc===null||pc<=0)delete p.oferta.pct;else p.oferta.pct=Math.min(90,pc)}else p.oferta.hasta=raw;if(!p.oferta.pct&&!p.oferta.hasta)delete p.oferta}
    else if(f==='portada'){var k=D.PORTADA_PERFUMES.indexOf(p.nombre);if(el.checked&&k<0)D.PORTADA_PERFUMES.push(p.nombre);if(!el.checked&&k>-1)D.PORTADA_PERFUMES.splice(k,1)}
    else if(f==='consultar'){p.completo=el.checked?'consultar':0;var c=document.querySelector('[data-p="P.'+i+'.completo"]');if(c)c.value=''}
    else if(f==='completo'){var n=num(raw);p.completo=n===null?0:n;var cc=document.querySelector('[data-p="P.'+i+'.consultar"]');if(cc)cc.checked=false}
    else if(f==='nombre'){var old=p.nombre,kk=D.PORTADA_PERFUMES.indexOf(old);p.nombre=raw;if(kk>-1)D.PORTADA_PERFUMES[kk]=raw}
    else if(f==='foto'||f==='foto2'){if(raw!=='(foto subida desde aquí)')p[f]=raw.trim()}
    else if(f==='categoria'||f==='para'){if(raw)p[f]=raw;else delete p[f]}
    else p[f]=raw;
  }
  else if(t==='N'){var pn=D.PERFUMES[+a[1]];pn.notas=pn.notas||{};var key=a[2];if(key==='proyeccion'||key==='duracion'){var nv=num(raw);if(nv===null)delete pn.notas[key];else pn.notas[key]=nv}else pn.notas[key]=raw}
  else if(t==='G'){if(a[1]==='pasos')D.NEGOCIO.pasos[+a[2]][+a[3]]=raw;else D.NEGOCIO[a[1]]=(el&&el.type==='checkbox')?el.checked:raw}
  else if(t==='L'){var lst=raw.split('\n').map(function(x){return x.trim()}).filter(Boolean);if(a[1]==='PAGOS')D.PAGOS=lst;else D.NEGOCIO[a[1]]=lst}
  else if(t==='E'){D.ENVIO[a[1]]=(a[1]==='costo'||a[1]==='gratisDesde')?(num(raw)||0):raw}
  else if(t==='V'){var ev=D.NEGOCIO.evento=D.NEGOCIO.evento||{};if(a[1]==='activo')ev.activo=el.checked;else if(a[1]==='pct'){var vp=num(raw);ev.pct=vp?Math.min(90,vp):0}else ev[a[1]]=raw}
  else if(t==='R'){D.PROMO[a[1]]=num(raw)||0}
  marcar();
}
function entrada(e){
  var el=e.target;
  if(el.hasAttribute('data-dv-q')){filtro=el.value;var pos=el.selectionStart;pintar();var q=$('[data-dv-q]');if(q){q.focus();try{q.setSelectionRange(pos,pos)}catch(_){}}return}
  if(el.dataset.p&&el.type!=='checkbox'&&el.tagName!=='SELECT')setPath(el.dataset.p,el.value,el);
  if(el.dataset.cod!=null||el.dataset.codp!=null)leerCodigos();
  if(el.dataset.tam!=null){var tk=+el.dataset.tam,tv=num(el.value),tt=D.TAMANOS[tk];if(tt&&tv!==null){if(el.dataset.tf==='ml')tt.ml=tv;else tt.atom[el.dataset.tf==='a0'?0:1]=tv;marcar()}}
  if(el.hasAttribute('data-dv-hq')){hQ=el.value;var ps=el.selectionStart;pintar();var hq=$('[data-dv-hq]');if(hq){hq.focus();try{hq.setSelectionRange(ps,ps)}catch(_){}}}
}
function cambio(e){
  var el=e.target;
  if(el.dataset.p&&(el.type==='checkbox'||el.tagName==='SELECT'||el.type==='color')){setPath(el.dataset.p,el.value,el);if(el.type==='checkbox'&&/^P\.\d+\.(destacado|portada|nuevo|agotado|ag\.)/.test(el.dataset.p)){var r=$('#dv-it-'+el.dataset.p.split('.')[1]+' .tx b');if(r)refrescaFila(+el.dataset.p.split('.')[1])}}
  if(el.dataset.p&&/^P\.\d+\.(nombre|casa|oferta\.pct|oferta\.hasta)$/.test(el.dataset.p))refrescaFila(+el.dataset.p.split('.')[1]);
  if(el.dataset.hsel!=null){if(el.checked)HSEL[el.dataset.hsel]=1;else delete HSEL[el.dataset.hsel];var bb=document.querySelector('[data-dv="hTodos"]');if(bb&&bb.nextElementSibling&&bb.nextElementSibling.nextElementSibling){var nn=Object.keys(HSEL).length;bb.nextElementSibling.nextElementSibling.textContent=nn+' seleccionado'+(nn===1?'':'s')}}
  if(el.dataset.pedEstado){var pe=el.dataset.pedEstado,nv=el.value;api('pedidoEstado',{id:pe,estado:nv}).then(function(){(PED||[]).forEach(function(x){if(x.id===pe)x.estado=nv});pintar();aviso('Pedido marcado como '+nv)},errNube)}
  if(el.dataset.foto!=null&&el.files&&el.files[0])subirFoto(+el.dataset.foto,el.files[0]);
  if(el.dataset.foto2!=null&&el.files&&el.files[0])subirFoto(+el.dataset.foto2,el.files[0],'foto2');
  if(el.hasAttribute('data-resp')&&el.files&&el.files[0])cargarResp(el.files[0]);
}
function etiq(p){var port=D.PORTADA_PERFUMES.indexOf(p.nombre)>-1,ag=(p.agotadoMl||[]).length;return (p.agotadoDec&&!p.agotado?'<span class="dv-tag ag">Decants agotados</span>':'')+(p.nuevo?'<span class="dv-tag nv">Nuevo</span>':'')+(p.oferta&&p.oferta.pct?'<span class="dv-tag of">−'+p.oferta.pct+'%</span>':'')+(p.agotado?'<span class="dv-tag ag">Agotado</span>':ag?'<span class="dv-tag ag">'+ag+' agotado'+(ag>1?'s':'')+'</span>':'')+(p.destacado?'<span class="dv-tag">Carrusel</span>':'')+(port?'<span class="dv-tag">Portada</span>':'')}
function refrescaFila(i){var p=D.PERFUMES[i],b=$('#dv-it-'+i+' .tx');if(!b)return;b.innerHTML='<b>'+esc(p.nombre||'(sin nombre)')+etiq(p)+'</b><small>'+esc(p.casa||'')+' · '+esc(resumen(p))+'</small>'}
function leerCodigos(){var o={};document.querySelectorAll('[data-cod]').forEach(function(inp){var k=inp.dataset.cod,c=inp.value.trim(),p=document.querySelector('[data-codp="'+k+'"]');if(c)o[c]=num(p&&p.value)||0});D.CODIGOS=o;marcar()}
function subirFoto(i,file,campoF){campoF=campoF||'foto';
  var r=new FileReader();r.onload=function(){var im=new Image();im.onload=function(){
    var s=Math.min(1,700/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);
    c.getContext('2d').drawImage(im,0,0,c.width,c.height);var u=c.toDataURL('image/webp',.85);if(u.indexOf('data:image/webp')!==0)u=c.toDataURL('image/jpeg',.85);
    if(NUBE){aviso('Subiendo foto…');api('foto',{imagen:u}).then(function(j){D.PERFUMES[i][campoF]=j.url;marcar();pintar();aviso('Foto subida. Guarda para publicarla.')},errNube);return}
    D.PERFUMES[i][campoF]=u;marcar();pintar();aviso('Foto lista. Guarda para verla en la página.')};im.onerror=function(){aviso('Esa imagen no se pudo abrir',1)};im.src=r.result};
  r.readAsDataURL(file);
}
function cargarResp(file){
  var r=new FileReader();r.onload=function(){try{var g=JSON.parse(r.result);if(g.v!==1||!Array.isArray(g.PERFUMES))throw 0;
    if(NUBE){aviso('Subiendo respaldo…');api('guardar',{datos:g}).then(function(){ss('astrove-dev-reabrir','1');location.reload()},errNube);return}
    if(!ls(KEY,JSON.stringify(g)))throw 1;aviso('Respaldo cargado');ss(KSES,'1');ss('astrove-dev-reabrir','1');setTimeout(function(){location.reload()},500)}catch(e){aviso(e===1?'No hay espacio para guardar el respaldo':'Ese archivo no es un respaldo válido',1)}};
  r.readAsText(file);
}
function guardar(){
  var g=armar(),txt=JSON.stringify(g);
  if(NUBE){var bs=document.querySelectorAll('[data-dv="guardar"]');bs.forEach(function(b){b.disabled=true});aviso('Guardando en la nube…');
    api('guardar',{datos:g}).then(function(){sucio=false;ss('astrove-dev-reabrir','1');aviso('Publicado. Recargando…');setTimeout(function(){location.reload()},400)},function(e){bs.forEach(function(b){b.disabled=false});errNube(e)});return}
  if(!ls(KEY,txt)){aviso('No se pudo guardar: el navegador se quedó sin espacio. Usa rutas de foto en vez de subir fotos.',1);return}
  sucio=false;ss('astrove-dev-reabrir','1');aviso('Guardado. Recargando…');setTimeout(function(){location.reload()},400);
}
var PED=null,pedF='activos',pedCargando=false,VERS;
function cargarPedidos(){if(!NUBE||pedCargando)return;pedCargando=true;api('pedidos').then(function(j){PED=j.pedidos||[];pedCargando=false;if(tab==='ped')pintar()},function(e){pedCargando=false;PED=PED||[];errNube(e);if(tab==='ped')pintar()})}
function pesos(n){return '$'+Number(n||0).toLocaleString('es-MX')}
function vPed(){
  if(!NUBE)return '<div class="dv-card"><h3>Pedidos</h3><p>Los pedidos se registran cuando la tienda está publicada en Netlify con la nube. Aquí, en la vista previa, no se guardan.</p></div>';
  if(PED===null){cargarPedidos();return '<div class="dv-vac">Cargando pedidos…</div>'}
  var cnt={nuevo:0,confirmado:0,entregado:0,cancelado:0},venta=0;PED.forEach(function(x){cnt[x.estado]=(cnt[x.estado]||0)+1;if(x.estado==='confirmado'||x.estado==='entregado')venta+=x.total||0});
  var F=[['activos','Por atender'],['todos','Todos'],['nuevo','Nuevos'],['confirmado','Confirmados'],['entregado','Entregados'],['cancelado','Cancelados']];
  var l=PED.filter(function(x){return pedF==='todos'||(pedF==='activos'?(x.estado==='nuevo'||x.estado==='confirmado'):x.estado===pedF)});
  var h='<div class="dv-kpi"><div><small>Nuevos</small><b>'+cnt.nuevo+'</b></div><div><small>Confirmados</small><b>'+cnt.confirmado+'</b></div><div><small>Entregados</small><b>'+cnt.entregado+'</b></div><div><small>Vendido (confirmados + entregados)</small><b>'+pesos(venta)+'</b></div></div>';
  h+='<div class="dv-bar" style="align-items:center">'+F.map(function(f){return '<button class="dv-bt sm'+(pedF===f[0]?' pr':'')+'" type="button" data-dv="pedF" data-f="'+f[0]+'" aria-pressed="'+(pedF===f[0])+'">'+f[1]+'</button>'}).join('')+'<button class="dv-bt sm" type="button" data-dv="pedCSV" style="margin-left:auto">Descargar en Excel (CSV)</button><button class="dv-bt sm" type="button" data-dv="pedRec">Actualizar</button></div>';
  h+='<p style="margin:0 0 12px;font-size:13px;color:#4a4f66">Un pedido aparece aquí cuando el cliente toca “Pedir por WhatsApp”. Márcalo como confirmado cuando te escriba y pague.</p>';
  if(!l.length)return h+'<div class="dv-vac">No hay pedidos en esta vista.</div>';
  return h+l.map(function(x){var c=x.cliente||{},f=new Date(x.fecha),tel=String(c.tel||'').replace(/\D/g,'');
    return '<div class="dv-pd"><div class="dv-pd-h"><b>Pedido #'+esc(x.id.slice(-6).toUpperCase())+'</b><span class="dv-est '+esc(x.estado)+'">'+esc(x.estado)+'</span><small>'+f.toLocaleDateString('es-MX',{day:'numeric',month:'short'})+' · '+f.toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit'})+'</small>'
      +'<label style="margin-left:auto;display:flex;align-items:center;gap:6px;font-size:12px;color:#3d4260">Estado<select class="dv-in" data-ped-estado="'+esc(x.id)+'">'+['nuevo','confirmado','entregado','cancelado'].map(function(e){return '<option value="'+e+'"'+(e===x.estado?' selected':'')+'>'+e.charAt(0).toUpperCase()+e.slice(1)+'</option>'}).join('')+'</select></label></div>'
      +'<ul>'+(x.items||[]).map(function(it){return '<li>'+esc(it.casa)+' '+esc(it.nombre)+' — '+esc(it.tam)+' x'+it.q+' ('+pesos(it.precio*it.q)+')</li>'}).join('')+'</ul>'
      +'<div class="tt"><span>Subtotal '+pesos(x.subtotal)+'</span>'+(x.promo?'<span>Promo −'+pesos(x.promo)+'</span>':'')+(x.codDesc?'<span>Código '+esc(x.codigo)+' −'+pesos(x.codDesc)+'</span>':'')+'<span>Envío '+(x.tipoEnvio==='directo'?'directo':(x.envio?pesos(x.envio):'gratis'))+'</span><span>Pago: '+esc(x.pago)+'</span><b>Total '+pesos(x.total)+'</b></div>'
      +(c.nom?'<div class="cl"><b>'+esc(c.nom)+'</b> · Tel. '+esc(c.tel)+'<br>'+esc(c.dir)+(c.int?' '+esc(c.int):'')+', '+esc(c.col)+', CP '+esc(c.cp)+', '+esc(c.mun)+(c.ref?'<br>Ref: '+esc(c.ref):'')+'</div>':'<div class="cl">Envío directo: el cliente se coordina por WhatsApp.</div>')
      +'<div class="dv-acts">'+(tel?'<a class="dv-bt sm" href="https://wa.me/'+esc((B.NEGOCIO.lada||'52')+tel)+'" target="_blank" rel="noopener">Escribirle por WhatsApp</a>':'')+'<button class="dv-bt sm rj" type="button" data-dv="pedBorrar" data-id="'+esc(x.id)+'">Borrar</button></div></div>'}).join('');
}
var confirmaOriginal=0;
function clic(e){
  var o=document.getElementById('dv');if(e.target===o){salirPanel();return}
  var b=e.target.closest('[data-dv]');if(!b)return;var a=b.dataset.dv,i=+b.dataset.i;
  if(a==='salir')salirPanel();
  else if(a==='tab'){tab=b.dataset.t;$('#dv-bd').scrollTop=0;pintar()}
  else if(a==='editar'){abierto=abierto===i?-1:i;pintar();if(abierto===i){var it=$('#dv-it-'+i);if(it)it.scrollIntoView({block:'nearest'})}}
  else if(a==='sube'||a==='baja'){var j=a==='sube'?i-1:i+1;if(j<0||j>=D.PERFUMES.length)return;var t=D.PERFUMES[i];D.PERFUMES[i]=D.PERFUMES[j];D.PERFUMES[j]=t;if(abierto===i)abierto=j;else if(abierto===j)abierto=i;marcar();pintar()}
  else if(a==='nuevo'){D.PERFUMES.unshift({nombre:'Nuevo perfume',casa:'',foto:'',decants:{},completo:'consultar',color:'#1f4fbf',notas:{}});abierto=0;filtro='';marcar();pintar();$('#dv-bd').scrollTop=0;var f=document.querySelector('[data-p="P.0.nombre"]');if(f){f.focus();f.select()}}
  else if(a==='duplicar'){var c=copia(D.PERFUMES[i]);c.nombre+=' (copia)';c.destacado=false;D.PERFUMES.splice(i+1,0,c);abierto=i+1;marcar();pintar()}
  else if(a==='borrar'){var p=D.PERFUMES[i];if(!window.confirm('¿Eliminar "'+p.nombre+'" del catálogo?'))return;var k=D.PORTADA_PERFUMES.indexOf(p.nombre);if(k>-1)D.PORTADA_PERFUMES.splice(k,1);D.PERFUMES.splice(i,1);abierto=-1;marcar();pintar()}
  else if(a==='nuevoCod'){leerCodigos();var n='CODIGO'+(Object.keys(D.CODIGOS).length+1);D.CODIGOS[n]=10;marcar();pintar()}
  else if(a==='quitaCod'){var ks=Object.keys(D.CODIGOS);delete D.CODIGOS[ks[+b.dataset.k]];marcar();pintar()}
  else if(a==='guardar')guardar();
  else if(a==='pedF'){pedF=b.dataset.f;pintar()}
  else if(a==='pedRec'){PED=null;pintar()}
  else if(a==='pedCSV'){var cs=function(v){v=String(v==null?'':v);return /[",\n;]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};var filas=[['Fecha','Pedido','Estado','Cliente','Teléfono','Dirección','Productos','Subtotal','Descuentos','Envío','Total','Pago']].concat((PED||[]).map(function(x){var c=x.cliente||{};return [new Date(x.fecha).toLocaleString('es-MX'),x.id.slice(-6).toUpperCase(),x.estado,c.nom||'Envío directo',c.tel||'',[c.dir,c.int,c.col,c.cp,c.mun].filter(Boolean).join(', '),(x.items||[]).map(function(it){return it.nombre+' '+it.tam+' x'+it.q}).join(' | '),x.subtotal,(x.promo||0)+(x.codDesc||0),x.envio,x.total,x.pago]}));descargar('pedidos-astrove.csv','\ufeff'+filas.map(function(r){return r.map(cs).join(',')}).join('\n'),'text/csv;charset=utf-8')}
  else if(a==='hF'){hF=b.dataset.f;pintar()}
  else if(a==='hTodos'){hLista().forEach(function(x){HSEL[x.i]=1});pintar()}
  else if(a==='hNada'){HSEL={};pintar()}
  else if(a==='hOferta'){var hp=num(($('#dv-h-pct')||{}).value),hh=($('#dv-h-hasta')||{}).value||'';if(!hp||hp<=0){aviso('Escribe el porcentaje de la oferta',1);return}hAplicar(function(p){p.oferta={pct:Math.min(90,hp),hasta:hh}})}
  else if(a==='hQuitaOferta')hAplicar(function(p){delete p.oferta});
  else if(a==='hPrecio'){var aj=num(($('#dv-h-aj')||{}).value),dn=($('#dv-h-donde')||{}).value||'ambos';if(!aj){aviso('Escribe cuánto subir o bajar (%)',1);return}hAplicar(function(p){if(dn!=='full'&&p.decants)Object.keys(p.decants).forEach(function(m){var v=Number(p.decants[m]);if(v>0)p.decants[m]=r10e(v*(100+aj)/100)});if(dn!=='dec'&&Number(p.completo)>0)p.completo=r10e(Number(p.completo)*(100+aj)/100)})}
  else if(a==='hNuevo')hAplicar(function(p){p.nuevo=true});
  else if(a==='hQuitaNuevo')hAplicar(function(p){p.nuevo=false});
  else if(a==='hAgotar')hAplicar(function(p){p.agotado=true});
  else if(a==='hAgotarDec')hAplicar(function(p){p.agotadoDec=true});
  else if(a==='hDisp')hAplicar(function(p){p.agotado=false;p.agotadoDec=false;p.agotadoMl=[]});
  else if(a==='hCarr')hAplicar(function(p){p.destacado=true});
  else if(a==='hQuitaCarr')hAplicar(function(p){p.destacado=false});
  else if(a==='hDecants'){var dd={},dn2=0;ML.forEach(function(m){var v=num(($('#dv-h-d'+m)||{}).value);if(v!==null&&v>0){dd[m]=v;dn2++}});if(!dn2){aviso('Pon al menos un precio',1);return}hAplicar(function(p){p.decants=JSON.parse(JSON.stringify(dd))})}
  else if(a==='nuevoTam'){var ult=D.TAMANOS[D.TAMANOS.length-1]||{ml:5,atom:[80,100]};D.TAMANOS.push({ml:ult.ml*2,atom:[ult.atom[0]*2,ult.atom[1]*2]});marcar();pintar()}
  else if(a==='quitaTam'){if(D.TAMANOS.length<2){aviso('Debe quedar al menos un tamaño',1);return}D.TAMANOS.splice(+b.dataset.k,1);marcar();pintar()}
  else if(a==='verVer'){VERS=null;pintar();api('respaldos').then(function(j){VERS=j.respaldos||[];pintar()},function(e){VERS=[];errNube(e);pintar()})}
  else if(a==='restVer'){var kv=b.dataset.k;if(!window.confirm('¿Regresar el catálogo a la versión del '+new Date(kv.slice(9)).toLocaleString('es-MX')+'? Lo de ahora queda respaldado.'))return;api('restaurar',{key:kv}).then(function(){sucio=false;ss('astrove-dev-reabrir','1');location.reload()},errNube)}
  else if(a==='pedBorrar'){var pid=b.dataset.id;if(!window.confirm('¿Borrar este pedido de la lista?'))return;api('pedidoBorrar',{id:pid}).then(function(){PED=(PED||[]).filter(function(x){return x.id!==pid});pintar();aviso('Pedido borrado')},errNube)}
  else if(a==='descartarSesion'){cargarEstado();abierto=-1;pintar();aviso('Cambios de esta sesión deshechos')}
  else if(a==='bajaProd')descargar('productos.js',productosJS(armar()));
  else if(a==='bajaNot')descargar('notas.js',notasJS(armar()));
  else if(a==='copProd')copiar(productosJS(armar()),'productos.js');
  else if(a==='copNot')copiar(notasJS(armar()),'notas.js');
  else if(a==='bajaResp')descargar('respaldo-catalogo-'+new Date().toISOString().slice(0,10)+'.json',JSON.stringify(armar(),null,2),'application/json');
  else if(a==='original'){if(!confirmaOriginal){confirmaOriginal=1;b.textContent='¿Seguro? Toca otra vez';setTimeout(function(){confirmaOriginal=0;if(b.isConnected)b.textContent='Borrar cambios guardados'},4000);return}if(NUBE){api('borrar').then(function(){sucio=false;ss('astrove-dev-reabrir','1');location.reload()},errNube);return}ls(KEY,null);sucio=false;ss('astrove-dev-reabrir','1');aviso('Listo, volviendo al original…');setTimeout(function(){location.reload()},400)}
  else if(a==='logout'){ss(KSES,null);ss('astrove-dev-c',null);quitarEdicion();sucio=false;cerrar();aviso('Sesión cerrada')}
}
document.addEventListener('submit',function(e){
  var f=e.target;if(!f.hasAttribute||!f.hasAttribute('data-clave'))return;e.preventDefault();
  var a=$('#dv-c1').value,b=$('#dv-c2').value;if(a.length<4){aviso('Usa al menos 4 caracteres',1);return}if(a!==b){aviso('Las contraseñas no coinciden',1);return}
  if(NUBE){api('clave',{nueva:a}).then(function(){ss('astrove-dev-c',a);aviso('Contraseña cambiada');f.reset()},errNube);return}
  sha(a).then(function(h){if(ls(KCLAVE,h)){aviso('Contraseña cambiada');f.reset()}else aviso('No se pudo guardar la contraseña',1)});
});


/* ---------- botones de edición directo sobre la tienda ---------- */
var css2=''
+'.dvq{position:absolute;top:8px;right:8px;z-index:6;display:flex;flex-direction:column;align-items:flex-end;gap:4px;font:12px/1 -apple-system,BlinkMacSystemFont,"Inter","Segoe UI",Roboto,sans-serif}'
+'.dvq button{display:inline-flex;align-items:center;gap:5px;padding:6px 10px;border-radius:999px;border:1px solid rgba(20,23,41,.25);background:rgba(255,255,255,.94);color:#141729;font:inherit;font-weight:600;cursor:pointer;box-shadow:0 4px 12px -6px rgba(20,23,41,.45);white-space:nowrap}'
+'.dvq button:hover{background:#141729;color:#fff}.dvq button.of{background:#1f4fbf;color:#fff;border-color:#1f4fbf}.dvq button.ag{background:#fbe3e0;color:#8a2418;border-color:#e2b4ae}.dvq button.pd{background:#6a3fc4;color:#fff;border-color:#6a3fc4}'
+'#dv-barra{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:9000;display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:center;max-width:calc(100vw - 24px);padding:8px 10px;border-radius:16px;background:#141729;color:#fff;box-shadow:0 12px 32px rgba(0,0,0,.35);font:13px -apple-system,BlinkMacSystemFont,"Inter","Segoe UI",Roboto,sans-serif}'
+'#dv-barra span{padding:0 6px;color:#c9cdf0}#dv-barra button{height:36px;padding:0 14px;border-radius:10px;border:1px solid rgba(255,255,255,.3);background:transparent;color:#fff;font:inherit;cursor:pointer}#dv-barra button.pr{background:#1f4fbf;border-color:#1f4fbf}'
+'.dv-q{width:min(420px,calc(100vw - 32px));background:#fff;border-radius:18px;padding:22px;box-shadow:0 20px 60px rgba(0,0,0,.35);display:flex;flex-direction:column;gap:12px}.dv-q h2{margin:0!important;font-size:18px!important}.dv-q p{margin:0;font-size:13px;color:#4a4f66}'
+'.dv-q .row2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.dv-q .ml{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}';
var st2=document.createElement('style');st2.textContent=css2;document.head.appendChild(st2);

var enEdicion=false,raf=0;
function edicion(){enEdicion=true;barra();ponerBotones()}
function quitarEdicion(){enEdicion=false;var b=document.getElementById('dv-barra');if(b)b.remove();document.querySelectorAll('.dvq').forEach(function(x){x.remove()})}
function barra(){if(document.getElementById('dv-barra'))return;var d=document.createElement('div');d.id='dv-barra';d.setAttribute('role','toolbar');d.setAttribute('aria-label','Edición del catálogo');
 d.innerHTML='<span>Modo edición</span><button type="button" class="pr" data-dvb="nuevo">+ Agregar perfume</button><button type="button" data-dvb="evento">Evento / Black Friday</button><button type="button" data-dvb="panel">Abrir panel</button><button type="button" data-dvb="salir">Salir</button>';document.body.appendChild(d)}
function infoP(i){return (window.__DEV_BASE.PERFUMES||[])[i]}
function tieneDec(p){return p&&p.decants&&Object.keys(p.decants).some(function(k){return p.decants[k]!==''&&p.decants[k]!=null})}
function ponerBotones(){if(!enEdicion)return;
 document.querySelectorAll('#view .card').forEach(function(c){
  var el=c.hasAttribute('data-i')?c:c.querySelector('[data-i]');if(!el)return;var i=+el.dataset.i,p=infoP(i);if(!p)return;
  var ph=c.querySelector('.ph')||c;var ya=ph.querySelector('.dvq');if(ya&&+ya.dataset.i===i)return;if(ya)ya.remove();
  var of=p.oferta&&+p.oferta.pct>0,ag=p.agotado||p.agotadoDec||(p.agotadoMl||[]).length;
  var q=document.createElement('div');q.className='dvq';q.dataset.i=i;
  q.innerHTML='<button type="button" data-dvq="editar">Editar</button><button type="button" data-dvq="oferta"'+(of?' class="of"':'')+'>'+(of?'Oferta −'+p.oferta.pct+'%':'Poner oferta')+'</button><button type="button" data-dvq="agotado"'+(ag?' class="ag"':'')+'>'+(p.agotado?'Agotado':p.agotadoDec?'Decants agotados':ag?'Agotado parcial':'Agotar')+'</button>'+(tieneDec(p)&&!p.agotado?'<button type="button" data-dvq="agdec"'+(p.agotadoDec?' class="ag"':'')+'>'+(p.agotadoDec?'Volver a poner decants':'Solo agotar decants')+'</button>':'')+(tieneDec(p)?'':'<button type="button" class="pd" data-dvq="decant">Pasar a decants</button>');
  if(getComputedStyle(ph).position==='static')ph.style.position='relative';ph.appendChild(q)})}
var vw2=document.getElementById('view');
if(vw2)new MutationObserver(function(){if(!enEdicion||raf)return;raf=requestAnimationFrame(function(){raf=0;ponerBotones()})}).observe(vw2,{childList:true,subtree:true});

// clics de los botones: se atrapan antes que la tienda para que no abra la ficha
document.addEventListener('click',function(e){
 var b=e.target.closest&&e.target.closest('.dvq button,#dv-barra button');if(!b)return;
 e.preventDefault();e.stopPropagation();
 if(b.dataset.dvb==='nuevo'){tab='perf';abrirPanel();var n=document.querySelector('[data-dv="nuevo"]');if(n)n.click();return}
 if(b.dataset.dvb==='panel'){abrirPanel();return}
 if(b.dataset.dvb==='evento'){tab='her';abrirPanel();return}
 if(b.dataset.dvb==='salir'){ss(KSES,null);ss('astrove-dev-c',null);quitarEdicion();aviso('Saliste del modo edición');return}
 var i=+b.closest('.dvq').dataset.i,a=b.dataset.dvq;
 if(a==='editar'){tab='perf';abrirPanel();abierto=i;filtro='';pintar();var it=document.getElementById('dv-it-'+i);if(it)it.scrollIntoView({block:'start'});return}
 if(a==='agdec'){cargarEstado();var pp=D.PERFUMES[i];pp.agotadoDec=!pp.agotadoDec;guardarYa();return}
 if(a==='oferta')qOferta(i);else if(a==='agotado')qAgotado(i);else if(a==='decant')qDecant(i);
},true);

function modal(html,alGuardar){cerrar();var o=document.createElement('div');o.className='dv';o.id='dv';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');
 o.innerHTML='<form class="dv-q" autocomplete="off">'+html+'<div class="dv-acts" style="margin-top:4px"><button class="dv-bt pr" type="submit">Guardar y publicar</button><button class="dv-bt" type="button" data-q="cancel">Cancelar</button></div></form>';
 document.body.appendChild(o);var f=$('form',o),pr=f.querySelector('input:not([type=checkbox])');if(pr)pr.focus();
 o.addEventListener('click',function(e){if(e.target===o||e.target.closest('[data-q="cancel"]'))cerrar();var x=e.target.closest('[data-q="quitar"]');if(x){e.preventDefault();alGuardar(f,true)}});
 f.addEventListener('submit',function(e){e.preventDefault();alGuardar(f,false)})}
function guardarYa(){abierto=-1;sucio=true;guardar()}
function nombreP(i){return esc(D.PERFUMES[i].nombre)}

function qOferta(i){cargarEstado();var p=D.PERFUMES[i],of=p.oferta||{};
 modal('<h2>Oferta · '+nombreP(i)+'</h2><p>La tienda baja los precios sola, tacha el precio anterior y pone la etiqueta de descuento arriba de la foto.</p><div class="row2"><label class="dv-f"><span>Descuento (%)</span><input class="dv-in" name="pct" type="number" min="1" max="90" required value="'+esc(of.pct||'')+'"></label><label class="dv-f"><span>Termina el (opcional)</span><input class="dv-in" name="hasta" type="date" value="'+esc(of.hasta||'')+'"></label></div>'+(of.pct?'<button class="dv-bt rj" type="button" data-q="quitar" style="align-self:flex-start">Quitar oferta</button>':''),
 function(f,quitar){if(quitar){delete p.oferta}else{var v=num(f.pct.value);if(!v||v<=0){aviso('Escribe el porcentaje',1);return}p.oferta={pct:Math.min(90,v),hasta:f.hasta.value||''}}guardarYa()})}

function qAgotado(i){cargarEstado();var p=D.PERFUMES[i],agl=p.agotadoMl||[],ms=ML.filter(function(m){return p.decants&&p.decants[m]!=null&&p.decants[m]!==''}),full=Number(p.completo)||p.completo==='consultar';
 modal('<h2>Disponibilidad · '+nombreP(i)+'</h2><p>Lo agotado se ve gris en la tienda y no se puede pedir.</p><label class="dv-ck"><input type="checkbox" name="todo"'+(p.agotado?' checked':'')+'>Todo agotado</label><label class="dv-ck"><input type="checkbox" name="dec"'+(p.agotadoDec?' checked':'')+'>Solo decants agotados (sigue visible en Decants)</label><div class="ml">'+ms.map(function(m){return '<label class="dv-ck"><input type="checkbox" name="m'+m+'"'+(agl.indexOf(m)>-1?' checked':'')+'>'+m+' ml</label>'}).join('')+(full?'<label class="dv-ck"><input type="checkbox" name="mfull"'+(agl.indexOf('full')>-1?' checked':'')+'>Completo</label>':'')+'</div>',
 function(f){p.agotado=f.todo.checked;p.agotadoDec=!!(f.dec&&f.dec.checked);var l=[];ms.forEach(function(m){if(f['m'+m]&&f['m'+m].checked)l.push(m)});if(full&&f.mfull&&f.mfull.checked)l.push('full');p.agotadoMl=l;guardarYa()})}

function qDecant(i){cargarEstado();var p=D.PERFUMES[i];
 modal('<h2>Pasar a decants · '+nombreP(i)+'</h2><p>Pon el precio de cada tamaño que vas a vender. Deja vacío el que no vendas. Saldrá en la sección Decants.</p><div class="ml">'+ML.map(function(m){return '<label class="dv-f"><span>'+m+' ml ($)</span><input class="dv-in" name="d'+m+'" type="number" min="0"></label>'}).join('')+'</div><label class="dv-ck"><input type="checkbox" name="quitarFull">Quitar de Perfumes completos</label>',
 function(f){var d={},n=0;ML.forEach(function(m){var v=num(f['d'+m].value);if(v!==null&&v>0){d[m]=v;n++}});if(!n){aviso('Pon al menos un precio',1);return}p.decants=d;if(f.quitarFull.checked)p.completo=0;guardarYa()})}

if(ss(KSES)==='1')edicion();

/* reabrir el panel tras guardar */
if(ss('astrove-dev-reabrir')==='1'){ss('astrove-dev-reabrir',null);setTimeout(function(){aviso(NUBE?(window.__DEV_ACTIVO?'Cambios publicados para todos':'Catálogo original restaurado'):(window.__DEV_ACTIVO?'Cambios aplicados en la página':'Catálogo original restaurado'))},300)}
})();
