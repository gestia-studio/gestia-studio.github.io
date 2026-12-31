/* Panel del dueño: panel.html?n=direccion */
(function () {
  var G = window.Gestia, $ = G.$, esc = G.esc;
  var slug = G.param('n').toLowerCase();
  var CLAVE = 'panel:' + slug;
  var D = null;          // respuesta de panel.inicio

  function token() { return G.sesion.leer(CLAVE); }
  function llamar(accion, datos) { return G.api(accion, datos, { n: slug, token: token() }); }

  function vista(cual) {
    ['cargando', 'vistaAcceso', 'vistaPausado', 'vistaPanel', 'errorGeneral'].forEach(function (id) { G.mostrar(id, id === cual); });
  }

  function errorGeneral(msg) { $('errorTexto').textContent = msg; vista('errorGeneral'); }

  /** Qué hacer con un error de cualquier llamada. */
  function manejar(e) {
    if (e.codigo === 'sesion') { G.sesion.borrar(CLAVE); return mostrarAcceso(); }
    if (e.codigo === 'pausado') return vista('vistaPausado'); // la sesión se conserva para cuando lo reactiven
    if (e.codigo === 'no_existe') return errorGeneral(e.message);
    G.toast(e.message, 'error');
  }

  function avatarHtml(logo, nombre, clase) {
    return logo ? '<img class="avatar ' + (clase || '') + '" src="' + esc(logo) + '" alt="">'
      : '<span class="avatar ' + (clase || '') + '">' + esc(G.inicial(nombre)) + '</span>';
  }

  // ---------- acceso ----------
  function mostrarAcceso() {
    vista('cargando');
    G.api('publico.info', {}, { n: slug }).then(function (r) {
      if (r.estado === 'no_existe') return errorGeneral(r.mensaje);
      var m = r.negocio || {};
      G.aplicarColores(m.color_principal);
      document.title = 'Panel · ' + (m.nombre || 'Gestia Studio');
      $('accNombre').textContent = m.nombre || 'Tu panel';
      if (m.logo) { $('accLogo').src = m.logo; G.mostrar('accLogo', true); }
      else { $('accInicial').textContent = G.inicial(m.nombre); G.mostrar('accInicial', true); }
      vista('vistaAcceso');
      $('accClave').focus();
    }).catch(function (e) { errorGeneral(e.message); });
  }

  $('formAcceso').onsubmit = function (ev) {
    ev.preventDefault();
    G.mostrar('accError', false);
    var listo = G.ocupado($('btnEntrar'), 'Entrando…');
    G.api('panel.entrar', { clave: $('accClave').value }, { n: slug }).then(function (r) {
      G.sesion.guardar(CLAVE, r.token, r.vence);
      $('accClave').value = '';
      listo();
      cargar();
    }).catch(function (e) {
      listo();
      if (e.codigo === 'pausado') return vista('vistaPausado');
      $('accError').textContent = e.message;
      G.mostrar('accError', true);
    });
  };

  function salir() {
    var t = token();
    G.sesion.borrar(CLAVE);
    if (t) G.api('panel.salir', {}, { n: slug, token: t }).catch(function () { });
    mostrarAcceso();
  }
  $('btnSalir').onclick = salir;
  $('btnSalirPausado').onclick = salir;

  // ---------- carga ----------
  function cargar() {
    vista('cargando');
    llamar('panel.inicio').then(function (r) {
      D = r;
      pintar();
      vista('vistaPanel');
    }).catch(manejar);
  }

  function esCatalogo() { return D && D.negocio.plantilla === 'catalogo' && !!G.panelCatalogo; }

  function pintar() {
    var a = D.ajustes;
    G.aplicarColores(a.color_principal);
    document.title = 'Panel · ' + a.negocio_nombre;
    $('barAvatar').innerHTML = avatarHtml(a.logo, a.negocio_nombre);
    $('barNombre').textContent = a.negocio_nombre;
    $('btnVerPagina').href = G.urlPublica(slug);
    G.mostrar('avisoSoporte', !!D.soporte);
    document.querySelectorAll('#pestanas [data-p=pedidos], #pestanas [data-p=agenda], #pestanas [data-p=catalogo]').forEach(function (b) { G.mostrar(b, esCatalogo()); });
    G.mostrar('inicioViene', !esCatalogo());
    pintarInicio();
    pintarAjustes();
    if (esCatalogo()) G.panelCatalogo.pintar();
  }

  // ---------- pestañas ----------
  function irA(p) {
    document.querySelectorAll('#pestanas button').forEach(function (b) { b.classList.toggle('activa', b.getAttribute('data-p') === p); });
    ['inicio', 'pedidos', 'agenda', 'catalogo', 'pagina', 'ajustes'].forEach(function (x) { G.mostrar('p-' + x, x === p); });
    // Pedidos, agenda y Tu página usan todo el ancho; el resto, una columna cómoda de leer.
    document.querySelector('main.contenido').classList.toggle('angosto', p !== 'pedidos' && p !== 'agenda' && p !== 'pagina');
    document.querySelector('main.contenido').classList.toggle('con-editor', p === 'pagina');
    window.scrollTo(0, 0);
    if (p === 'pagina' && G.panelPagina) G.panelPagina.abrir();
  }
  document.querySelectorAll('#pestanas button').forEach(function (b) { b.onclick = function () { irA(b.getAttribute('data-p')); }; });
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-ir]');
    if (!a) return;
    e.preventDefault();
    irA(a.getAttribute('data-ir'));
    var destino = a.getAttribute('data-a') && $(a.getAttribute('data-a'));
    if (destino) setTimeout(function () { destino.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 50);
  });

  // ---------- inicio ----------
  function pintarInicio() {
    var a = D.ajustes;
    var url = G.urlPublica(slug);
    $('inicioAbierto').checked = a.abierto;
    $('inicioAbiertoTxt').textContent = a.abierto ? 'Abierta' : 'Cerrada';
    $('estadoTexto').textContent = a.abierto ? 'Abierta: tus clientes pueden verla y escribirte.' : 'Cerrada: tus clientes ven tu mensaje de cierre.';
    $('enlacePublico').value = url;
    var qr = G.qr(url, 6);
    $('qrPublico').src = qr;
    $('btnBajarQr').href = qr;
    $('btnBajarQr').setAttribute('download', 'qr-' + slug + '.gif');
    $('btnCompartirWa').href = G.waLink('', '¡Hola! Ahora puedes ver ' + a.negocio_nombre + ' y hacer tu pedido aquí: ' + url);
  }

  $('btnCopiarEnlace').onclick = function () { G.copiar($('enlacePublico').value, 'Enlace copiado ✓'); };

  $('inicioAbierto').onchange = function () {
    var abierto = this.checked;
    var cb = this;
    cb.disabled = true;
    llamar('panel.guardarAjustes', { abierto: abierto }).then(function (r) {
      D.ajustes = r.ajustes;
      cb.disabled = false;
      pintarInicio();
      pintarAjustes();
      G.toast(abierto ? 'Tu página está abierta' : 'Tu página quedó cerrada');
    }).catch(function (e) { cb.disabled = false; cb.checked = !abierto; manejar(e); });
  };

  // ---------- ajustes ----------
  // El nombre, el logo, la portada, el aspecto y los textos se cambian en «Tu página» (panel-pagina.js).
  function pintarAjustes() {
    var a = D.ajustes;
    $('ajWhatsapp').value = a.whatsapp ? '+' + a.whatsapp : '';
    $('ajInstagram').value = a.instagram ? '@' + a.instagram : '';
    $('ajAbierto').checked = a.abierto;
    $('ajCerrado').value = a.mensaje_cerrado || '';
    G.mostrar('ajError', false);
  }

  $('formAjustes').onsubmit = function (ev) {
    ev.preventDefault();
    G.mostrar('ajError', false);
    var datos = {
      whatsapp: $('ajWhatsapp').value,
      instagram: $('ajInstagram').value,
      abierto: $('ajAbierto').checked,
      mensaje_cerrado: $('ajCerrado').value
    };
    if (esCatalogo()) Object.assign(datos, G.panelCatalogo.datosAjustes());
    var listo = G.ocupado($('btnGuardar'), 'Guardando…');
    llamar('panel.guardarAjustes', datos).then(function (r) {
      listo();
      D.ajustes = r.ajustes;
      pintar();
      G.toast(r.cambiados.length ? 'Cambios guardados ✓' : 'No había cambios');
    }).catch(function (e) {
      listo();
      if (e.codigo === 'validacion') {
        $('ajError').innerHTML = e.errores && e.errores.length > 1 ? '<ul>' + e.errores.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : esc(e.message);
        G.mostrar('ajError', true);
        $('ajError').scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      else manejar(e);
    });
  };

  /** Marca que el dueño ya compartió su enlace (para los primeros pasos). */
  function marcarCompartido() {
    if (!D || D.ajustes.enlace_compartido) return;
    D.ajustes.enlace_compartido = true;
    llamar('panel.guardarAjustes', { enlace_compartido: true }).then(function () {
      if (esCatalogo()) G.panelCatalogo.pintarInicio();
    }).catch(function () { });
  }
  $('btnCopiarEnlace').addEventListener('click', marcarCompartido);
  $('btnCompartirWa').addEventListener('click', marcarCompartido);
  $('btnBajarQr').addEventListener('click', marcarCompartido);

  // ---------- lo que usan las plantillas (panel-catalogo.js) ----------
  G.panel = {
    slug: slug,
    llamar: llamar,
    manejar: manejar,
    irA: irA,
    datos: function () { return D; },
    avatarHtml: avatarHtml,
    recargar: cargar,
    /** Después de publicar «Tu página» (cambia el nombre, el logo o los colores). */
    actualizarAjustes: function (ajustes) { D.ajustes = ajustes; pintar(); },
    marcarCompartido: marcarCompartido
  };

  // ---------- arranque ----------
  if (!slug) return errorGeneral('Falta la dirección del negocio en el enlace (…/panel.html?n=tu-negocio).');
  if (token()) cargar(); else mostrarAcceso();
})();
