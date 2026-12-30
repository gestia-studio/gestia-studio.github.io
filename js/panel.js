/* Panel del dueño: panel.html?n=direccion */
(function () {
  var G = window.Gestia, $ = G.$, esc = G.esc;
  var slug = G.param('n').toLowerCase();
  var CLAVE = 'panel:' + slug;
  var COLORES = ['#b4532a', '#c2410c', '#be123c', '#a21caf', '#6d28d9', '#1d4ed8', '#0f766e', '#15803d', '#4d7c0f', '#1f2937'];
  var FONDOS = ['#fbf7f2', '#ffffff', '#fff7ed', '#fdf2f8', '#f5f3ff', '#eff6ff', '#f0fdf4', '#f4f4f5', '#1f1d2b'];
  var D = null;          // respuesta de panel.inicio
  var elegido = {};      // colores elegidos en Ajustes (aún sin guardar)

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
    document.querySelectorAll('#pestanas [data-p=pedidos], #pestanas [data-p=catalogo]').forEach(function (b) { G.mostrar(b, esCatalogo()); });
    G.mostrar('inicioViene', !esCatalogo());
    pintarInicio();
    pintarAjustes();
    if (esCatalogo()) G.panelCatalogo.pintar();
  }

  // ---------- pestañas ----------
  function irA(p) {
    document.querySelectorAll('#pestanas button').forEach(function (b) { b.classList.toggle('activa', b.getAttribute('data-p') === p); });
    ['inicio', 'pedidos', 'catalogo', 'ajustes'].forEach(function (x) { G.mostrar('p-' + x, x === p); });
    // Pedidos usa todo el ancho; el resto, una columna cómoda de leer.
    document.querySelector('main.contenido').classList.toggle('angosto', p !== 'pedidos');
    window.scrollTo(0, 0);
  }
  document.querySelectorAll('#pestanas button').forEach(function (b) { b.onclick = function () { irA(b.getAttribute('data-p')); }; });
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-ir]');
    if (a) { e.preventDefault(); irA(a.getAttribute('data-ir')); }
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
  function pintarColores(contenedor, lista, actual, clave) {
    var html = lista.map(function (c) {
      return '<button type="button" class="muestra' + (c === actual ? ' sel' : '') + '" data-c="' + c + '" style="background:' + c + '" title="' + c + '"></button>';
    }).join('');
    html += '<input type="color" value="' + esc(actual) + '" title="Otro color">';
    $(contenedor).innerHTML = html;
    $(contenedor).querySelectorAll('.muestra').forEach(function (b) {
      b.onclick = function () { elegir(clave, b.getAttribute('data-c'), contenedor, lista); };
    });
    $(contenedor).querySelector('input[type=color]').oninput = function () { elegir(clave, this.value, contenedor, lista, true); };
  }

  function elegir(clave, color, contenedor, lista, desdeSelector) {
    elegido[clave] = color;
    $(contenedor).querySelectorAll('.muestra').forEach(function (b) { b.classList.toggle('sel', b.getAttribute('data-c') === color); });
    if (!desdeSelector) $(contenedor).querySelector('input[type=color]').value = color;
    pintarVistaPrevia();
  }

  function pintarVistaPrevia() {
    var p = elegido.color_principal, f = elegido.color_fondo;
    var vp = $('vistaPrevia');
    vp.style.background = f;
    vp.style.color = G.colorTexto(f);
    $('vpNombre').textContent = $('ajNombre').value || 'Tu negocio';
    var logo = D.ajustes.logo;
    $('vpLogo').innerHTML = logo ? '<img src="' + esc(logo) + '" alt="" style="width:56px;height:56px;border-radius:50%;object-fit:cover">' : esc(G.inicial($('ajNombre').value));
    $('vpLogo').style.background = logo ? 'transparent' : p;
    $('vpLogo').style.color = G.colorTexto(p);
    $('vpBoton').style.background = p;
    $('vpBoton').style.color = G.colorTexto(p);
  }

  function pintarAjustes() {
    var a = D.ajustes;
    $('ajNombre').value = a.negocio_nombre || '';
    $('ajBienvenida').value = a.bienvenida || '';
    $('ajWhatsapp').value = a.whatsapp ? '+' + a.whatsapp : '';
    $('ajInstagram').value = a.instagram ? '@' + a.instagram : '';
    $('ajAbierto').checked = a.abierto;
    $('ajCerrado').value = a.mensaje_cerrado || '';
    $('ajLogoVista').innerHTML = avatarHtml(a.logo, a.negocio_nombre);
    G.mostrar('btnQuitarLogo', !!a.logo);
    elegido = { color_principal: a.color_principal, color_fondo: a.color_fondo };
    pintarColores('colPrincipal', COLORES, a.color_principal, 'color_principal');
    pintarColores('colFondo', FONDOS, a.color_fondo, 'color_fondo');
    pintarVistaPrevia();
    G.mostrar('ajError', false);
  }

  $('ajNombre').oninput = pintarVistaPrevia;

  $('formAjustes').onsubmit = function (ev) {
    ev.preventDefault();
    G.mostrar('ajError', false);
    var datos = {
      negocio_nombre: $('ajNombre').value,
      bienvenida: $('ajBienvenida').value,
      whatsapp: $('ajWhatsapp').value,
      instagram: $('ajInstagram').value,
      color_principal: elegido.color_principal,
      color_fondo: elegido.color_fondo,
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

  $('ajLogo').onchange = function () {
    var f = this.files[0];
    this.value = '';
    if (!f) return;
    G.toast('Subiendo logo…');
    G.leerImagen(f, 600).then(function (img) {
      return llamar('panel.subirLogo', { archivo: { nombre: img.nombre, tipo: img.tipo, base64: img.base64 } });
    }).then(function (r) {
      D.ajustes.logo = r.ajustes.logo;
      $('ajLogoVista').innerHTML = avatarHtml(r.ajustes.logo, $('ajNombre').value);
      $('barAvatar').innerHTML = avatarHtml(r.ajustes.logo, D.ajustes.negocio_nombre);
      G.mostrar('btnQuitarLogo', true);
      pintarVistaPrevia();
      G.toast('Logo guardado ✓');
    }).catch(manejar);
  };

  $('btnQuitarLogo').onclick = function () {
    if (!confirm('¿Quitar el logo? Tu página mostrará la inicial del nombre.')) return;
    llamar('panel.quitarLogo').then(function (r) {
      D.ajustes.logo = r.ajustes.logo;
      $('ajLogoVista').innerHTML = avatarHtml('', $('ajNombre').value);
      $('barAvatar').innerHTML = avatarHtml('', D.ajustes.negocio_nombre);
      G.mostrar('btnQuitarLogo', false);
      pintarVistaPrevia();
      G.toast('Logo quitado');
    }).catch(manejar);
  };

  // ---------- lo que usan las plantillas (panel-catalogo.js) ----------
  G.panel = {
    slug: slug,
    llamar: llamar,
    manejar: manejar,
    irA: irA,
    datos: function () { return D; },
    avatarHtml: avatarHtml,
    recargar: cargar
  };

  // ---------- arranque ----------
  if (!slug) return errorGeneral('Falta la dirección del negocio en el enlace (…/panel.html?n=tu-negocio).');
  if (token()) cargar(); else mostrarAcceso();
})();
