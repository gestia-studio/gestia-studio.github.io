/* Panel del dueño: panel.html?n=direccion */
(function () {
  var G = window.Gestia, $ = G.$, esc = G.esc;
  var slug = G.param('n').toLowerCase();
  var CLAVE = 'panel:' + slug;
  var COLORES = ['#b4532a', '#c2410c', '#be123c', '#a21caf', '#6d28d9', '#1d4ed8', '#0f766e', '#15803d', '#4d7c0f', '#1f2937'];
  var FONDOS = ['#fbf7f2', '#ffffff', '#fff7ed', '#fdf2f8', '#f5f3ff', '#eff6ff', '#f0fdf4', '#f4f4f5', '#1f1d2b'];
  var LETRAS = [['sistema', 'Moderna'], ['serif', 'Elegante'], ['grotesca', 'Minimal'], ['redonda', 'Amigable']];
  var TEXTOS_SUGERIDOS = ['Nosotros', 'Cómo comprar', 'Plazos y despacho', 'Cuidados'];
  var D = null;          // respuesta de panel.inicio
  var elegido = {};      // colores, estilo y letra elegidos en Ajustes (aún sin guardar)
  var secciones = [], enlaces = [];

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
    ['inicio', 'pedidos', 'agenda', 'catalogo', 'ajustes'].forEach(function (x) { G.mostrar('p-' + x, x === p); });
    // Pedidos y agenda usan todo el ancho; el resto, una columna cómoda de leer.
    document.querySelector('main.contenido').classList.toggle('angosto', p !== 'pedidos' && p !== 'agenda');
    window.scrollTo(0, 0);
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
    vp.className = 'vista-previa vp-' + elegido.estilo;
    vp.style.fontFamily = G.cargarLetra(elegido.letra) || '';
    vp.style.setProperty('--letra-titulos', (G.LETRAS[elegido.letra] || {}).titulos || 'inherit');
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
    elegido = { color_principal: a.color_principal, color_fondo: a.color_fondo, estilo: a.estilo, letra: a.letra };
    pintarColores('colPrincipal', COLORES, a.color_principal, 'color_principal');
    pintarColores('colFondo', FONDOS, a.color_fondo, 'color_fondo');
    document.querySelectorAll('input[name=ajEstilo]').forEach(function (r) {
      r.checked = r.value === a.estilo;
      r.onchange = function () { elegido.estilo = r.value; pintarVistaPrevia(); };
    });
    $('ajLetras').innerHTML = LETRAS.map(function (l) {
      return '<label class="pill letra-op"><input type="radio" name="ajLetra" value="' + l[0] + '"' + (l[0] === a.letra ? ' checked' : '') + '>' +
        '<span style="font-family:' + esc(G.cargarLetra(l[0]) && ((G.LETRAS[l[0]] || {}).titulos || G.LETRAS[l[0]].familia) || 'inherit') + '">' + l[1] + '</span></label>';
    }).join('');
    $('ajLetras').querySelectorAll('input').forEach(function (r) { r.onchange = function () { elegido.letra = r.value; pintarVistaPrevia(); }; });
    pintarPortada();
    secciones = (a.secciones || []).map(function (x) { return { titulo: x.titulo, texto: x.texto }; });
    enlaces = (a.enlaces || []).map(function (x) { return { texto: x.texto, url: x.url }; });
    pintarSecciones();
    pintarEnlaces();
    pintarVistaPrevia();
    G.mostrar('ajError', false);
  }

  function pintarPortada() {
    var u = D.ajustes.portada;
    $('ajPortadaVista').innerHTML = u ? '<img class="portada-mini" src="' + esc(u) + '" alt="">' : '<span class="portada-mini vacia">Sin portada</span>';
    G.mostrar('btnQuitarPortada', !!u);
  }

  // Textos de la página: se editan aquí y se guardan con "Guardar cambios".
  function pintarSecciones() {
    $('ajSecciones').innerHTML = secciones.map(function (x, i) {
      return '<div class="seccion-editor"><div class="fila-titulo"><input type="text" maxlength="60" data-sec-titulo="' + i + '" value="' + esc(x.titulo) + '" placeholder="Título (ej: Nosotros)">' +
        '<button type="button" class="boton-texto" data-sec-quitar="' + i + '">Quitar</button></div>' +
        '<textarea rows="4" maxlength="3000" data-sec-texto="' + i + '" placeholder="Escribe aquí…">' + esc(x.texto) + '</textarea></div>';
    }).join('');
    var usados = secciones.map(function (x) { return x.titulo.toLowerCase(); });
    $('ajSeccionesAgregar').innerHTML = secciones.length >= 6 ? '' : TEXTOS_SUGERIDOS.filter(function (t) { return usados.indexOf(t.toLowerCase()) < 0; }).map(function (t) {
      return '<button type="button" class="btn sec chico" data-sec-nueva="' + esc(t) + '">+ ' + esc(t) + '</button>';
    }).join('') + '<button type="button" class="btn sec chico" data-sec-nueva="">+ Otro texto</button>';
    $('ajSecciones').querySelectorAll('[data-sec-titulo]').forEach(function (inp) { inp.oninput = function () { secciones[+inp.getAttribute('data-sec-titulo')].titulo = inp.value; }; });
    $('ajSecciones').querySelectorAll('[data-sec-texto]').forEach(function (t) { t.oninput = function () { secciones[+t.getAttribute('data-sec-texto')].texto = t.value; }; });
    $('ajSecciones').querySelectorAll('[data-sec-quitar]').forEach(function (b) {
      b.onclick = function () { secciones.splice(+b.getAttribute('data-sec-quitar'), 1); pintarSecciones(); };
    });
    $('ajSeccionesAgregar').querySelectorAll('[data-sec-nueva]').forEach(function (b) {
      b.onclick = function () {
        secciones.push({ titulo: b.getAttribute('data-sec-nueva'), texto: '' });
        pintarSecciones();
        var i = secciones.length - 1;
        var el = document.querySelector(secciones[i].titulo ? '[data-sec-texto="' + i + '"]' : '[data-sec-titulo="' + i + '"]');
        if (el) el.focus();
      };
    });
  }

  function pintarEnlaces() {
    $('ajEnlaces').innerHTML = enlaces.map(function (x, i) {
      return '<div class="zona enlace-fila"><input type="text" maxlength="40" data-enl-texto="' + i + '" value="' + esc(x.texto) + '" placeholder="Texto del botón">' +
        '<input type="text" inputmode="url" autocapitalize="none" spellcheck="false" data-enl-url="' + i + '" value="' + esc(x.url) + '" placeholder="https://…">' +
        '<button type="button" class="boton-texto" data-enl-quitar="' + i + '">Quitar</button></div>';
    }).join('');
    G.mostrar('ajEnlaceAgregar', enlaces.length < 4);
    $('ajEnlaces').querySelectorAll('[data-enl-texto]').forEach(function (inp) { inp.oninput = function () { enlaces[+inp.getAttribute('data-enl-texto')].texto = inp.value; }; });
    $('ajEnlaces').querySelectorAll('[data-enl-url]').forEach(function (inp) { inp.oninput = function () { enlaces[+inp.getAttribute('data-enl-url')].url = inp.value; }; });
    $('ajEnlaces').querySelectorAll('[data-enl-quitar]').forEach(function (b) {
      b.onclick = function () { enlaces.splice(+b.getAttribute('data-enl-quitar'), 1); pintarEnlaces(); };
    });
  }
  $('ajEnlaceAgregar').onclick = function () {
    enlaces.push({ texto: enlaces.length ? '' : 'Catálogo PDF', url: '' });
    pintarEnlaces();
    var el = document.querySelector('[data-enl-url="' + (enlaces.length - 1) + '"]');
    if (el) el.focus();
  };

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
      estilo: elegido.estilo,
      letra: elegido.letra,
      secciones: secciones,
      enlaces: enlaces,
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

  $('ajPortada').onchange = function () {
    var f = this.files[0];
    this.value = '';
    if (!f) return;
    G.toast('Subiendo portada…');
    G.leerImagen(f, 1800).then(function (img) {
      return llamar('panel.subirPortada', { archivo: { nombre: img.nombre, tipo: img.tipo, base64: img.base64 } });
    }).then(function (r) {
      D.ajustes.portada = r.ajustes.portada;
      pintarPortada();
      G.toast('Portada guardada ✓');
    }).catch(manejar);
  };

  $('btnQuitarPortada').onclick = function () {
    if (!confirm('¿Quitar la foto de portada?')) return;
    llamar('panel.quitarPortada').then(function (r) {
      D.ajustes.portada = r.ajustes.portada;
      pintarPortada();
      G.toast('Portada quitada');
    }).catch(manejar);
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
    marcarCompartido: marcarCompartido
  };

  // ---------- arranque ----------
  if (!slug) return errorGeneral('Falta la dirección del negocio en el enlace (…/panel.html?n=tu-negocio).');
  if (token()) cargar(); else mostrarAcceso();
})();
