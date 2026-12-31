/* Plantilla Catálogo · la tienda de la página pública: elegir, entrega y fecha, datos y pago, listo.
   El carrito es el botón de la bolsa, arriba a la derecha: abre el pedido desde la derecha, donde se agregan o quitan
   unidades. La barra de abajo lleva el total y los botones para seguir. Si las categorías tienen pestaña, el catálogo se ve por pestañas (las elige el
   menú de la cabecera, en publico.js). */
(function () {
  var G = window.Gestia, $ = G.$, esc = G.esc;
  var S = null; // estado de la tienda

  G.tienda = {
    iniciar: iniciar, verPestana: verPestana, enPagina: enPagina,
    pestanas: function () { return S ? S.pestanas.map(function (p) { return { clave: p.clave, nombre: p.nombre }; }) : []; }
  };

  // ---------- arranque ----------
  function iniciar(r, slug) {
    var cat = r.catalogo;
    S = {
      slug: slug, m: r.negocio, cat: cat, prod: {}, lineas: [], sig: 1, paso: 'elegir',
      entrega: { tipo: cat.entregas.length === 1 ? cat.entregas[0] : '', zona: '', direccion: '' },
      fecha: '', mes: '', refs: [], comprobante: null, cliente: { nombre: '', telefono: '', instagram: '' }, comentario: '', contacto: '',
      enviando: false, listo: null, pestanas: [], pestana: '', abiertas: {}, enPagina: false, volver: ''
    };
    cat.productos.forEach(function (p) { S.prod[p.id] = p; });
    S.pestanas = calcularPestanas(cat);
    S.pestana = S.pestanas.length ? S.pestanas[0].clave : '';
    var necesitaEntrega = cat.pide_fecha || cat.entregas.length > 1 || cat.entregas.indexOf('despacho') >= 0;
    S.pasos = ['elegir'].concat(necesitaEntrega ? ['entrega'] : []).concat(['datos']);
    document.querySelector('.pub').classList.add('con-tienda');
    $('tienda').innerHTML = '<div class="t-layout"><div class="t-principal" id="tPrincipal"></div><aside class="t-lado" id="tLado" aria-label="Tu pedido"></aside></div>';
    $('botonCarrito').onclick = abrirCarrito;
    $('veloCarrito').onclick = cerrarCarrito;
    G.mostrar('tienda', true);
    pintar();
  }

  // ---------- pestañas ----------
  function claveDe(t) {
    return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'pestana';
  }
  /** Pestañas según las categorías con productos, en su orden. Con menos de 2 no hay pestañas: todo se ve junto. */
  function calcularPestanas(cat) {
    var nombres = [];
    cat.categorias.forEach(function (c) {
      if (c.pestana && nombres.indexOf(c.pestana) < 0 && cat.productos.some(function (p) { return p.categoria_id === c.id; })) nombres.push(c.pestana);
    });
    if (nombres.length < 2) return [];
    var usadas = { tienda: true };
    return nombres.map(function (n) {
      var base = claveDe(n), clave = base, i = 2;
      while (usadas[clave]) clave = base + '-' + (i++);
      usadas[clave] = true;
      return { clave: clave, nombre: n };
    });
  }
  /** Clave de la pestaña donde va una categoría: las sin pestaña (y los productos sin categoría) van en la primera. */
  function pestanaDe(c) {
    if (!S.pestanas.length) return '';
    var x = c && c.pestana ? S.pestanas.filter(function (p) { return p.nombre === c.pestana; })[0] : null;
    return (x || S.pestanas[0]).clave;
  }
  /** Muestra una pestaña. Cambiar de pestaña a mitad del pedido vuelve a elegir (sin perder lo escrito). */
  function verPestana(clave) {
    var x = S.pestanas.filter(function (p) { return p.clave === clave; })[0];
    var nueva = x ? x.clave : S.pestanas.length ? S.pestanas[0].clave : '';
    if (nueva !== S.pestana && (S.paso === 'entrega' || S.paso === 'datos')) { leerFormulario(); S.paso = 'elegir'; }
    S.pestana = nueva;
    pintar();
  }
  /** Se está viendo un texto (Nosotros, Cuidados…): el carrito se guarda y se abre con el botón. volver = pestaña. */
  function enPagina(si, volver) {
    S.enPagina = si;
    S.volver = volver || '';
    if (!si) cerrarCarrito();
    pintarBarra();
  }

  // ---------- cálculos ----------
  function opcionesDe(p) {
    return S.cat.opciones.filter(function (o) { return !o.productos.length || o.productos.indexOf(p.id) >= 0; });
  }
  function configurable(p) { return p.personalizable || p.variantes.length > 0 || opcionesDe(p).length > 0; }
  function varianteDe(p, valor) { return p.variantes.filter(function (v) { return v.valor === valor; })[0]; }
  function precioLinea(l) {
    var p = S.prod[l.producto], precio = p.precio;
    var va = varianteDe(p, l.variante);
    if (va) precio = va.precio;
    opcionesDe(p).forEach(function (o) {
      var op = o.opciones.filter(function (x) { return x.valor === (l.opciones || {})[o.id]; })[0];
      if (op) precio += op.recargo;
    });
    return precio;
  }
  function cantidadDe(id) { return S.lineas.reduce(function (s, l) { return s + (l.producto === id ? l.cantidad : 0); }, 0); }
  function subtotal() { return S.lineas.reduce(function (s, l) { return s + l.cantidad * precioLinea(l); }, 0); }
  function unidades() { return S.lineas.reduce(function (s, l) { return s + l.cantidad; }, 0); }
  function capacidad() { return S.lineas.reduce(function (s, l) { return s + l.cantidad * S.prod[l.producto].capacidad; }, 0); }
  function costoDespacho() {
    if (S.entrega.tipo !== 'despacho') return 0;
    var z = S.cat.zonas.filter(function (x) { return x.nombre === S.entrega.zona; })[0];
    return z ? z.costo : 0;
  }
  function hayPersonalizado() { return S.lineas.some(function (l) { return S.prod[l.producto].personalizable; }); }
  /** Hay algo que se conversa antes de pagar: el pedido entero espera la propuesta (sin pago ni comprobante). */
  function hayConversar() { return S.lineas.some(function (l) { return S.prod[l.producto].conversar; }); }
  /** Canales para conversar el diseño: WhatsApp siempre; Instagram si la tienda lo pide. */
  function canales() { return S.cat.cliente.instagram !== 'no' ? ['whatsapp', 'instagram'] : ['whatsapp']; }
  function quedan(p) { return p.stock === null || p.encargo_dias ? Infinity : p.stock - cantidadDe(p.id); }
  /** Cuántas unidades de un producto van a pedido (lo que pasa del stock, o todo si no maneja stock). */
  function aPedido(p) {
    if (!p.encargo_dias) return 0;
    var n = cantidadDe(p.id);
    return p.stock === null ? n : Math.max(0, n - p.stock);
  }
  /** Días de elaboración que necesita el carrito (el producto a pedido más lento). */
  function diasEncargo() {
    var dias = 0;
    S.lineas.forEach(function (l) { var p = S.prod[l.producto]; if (aPedido(p)) dias = Math.max(dias, p.encargo_dias); });
    return dias;
  }
  /** Un monto, o «A conversar» si es un personalizado sin precio base. */
  function monto(n, conversar) { return !n && conversar ? 'A conversar' : G.clp(n); }
  function precioTexto(p) {
    if (p.conversar && !p.precio_desde) return 'Precio a conversar';
    var distintos = p.variantes.some(function (v) { return v.precio !== p.precio_desde; });
    return (distintos || p.conversar ? 'Desde ' : '') + G.clp(p.precio_desde);
  }

  function detalleTexto(l) {
    var p = S.prod[l.producto], partes = [];
    if (l.variante) partes.push(p.variante_nombre + ': ' + l.variante);
    opcionesDe(p).forEach(function (o) { var v = (l.opciones || {})[o.id]; if (v) partes.push(o.campo + ': ' + v); });
    if (l.descripcion) partes.push('“' + (l.descripcion.length > 90 ? l.descripcion.slice(0, 90) + '…' : l.descripcion) + '”');
    return partes.join(' · ');
  }

  // ---------- pintar ----------
  function pintar() {
    var html = misPedidosHtml();
    if (S.paso !== 'listo') html += pasosHtml();
    if (S.paso === 'elegir') html += elegirHtml();
    else if (S.paso === 'entrega') html += entregaHtml();
    else if (S.paso === 'datos') html += datosHtml();
    else html += listoHtml();
    $('tPrincipal').innerHTML = html;
    $('tienda').classList.toggle('sin-lado', S.paso === 'listo');
    if (S.paso === 'entrega') conectarEntrega();
    if (S.paso === 'datos') conectarDatos();
    pintarBarra();
  }

  function misPedidosHtml() {
    if (S.paso === 'listo') return '';
    var lista = guardados();
    if (!lista.length) return '';
    return '<div class="t-mis-pedidos">Tus pedidos: ' + lista.slice(0, 3).map(function (x) {
      return '<a href="' + esc(G.urlPedido(S.slug, x.id, x.t)) + '">' + esc(x.id) + '</a>';
    }).join(' · ') + '</div>';
  }

  function pasosHtml() {
    if (S.pasos.length < 2) return '';
    var nombres = { elegir: 'Elige', entrega: 'Entrega', datos: 'Tus datos' };
    var i = S.pasos.indexOf(S.paso);
    return '<ol class="t-pasos">' + S.pasos.map(function (p, j) {
      return '<li class="' + (j < i ? 'hecho' : j === i ? 'actual' : '') + '"><span>' + (j + 1) + '</span>' + nombres[p] + '</li>';
    }).join('') + '</ol>';
  }

  function tarjeta(p) {
    var n = cantidadDe(p.id);
    var agotado = p.stock !== null && p.stock <= 0 && !p.encargo_dias;
    var chips = '';
    if (p.unidad) chips += '<span class="chip">' + esc(p.unidad) + '</span>';
    if (p.minimo > 1) chips += '<span class="chip">Mínimo ' + p.minimo + '</span>';
    if (p.conversar) chips += '<span class="chip">Lo conversamos antes de pagar</span>';
    if (p.encargo_dias) {
      chips += p.stock > 0 ? '<span class="chip ok">' + p.stock + ' disponible' + (p.stock > 1 ? 's' : '') + '</span><span class="chip">Luego a pedido · ' + esc(p.plazo) + '</span>'
        : '<span class="chip">A pedido · ' + esc(p.plazo) + '</span>';
    } else if (!agotado && p.stock !== null && p.stock <= 10) chips += '<span class="chip aviso">Quedan ' + p.stock + '</span>';
    var control;
    if (agotado) control = '<span class="chip error">Agotado</span>';
    else if (configurable(p)) {
      control = '<button type="button" class="btn chico" data-elegir="' + esc(p.id) + '">' + (n ? 'Agregar otro' : 'Elegir') + '</button>';
    } else {
      control = '<span class="contador"><button type="button" data-menos="' + esc(p.id) + '"' + (n ? '' : ' disabled') + ' aria-label="Quitar uno">−</button>' +
        '<span>' + n + '</span><button type="button" data-mas="' + esc(p.id) + '" aria-label="Agregar uno">+</button></span>';
    }
    var ver = agotado ? '' : ' data-ver="' + esc(p.id) + '" role="button" tabindex="0" aria-label="Ver ' + esc(p.nombre) + '"';
    return '<article class="t-prod' + (n ? ' elegido' : '') + (agotado ? ' agotado' : '') + '">' +
      '<div class="t-foto"' + ver + '>' + (p.foto ? '<img src="' + esc(p.foto) + '" alt="" loading="lazy">' : '<span>' + esc(G.inicial(p.nombre)) + '</span>') +
      (p.fotos.length > 1 ? '<span class="t-mas-fotos">' + p.fotos.length + ' fotos</span>' : '') +
      (n ? '<span class="t-cuantos">' + n + '</span>' : '') + '</div>' +
      '<div class="t-cuerpo"><h3' + ver + '>' + esc(p.nombre) + '</h3>' +
      (p.descripcion ? '<p class="t-desc">' + esc(p.descripcion) + '</p>' : '') +
      (chips ? '<div class="t-chips">' + chips + '</div>' : '') +
      '<div class="t-pie"><b class="t-precio">' + precioTexto(p) + '</b>' + control + '</div></div></article>';
  }

  function elegirHtml() {
    var cat = S.cat, html = '';
    if (!cat.productos.length) {
      return '<div class="card pub-estado"><div class="icono">🛍️</div><h2>Muy pronto podrás pedir aquí</h2><p class="muted">Estamos preparando el catálogo.</p></div>';
    }
    var usadas = {};
    cat.categorias.forEach(function (c) {
      var ps = cat.productos.filter(function (p) { return p.categoria_id === c.id; });
      if (!ps.length) return;
      usadas[c.id] = true;
      if (pestanaDe(c) !== S.pestana) return;
      html += '<section class="t-seccion"><div class="t-seccion-cab"><h2>' + esc(c.nombre) + '</h2>' +
        (c.hasta ? '<span class="chip marca">Hasta el ' + esc(G.fechaLarga(c.hasta)) + '</span>' : '') + '</div>' +
        descripcionHtml(c) +
        '<div class="t-productos">' + ps.map(tarjeta).join('') + '</div></section>';
    });
    var sueltos = cat.productos.filter(function (p) { return !usadas[p.categoria_id]; });
    if (sueltos.length && pestanaDe(null) === S.pestana) {
      html += '<section class="t-seccion">' + (html ? '<div class="t-seccion-cab"><h2>Siempre disponibles</h2></div>' : '') +
        '<div class="t-productos">' + sueltos.map(tarjeta).join('') + '</div></section>';
    }
    return html;
  }

  /** Descripción de una categoría: si es larga, el primer párrafo y «Leer más». */
  function descripcionHtml(c) {
    var t = String(c.descripcion || '').trim();
    if (!t) return '';
    var partes = t.split(/\n\s*\n/);
    if (partes.length < 2 && t.length <= 320) return '<p class="t-seccion-desc">' + esc(t) + '</p>';
    var corta = partes.length < 2; // un solo párrafo largo: se corta, y al abrir se ve entero
    var inicio = corta ? t.slice(0, 280).replace(/\s+\S*$/, '') + '…' : partes[0];
    var resto = corta ? t : partes.slice(1).join('\n\n');
    return '<div class="t-seccion-desc t-desc-larga' + (corta ? ' corta' : '') + (S.abiertas[c.id] ? ' abierta' : '') + '" data-cat="' + esc(c.id) + '">' +
      '<p class="t-desc-inicio">' + esc(inicio) + '</p><div class="t-desc-resto">' + esc(resto) + '</div>' +
      '<button type="button" class="boton-texto t-leer" data-leer>Leer más</button></div>';
  }

  function lineasHtml(editable) {
    var vistos = {};
    return S.lineas.map(function (l) {
      var p = S.prod[l.producto], d = detalleTexto(l);
      var nota = '';
      if (!vistos[p.id] && aPedido(p)) {
        vistos[p.id] = true;
        var ap = aPedido(p);
        nota = '<div class="t-detalle t-encargo">' + (ap >= cantidadDe(p.id) ? 'A pedido' : ap + ' a pedido') + ' · se elabora en ' + esc(p.plazo) + '</div>';
      }
      if (p.conversar) nota += '<div class="t-detalle t-encargo">Precio final al conversar tu propuesta</div>';
      return '<div class="linea"><div><b>' + (editable ? '' : l.cantidad + ' × ') + esc(p.nombre) + '</b>' +
        (d ? '<div class="t-detalle">' + esc(d) + '</div>' : '') + nota +
        (editable ? '<div class="acciones-linea"><span class="contador chico"><button type="button" data-linea-menos="' + l.key + '" aria-label="Quitar uno">−</button>' +
          '<span>' + l.cantidad + '</span><button type="button" data-linea-mas="' + l.key + '" aria-label="Agregar uno">+</button></span>' +
          (configurable(p) ? '<button type="button" class="boton-texto" data-editar="' + l.key + '">Cambiar</button>' : '') +
          '<button type="button" class="boton-texto" data-quitar="' + l.key + '">Quitar</button></div>' : '') +
        '</div><b>' + monto(l.cantidad * precioLinea(l), p.conversar) + '</b></div>';
    }).join('');
  }

  // ---------- el carrito (botón de la bolsa y panel desde la derecha) ----------
  var BOLSA = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 8z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/></svg>';

  function textoSeguir() { return S.paso === 'datos' ? (hayConversar() ? 'Enviar solicitud' : 'Enviar pedido') : 'Continuar'; }

  function pintarLado() {
    var el = $('tLado');
    if (!el) return;
    var h = '<div class="t-lado-cab"><h2>Tu pedido</h2><button type="button" class="t-lado-cerrar" data-cerrar-carrito aria-label="Cerrar">×</button></div>';
    if (!S.lineas.length) {
      h += '<p class="t-lado-vacio">Todavía no eliges nada.</p>';
    } else {
      var min = S.cat.pedido_minimo, falta = min > 0 && subtotal() < min;
      h += '<div class="t-lado-lineas">' + lineasHtml(S.paso === 'elegir') + '</div>' + (S.paso === 'datos' ? entregaResumen() : '') + totalesHtml() +
        (falta ? '<p class="t-detalle t-encargo">La compra mínima es ' + G.clp(min) + '.</p>' : '');
      h += S.enPagina ? '<a class="btn ancho" href="#' + esc(S.volver) + '" data-cerrar-carrito>Volver a la tienda</a>'
        : '<div class="t-lado-botones">' + (S.paso !== 'elegir' ? '<button type="button" class="btn sec" data-atras>Atrás</button>' : '') +
          '<button type="button" class="btn" data-seguir' + (falta || S.enviando ? ' disabled' : '') + '>' + (S.enviando ? 'Enviando…' : textoSeguir()) + '</button></div>';
    }
    el.innerHTML = h;
  }

  function pintarBoton() {
    var b = $('botonCarrito'), u = unidades();
    b.innerHTML = BOLSA + (u ? '<span class="bc-n">' + u + '</span>' : '');
    b.setAttribute('aria-label', 'Tu pedido' + (u ? ': ' + u + (u === 1 ? ' producto' : ' productos') : ''));
    G.mostrar(b, S.paso !== 'listo');
  }

  function abrirCarrito() {
    document.body.classList.add('carrito-abierto');
    $('botonCarrito').setAttribute('aria-expanded', 'true');
    var x = document.querySelector('.t-lado-cerrar');
    if (x) x.focus();
  }
  function cerrarCarrito() {
    if (!document.body.classList.contains('carrito-abierto')) return;
    document.body.classList.remove('carrito-abierto');
    $('botonCarrito').setAttribute('aria-expanded', 'false');
  }
  /** El botón del carrito salta un poco al agregar algo (en el celular es la única señal además del aviso). */
  function saltar() {
    var b = $('botonCarrito');
    b.classList.remove('salta');
    void b.offsetWidth;
    b.classList.add('salta');
  }

  function totalesHtml() {
    var d = costoDespacho(), s = subtotal();
    return '<div class="totales"><span>Productos</span><span>' + monto(s, hayConversar()) + '</span>' +
      (S.entrega.tipo === 'despacho' ? '<span>Despacho' + (S.entrega.zona ? ' a ' + esc(S.entrega.zona) : '') + '</span><span>' + (S.entrega.zona ? G.clp(d) : '—') + '</span>' : '') +
      '<span class="total">' + (hayConversar() ? 'Total estimado' : 'Total') + '</span><span class="total">' + monto(s + d, hayConversar()) + '</span></div>';
  }

  // ---------- barra inferior (celular) y carrito ----------
  function pintarBarra() {
    pintarLado();
    pintarBoton();
    var b = $('barraPedido');
    var ver = S.paso !== 'listo' && S.lineas.length > 0;
    G.mostrar(b, ver);
    document.body.classList.toggle('con-barra', ver);
    if (!ver) return;
    var s = subtotal(), u = unidades(), min = S.cat.pedido_minimo;
    var faltaMinimo = min > 0 && s < min;
    var boton = textoSeguir();
    var nota = faltaMinimo ? 'Compra mínima ' + G.clp(min) : u + (u === 1 ? ' producto' : ' productos');
    b.innerHTML = '<div><button type="button" class="bp-texto" data-abrir-carrito><b>' + monto(s + costoDespacho(), hayConversar()) + '</b>' + esc(nota) + ' · <u>Ver pedido</u></button>' +
      (S.paso !== 'elegir' ? '<button type="button" class="btn sec" id="bpAtras">Atrás</button>' : '') +
      '<button type="button" class="btn" id="bpSeguir"' + (faltaMinimo || S.enviando ? ' disabled' : '') + '>' + (S.enviando ? 'Enviando…' : boton) + '</button></div>';
    $('bpSeguir').onclick = seguir;
    if ($('bpAtras')) $('bpAtras').onclick = atras;
  }

  function irPaso(p) {
    S.paso = p;
    pintar();
    window.scrollTo({ top: p === 'elegir' ? window.scrollY : $('tienda').offsetTop - 12, behavior: 'smooth' });
  }

  function atras() {
    leerFormulario();
    var i = S.pasos.indexOf(S.paso);
    if (i > 0) irPaso(S.pasos[i - 1]);
  }

  function seguir() {
    leerFormulario();
    var i = S.pasos.indexOf(S.paso);
    if (S.paso === 'elegir' && !S.lineas.length) return G.toast('Elige al menos un producto', 'error');
    if (S.paso === 'entrega') {
      var e = errorEntrega();
      if (e) return G.toast(e, 'error');
    }
    if (S.paso === 'datos') return enviar();
    irPaso(S.pasos[i + 1]);
  }

  // ---------- elegir ----------
  document.addEventListener('click', function (ev) {
    if (!S) return;
    var t = ev.target.closest('[data-mas],[data-menos],[data-elegir],[data-ver],[data-editar],[data-quitar],[data-mes],[data-dia],[data-quitar-ref],[data-foto],' +
      '[data-leer],[data-seguir],[data-atras],[data-abrir-carrito],[data-cerrar-carrito],[data-linea-mas],[data-linea-menos]');
    if (!t) return;
    if (t.hasAttribute('data-cerrar-carrito')) cerrarCarrito(); // si es un enlace, además navega
    else if (t.hasAttribute('data-abrir-carrito')) abrirCarrito();
    else if (t.hasAttribute('data-linea-mas')) cambiarLinea(t.getAttribute('data-linea-mas'), 1);
    else if (t.hasAttribute('data-linea-menos')) cambiarLinea(t.getAttribute('data-linea-menos'), -1);
    else if (t.hasAttribute('data-seguir')) { cerrarCarrito(); seguir(); }
    else if (t.hasAttribute('data-atras')) { cerrarCarrito(); atras(); }
    else if (t.hasAttribute('data-leer')) {
      var caja = t.closest('.t-desc-larga');
      S.abiertas[caja.getAttribute('data-cat')] = true;
      caja.classList.add('abierta');
    } else if (t.hasAttribute('data-foto')) verFoto(Number(t.getAttribute('data-foto')));
    else if (t.hasAttribute('data-ver')) configurar(t.getAttribute('data-ver'), null);
    else if (t.hasAttribute('data-mas')) cambiarSimple(t.getAttribute('data-mas'), 1);
    else if (t.hasAttribute('data-menos')) cambiarSimple(t.getAttribute('data-menos'), -1);
    else if (t.hasAttribute('data-elegir')) configurar(t.getAttribute('data-elegir'), null);
    else if (t.hasAttribute('data-editar')) {
      var l = S.lineas.filter(function (x) { return x.key === t.getAttribute('data-editar'); })[0];
      if (l) configurar(l.producto, l);
    } else if (t.hasAttribute('data-quitar')) {
      S.lineas = S.lineas.filter(function (x) { return x.key !== t.getAttribute('data-quitar'); });
      pintar();
    } else if (t.hasAttribute('data-mes')) { leerFormulario(); S.mes = t.getAttribute('data-mes'); pintarCalendario(); }
    else if (t.hasAttribute('data-dia')) { S.fecha = t.getAttribute('data-dia'); pintarCalendario(); pintarBarra(); }
    else if (t.hasAttribute('data-quitar-ref')) { S.refs.splice(Number(t.getAttribute('data-quitar-ref')), 1); pintarRefs(); }
  });

  document.addEventListener('keydown', function (ev) {
    if (S && ev.key === 'Escape' && document.body.classList.contains('carrito-abierto')) cerrarCarrito();
    if (S && (ev.key === 'Enter' || ev.key === ' ') && ev.target.hasAttribute && ev.target.hasAttribute('data-ver')) {
      ev.preventDefault();
      configurar(ev.target.getAttribute('data-ver'), null);
    }
  });

  function verFoto(i) {
    var g = $('galeria');
    if (!g || !g.children[i]) return;
    g.scrollTo({ left: g.children[i].offsetLeft - g.offsetLeft, behavior: 'smooth' });
  }

  function cambiarSimple(id, delta) {
    var p = S.prod[id];
    var l = S.lineas.filter(function (x) { return x.key === 's' + id; })[0];
    var actual = l ? l.cantidad : 0;
    var nuevo = actual + delta;
    if (delta > 0 && actual === 0) nuevo = p.minimo;          // el primer toque llega al mínimo
    if (delta < 0 && nuevo < p.minimo) nuevo = 0;              // bajo el mínimo, se quita
    if (delta > 0 && quedan(p) < nuevo - actual) return G.toast(p.stock > actual ? 'Solo quedan ' + p.stock : 'No quedan más', 'error');
    if (!l && nuevo > 0) S.lineas.push(l = { key: 's' + id, producto: id, cantidad: 0, opciones: {}, descripcion: '' });
    if (nuevo <= 0) S.lineas = S.lineas.filter(function (x) { return x !== l; });
    else l.cantidad = nuevo;
    pintar();
    if (delta > 0) saltar();
  }

  /** + y − de una línea del carrito (con sus opciones). Bajo el mínimo del producto, la línea se quita. */
  function cambiarLinea(key, delta) {
    var l = S.lineas.filter(function (x) { return x.key === key; })[0];
    if (!l) return;
    var p = S.prod[l.producto], nuevo = l.cantidad + delta;
    if (delta > 0 && quedan(p) < delta) return G.toast(p.stock > 0 ? 'Solo quedan ' + p.stock : 'No quedan más', 'error');
    if (nuevo < Math.max(1, p.minimo)) S.lineas = S.lineas.filter(function (x) { return x !== l; });
    else l.cantidad = nuevo;
    pintar();
  }

  /** Ventana para elegir opciones (y describir, si es personalizado). linea = la que se está cambiando. */
  function configurar(id, linea) {
    cerrarCarrito();
    var p = S.prod[id];
    var ops = opcionesDe(p);
    var simple = !configurable(p);
    if (simple && !linea) linea = S.lineas.filter(function (x) { return x.key === 's' + id; })[0] || null;
    var sel = linea ? Object.assign({}, linea.opciones) : {};
    var fotos = p.fotos.length ? p.fotos : [];
    var html = (fotos.length ? '<div class="t-galeria" id="galeria">' + fotos.map(function (u) {
      return '<img src="' + esc(u) + '" alt="' + esc(p.nombre) + '">';
    }).join('') + '</div>' + (fotos.length > 1 ? '<div class="t-miniaturas">' + fotos.map(function (u, i) {
      return '<button type="button" data-foto="' + i + '" aria-label="Foto ' + (i + 1) + '"><img src="' + esc(u) + '" alt=""></button>';
    }).join('') + '</div>' : '') : '') +
      '<h2 class="t-modal-nombre">' + esc(p.nombre) + '</h2><p class="t-modal-precio">' + precioTexto(p) + (p.unidad ? ' · ' + esc(p.unidad) : '') + '</p>' +
      (p.descripcion ? '<p class="t-modal-desc">' + esc(p.descripcion) + '</p>' : '') +
      (p.encargo_dias ? '<p class="t-detalle t-encargo">' + (p.stock > 0 ? 'Hay ' + p.stock + ' disponible' + (p.stock > 1 ? 's' : '') + '; si pides más, se elaboran en ' : 'Se elabora a pedido en ') + esc(p.plazo) + '.</p>' : '') +
      '<form id="fConfig">';
    if (p.variantes.length) {
      html += '<div class="campo"><span>' + esc(p.variante_nombre) + ' *</span><div class="opciones-pills">' + p.variantes.map(function (v) {
        return '<label class="pill"><input type="radio" name="variante" value="' + esc(v.valor) + '"' + (linea && linea.variante === v.valor ? ' checked' : '') + '>' +
          esc(v.valor) + (v.precio !== p.precio_desde || p.variantes.some(function (x) { return x.precio !== v.precio; }) ? ' <small>' + G.clp(v.precio) + '</small>' : '') + '</label>';
      }).join('') + '</div></div>';
    }
    ops.forEach(function (o) {
      html += '<div class="campo"><span>' + esc(o.campo) + (o.obligatorio ? ' *' : ' <small>(opcional)</small>') + '</span>';
      if (o.opciones.length) {
        html += '<div class="opciones-pills">' + o.opciones.map(function (x) {
          return '<label class="pill"><input type="radio" name="op_' + esc(o.id) + '" value="' + esc(x.valor) + '"' + (sel[o.id] === x.valor ? ' checked' : '') + '>' +
            esc(x.valor) + (x.recargo ? ' <small>+' + G.clp(x.recargo) + '</small>' : '') + '</label>';
        }).join('') + '</div>';
      } else {
        html += '<input type="text" name="op_' + esc(o.id) + '" maxlength="200" value="' + esc(sel[o.id] || '') + '">';
      }
      html += '</div>';
    });
    if (p.conversar) {
      html += '<label class="campo"><span>Cuéntanos tu idea</span><textarea name="descripcion" rows="4" maxlength="2000" placeholder="Diseño, colores, nombres, ocasión…">' +
        esc(linea ? linea.descripcion : '') + '</textarea><small>También puedes mandarnos fotos de lo que te gustaría en el último paso. ' +
        'No pagas todavía: lo conversamos por chat y te enviamos la propuesta con el precio final.</small></label>';
    } else if (p.personalizable) {
      html += '<label class="campo"><span>Cuéntanos qué quieres *</span><textarea name="descripcion" rows="4" maxlength="2000" placeholder="Diseño, colores, nombres, ocasión…">' +
        esc(linea ? linea.descripcion : '') + '</textarea><small>Después, al poner tus datos, puedes subir fotos de referencia.</small></label>';
    }
    var cant = linea ? linea.cantidad : p.minimo;
    html += '<div class="campo"><span>Cantidad' + (p.minimo > 1 ? ' <small>(mínimo ' + p.minimo + ')</small>' : '') + '</span>' +
      '<span class="contador grande"><button type="button" id="cMenos">−</button><input type="number" id="cCant" min="' + p.minimo + '" value="' + cant + '" inputmode="numeric"><button type="button" id="cMas">+</button></span></div>' +
      '<div id="cError" class="alerta error oculto"></div>' +
      '<button class="btn ancho" id="cOk">' + (linea ? 'Guardar cambios' : 'Agregar al pedido') + ' · <span id="cTotal"></span></button></form>';
    G.modal.abrir(html, true);

    var f = $('fConfig');
    function leer() {
      var opciones = {};
      ops.forEach(function (o) {
        var el = o.opciones.length ? f.querySelector('input[name="op_' + o.id + '"]:checked') : f.querySelector('[name="op_' + o.id + '"]');
        var v = el ? String(el.value || '').trim() : '';
        if (v) opciones[o.id] = v;
      });
      var va = f.querySelector('input[name=variante]:checked');
      return {
        variante: va ? va.value : '',
        opciones: opciones,
        descripcion: p.personalizable ? f.querySelector('[name=descripcion]').value.trim() : '',
        cantidad: Math.max(0, Math.floor(Number($('cCant').value) || 0))
      };
    }
    function total() {
      var x = leer();
      var n = x.cantidad * precioLinea({ producto: id, variante: x.variante, opciones: x.opciones });
      $('cTotal').textContent = p.conversar ? (n ? 'desde ' + G.clp(n) : 'precio a conversar') : G.clp(n);
    }
    f.addEventListener('input', total);
    f.addEventListener('change', total);
    $('cMenos').onclick = function () { $('cCant').value = Math.max(p.minimo, (Number($('cCant').value) || 0) - 1); total(); };
    $('cMas').onclick = function () { $('cCant').value = (Number($('cCant').value) || 0) + 1; total(); };
    total();
    f.onsubmit = function (ev) {
      ev.preventDefault();
      var x = leer(), errores = [];
      if (p.variantes.length && !x.variante) errores.push('Elige ' + p.variante_nombre.toLowerCase() + '.');
      ops.forEach(function (o) { if (o.obligatorio && !x.opciones[o.id]) errores.push('Elige ' + o.campo.toLowerCase() + '.'); });
      if (p.personalizable && !p.conversar && x.descripcion.length < 10) errores.push('Cuéntanos con más detalle lo que quieres.');
      if (x.cantidad < p.minimo) errores.push('La cantidad mínima es ' + p.minimo + '.');
      var disponibles = quedan(p) + (linea ? linea.cantidad : 0);
      if (x.cantidad > disponibles) errores.push(disponibles > 0 ? 'Solo quedan ' + disponibles + '.' : 'No quedan más.');
      if (errores.length) { $('cError').textContent = errores.join(' '); G.mostrar('cError', true); return; }
      if (linea) Object.assign(linea, x);
      else S.lineas.push(Object.assign({ key: simple ? 's' + id : 'l' + (S.sig++), producto: id }, x));
      G.modal.cerrar();
      pintar();
      if (!linea) saltar();
      G.toast(linea ? 'Listo ✓' : 'Agregado a tu pedido ✓');
    };
  }

  // ---------- entrega y fecha ----------
  function entregaHtml() {
    var cat = S.cat, html = '';
    if (cat.entregas.length) {
      html += '<div class="card"><h2>¿Cómo lo recibes?</h2><div class="op-entrega">';
      if (cat.entregas.indexOf('retiro') >= 0) {
        html += '<label class="op-card"><input type="radio" name="entrega" value="retiro"' + (S.entrega.tipo === 'retiro' ? ' checked' : '') + '>' +
          '<div><b>Retiro</b><div class="muted">' + esc(cat.retiro_texto || 'Te contamos dónde retirar.') + '</div></div></label>';
      }
      if (cat.entregas.indexOf('despacho') >= 0) {
        var desde = Math.min.apply(null, cat.zonas.map(function (z) { return z.costo; }));
        html += '<label class="op-card"><input type="radio" name="entrega" value="despacho"' + (S.entrega.tipo === 'despacho' ? ' checked' : '') + '>' +
          '<div><b>Despacho</b> <span class="muted">' + (desde > 0 ? 'desde ' + G.clp(desde) : '') + '</span>' +
          (cat.despacho_texto ? '<div class="muted">' + esc(cat.despacho_texto) + '</div>' : '') + '</div></label>';
      }
      html += '</div><div id="datosDespacho" class="' + (S.entrega.tipo === 'despacho' ? '' : 'oculto') + '" style="margin-top:1em">' +
        '<label class="campo"><span>Comuna o zona</span><select id="eZona"><option value="">Elige…</option>' + cat.zonas.map(function (z) {
          return '<option value="' + esc(z.nombre) + '"' + (S.entrega.zona === z.nombre ? ' selected' : '') + '>' + esc(z.nombre) + ' · ' + G.clp(z.costo) + '</option>';
        }).join('') + '</select></label>' +
        '<label class="campo"><span>Dirección</span><input type="text" id="eDireccion" maxlength="300" autocomplete="street-address" placeholder="Calle, número, depto." value="' + esc(S.entrega.direccion) + '"></label></div></div>';
    }
    if (cat.pide_fecha) {
      html += '<div class="card"><h2>¿Para qué día?</h2><div id="calendario"></div></div>';
    }
    return html;
  }

  function conectarEntrega() {
    document.querySelectorAll('input[name=entrega]').forEach(function (r) {
      r.onchange = function () { S.entrega.tipo = r.value; G.mostrar('datosDespacho', r.value === 'despacho'); pintarBarra(); };
    });
    if ($('eZona')) $('eZona').onchange = function () { S.entrega.zona = this.value; pintarBarra(); };
    if (S.cat.pide_fecha) pintarCalendario();
  }

  /** Un día sirve si el motor lo marcó libre y calza con lo que lleva el carrito (los productos a pedido corren la fecha). */
  function fechaOk(d) {
    var dias = diasEncargo();
    var tope = dias > 0 ? Math.max(S.cat.horizonte, dias + S.cat.margen_encargo) : S.cat.horizonte;
    if (!(d.ok || d.motivo === 'lejos') || d.i > tope || d.i < dias) return false;
    return d.libres === null || d.libres >= capacidad();
  }

  function pintarCalendario() {
    var cont = $('calendario');
    if (!cont) return;
    var fechas = S.cat.fechas;
    if (!fechas.length) { cont.innerHTML = '<p class="muted">No hay fechas disponibles por ahora.</p>'; return; }
    var porFecha = {};
    fechas.forEach(function (d) { porFecha[d.fecha] = d; });
    if (S.fecha && !(porFecha[S.fecha] && fechaOk(porFecha[S.fecha]))) S.fecha = '';
    var meses = [];
    fechas.forEach(function (d) { var m = d.fecha.slice(0, 7); if (meses.indexOf(m) < 0) meses.push(m); });
    if (!S.mes || meses.indexOf(S.mes) < 0) {
      var primera = fechas.filter(fechaOk)[0];
      S.mes = (S.fecha || (primera ? primera.fecha : fechas[0].fecha)).slice(0, 7);
    }
    var i = meses.indexOf(S.mes);
    var p = S.mes.split('-');
    var inicio = new Date(Number(p[0]), Number(p[1]) - 1, 1);
    var hueco = (inicio.getDay() + 6) % 7; // semana desde el lunes
    var diasMes = new Date(Number(p[0]), Number(p[1]), 0).getDate();
    var html = '<div class="cal"><div class="cal-cab">' +
      '<button type="button" ' + (i > 0 ? 'data-mes="' + meses[i - 1] + '"' : 'disabled') + ' aria-label="Mes anterior">‹</button>' +
      '<b>' + G.MESES[Number(p[1]) - 1] + ' ' + p[0] + '</b>' +
      '<button type="button" ' + (i < meses.length - 1 ? 'data-mes="' + meses[i + 1] + '"' : 'disabled') + ' aria-label="Mes siguiente">›</button></div>' +
      '<div class="cal-grid">' + ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(function (d) { return '<span class="dsem">' + d + '</span>'; }).join('');
    for (var k = 0; k < hueco; k++) html += '<span></span>';
    for (var dia = 1; dia <= diasMes; dia++) {
      var f = S.mes + '-' + String(dia).padStart(2, '0');
      var d = porFecha[f];
      var ok = d && fechaOk(d);
      var titulo = !d ? '' : ok ? (d.libres !== null ? 'Quedan cupos' : 'Disponible') : d.motivo === 'sin_cupo' ? 'Sin cupo' : d.ok || d.motivo === 'lejos' ? 'Antes no alcanzamos a tenerlo' : 'Sin entregas';
      html += '<button type="button" class="' + (f === S.fecha ? 'sel' : '') + (d && d.motivo === 'sin_cupo' ? ' lleno' : '') + '"' +
        (ok ? ' data-dia="' + f + '"' : ' disabled') + (titulo ? ' title="' + titulo + '"' : '') + '>' + dia + '</button>';
    }
    var dias = diasEncargo();
    html += '</div></div>' + (dias > S.cat.anticipacion ? '<p class="t-detalle t-encargo" style="text-align:center;margin-top:10px">Tu pedido lleva productos a pedido: la entrega puede ser desde el ' + esc(G.fechaLarga(G.sumarDias(S.cat.fechas[0].fecha, dias))) + '.</p>' : '') + '<p class="cal-elegida">' + (S.fecha ? 'Entrega: <b>' + esc(G.fechaLarga(S.fecha)) + '</b>' : '<span class="muted">Toca un día disponible.</span>') + '</p>';
    cont.innerHTML = html;
  }

  function errorEntrega() {
    var cat = S.cat;
    if (cat.entregas.length > 1 && !S.entrega.tipo) return 'Elige si retiras o te lo enviamos';
    if (S.entrega.tipo === 'despacho') {
      if (!S.entrega.zona) return 'Elige la comuna o zona de despacho';
      if (S.entrega.direccion.trim().length < 5) return 'Escribe la dirección de despacho';
    }
    if (cat.pide_fecha && !S.fecha) return 'Elige el día de entrega';
    return '';
  }

  // ---------- datos y pago ----------
  function datosHtml() {
    var cat = S.cat, c = S.cliente, html = '';
    html += '<div class="card"><h2>Tus datos</h2><form id="fDatos" autocomplete="on" onsubmit="return false">' +
      '<label class="campo"><span>Nombre *</span><input type="text" id="dNombre" maxlength="80" autocomplete="name" value="' + esc(c.nombre) + '"></label>' +
      '<div class="dos"><label class="campo"><span>WhatsApp' + (cat.cliente.telefono === 'obligatorio' ? ' *' : '') + '</span>' +
      '<input type="tel" id="dTelefono" autocomplete="tel" placeholder="+56 9 1234 5678" value="' + esc(c.telefono) + '"></label>' +
      (cat.cliente.instagram !== 'no' ? '<label class="campo"><span>Instagram' + (cat.cliente.instagram === 'obligatorio' ? ' *' : '') + '</span>' +
        '<input type="text" id="dInstagram" autocapitalize="none" placeholder="@tuusuario" value="' + esc(c.instagram) + '"></label>' : '') + '</div>' +
      (hayConversar() && canales().length > 1 ? '<div class="campo"><span>¿Por dónde prefieres conversar tu diseño? *</span><div class="opciones-pills">' +
        [['whatsapp', 'WhatsApp'], ['instagram', 'Instagram']].map(function (x) {
          return '<label class="pill"><input type="radio" name="contacto" value="' + x[0] + '"' + (S.contacto === x[0] ? ' checked' : '') + '>' + x[1] + '</label>';
        }).join('') + '</div></div>' : '') +
      '<label class="campo"><span>¿Algo más que debamos saber?</span><textarea id="dComentario" rows="2" maxlength="1000">' + esc(S.comentario) + '</textarea></label>' +
      '<label class="trampa" aria-hidden="true">No escribas aquí <input type="text" id="dWeb" tabindex="-1" autocomplete="off"></label></form></div>';

    if (hayPersonalizado()) {
      html += '<div class="card"><h2>Fotos de referencia' + (hayConversar() ? '' : ' <small class="muted">(opcional)</small>') + '</h2>' +
        '<p class="muted">' + (hayConversar() ? 'Sube fotos de lo que te gustaría (hasta ' + cat.max_referencias + '). Con tus fotos o con lo que nos contaste nos basta para empezar a conversar.'
          : 'Si tienes ideas o ejemplos, súbelos aquí (hasta ' + cat.max_referencias + ').') + '</p>' +
        '<div class="refs" id="refs"></div>' +
        '<label class="btn sec chico subir" id="btnRefs">Subir fotos<input type="file" id="dRefs" accept="image/*" multiple></label></div>';
    }

    html += '<div class="card t-carrito"><h2>Resumen</h2>' + lineasHtml(false) + '<hr class="separador">' + entregaResumen() + totalesHtml() + '</div>';

    if (hayConversar()) {
      html += '<div class="card"><h2>Pago</h2><p>No pagas todavía. Te escribiremos para conversar tu diseño y, cuando estés de acuerdo con la propuesta, te enviamos el enlace para pagar.</p></div>';
    } else if (cat.pago.texto || cat.pago.banco || cat.pago.comprobante) {
      html += '<div class="card"><h2>Pago</h2>' + (cat.pago.texto ? '<p>' + esc(cat.pago.texto) + '</p>' : '') +
        (cat.pago.banco ? '<div class="banco">' + esc(cat.pago.banco) + '</div><div class="acciones" style="margin:.6em 0 1em"><button type="button" class="btn sec chico" id="copiarBanco">Copiar datos</button></div>' : '');
      if (cat.pago.comprobante) {
        html += '<div class="campo"><span>Comprobante <small>(opcional, también puedes subirlo después)</small></span>' +
          '<div class="acciones"><label class="btn sec chico subir">' + (S.comprobante ? 'Cambiar comprobante' : 'Subir comprobante') +
          '<input type="file" id="dComprobante" accept="image/*,application/pdf"></label>' +
          '<span class="muted" id="dComprobanteTxt">' + (S.comprobante ? '✓ ' + esc(S.comprobante.nombre) : '') + '</span></div></div>';
      }
      html += '</div>';
    }
    html += '<div id="dErrores" class="alerta error oculto"></div>';
    return html;
  }

  function entregaResumen() {
    var e = S.entrega, partes = [];
    if (e.tipo === 'retiro') partes.push('<b>Retiro</b>' + (S.cat.retiro_texto ? ' · ' + esc(S.cat.retiro_texto) : ''));
    else if (e.tipo === 'despacho') partes.push('<b>Despacho</b> a ' + esc(e.direccion) + ', ' + esc(e.zona));
    else partes.push('<b>Entrega</b>: la coordinamos por WhatsApp');
    if (S.cat.pide_fecha && S.fecha) partes.push('<b>Día</b>: ' + esc(G.fechaLarga(S.fecha)));
    return '<div class="t-detalle" style="margin-bottom:.8em">' + partes.join('<br>') + '</div>';
  }

  function conectarDatos() {
    if ($('copiarBanco')) $('copiarBanco').onclick = function () { G.copiar(S.cat.pago.banco, 'Datos copiados ✓'); };
    if ($('dComprobante')) $('dComprobante').onchange = function () {
      var f = this.files[0];
      if (!f) return;
      G.leerArchivo(f).then(function (a) {
        S.comprobante = a;
        $('dComprobanteTxt').textContent = '✓ ' + a.nombre;
      }).catch(function (e) { G.toast(e.message, 'error'); });
    };
    if ($('dRefs')) {
      pintarRefs();
      $('dRefs').onchange = function () {
        var archivos = Array.prototype.slice.call(this.files);
        this.value = '';
        archivos.slice(0, Math.max(0, S.cat.max_referencias - S.refs.length)).forEach(function (f) {
          G.leerImagen(f, 1600).then(function (a) {
            if (S.refs.length < S.cat.max_referencias) { S.refs.push(a); pintarRefs(); }
          }).catch(function (e) { G.toast(e.message, 'error'); });
        });
      };
    }
  }

  function pintarRefs() {
    if (!$('refs')) return;
    $('refs').innerHTML = S.refs.map(function (a, i) {
      return '<div class="ref"><img src="' + esc(a.vista) + '" alt=""><button type="button" data-quitar-ref="' + i + '" aria-label="Quitar">×</button></div>';
    }).join('');
    G.mostrar('btnRefs', S.refs.length < S.cat.max_referencias);
  }

  function leerFormulario() {
    if ($('eDireccion')) S.entrega.direccion = $('eDireccion').value;
    if ($('dNombre')) {
      S.cliente.nombre = $('dNombre').value;
      S.cliente.telefono = $('dTelefono').value;
      if ($('dInstagram')) S.cliente.instagram = $('dInstagram').value;
      var ct = document.querySelector('input[name=contacto]:checked');
      if (ct) S.contacto = ct.value;
      S.comentario = $('dComentario').value;
    }
  }

  function enviar() {
    if (S.enviando) return;
    var c = S.cliente, cat = S.cat, errores = [];
    if (c.nombre.trim().length < 2) errores.push('Escribe tu nombre.');
    if (cat.cliente.telefono === 'obligatorio' && !c.telefono.trim()) errores.push('Escribe tu WhatsApp.');
    if (cat.cliente.instagram === 'obligatorio' && !c.instagram.trim()) errores.push('Escribe tu Instagram.');
    var conversar = hayConversar();
    var contacto = canales().length === 1 ? 'whatsapp' : S.contacto;
    if (conversar) {
      if (!contacto) errores.push('Elige por dónde prefieres conversar tu diseño.');
      else if (contacto === 'whatsapp' && !c.telefono.trim() && cat.cliente.telefono !== 'obligatorio') errores.push('Escribe tu WhatsApp para conversar tu diseño.');
      else if (contacto === 'instagram' && !c.instagram.trim() && cat.cliente.instagram !== 'obligatorio') errores.push('Escribe tu Instagram para conversar tu diseño.');
      var sinIdea = S.lineas.some(function (l) { return S.prod[l.producto].conversar && String(l.descripcion || '').trim().length < 10; });
      if (sinIdea && !S.refs.length) errores.push('Cuéntanos tu idea o sube al menos una foto de referencia.');
    }
    if (errores.length) return mostrarErrores(errores);
    G.mostrar('dErrores', false);
    var datos = {
      items: S.lineas.map(function (l) { return { producto: l.producto, cantidad: l.cantidad, variante: l.variante || '', opciones: l.opciones, descripcion: l.descripcion }; }),
      entrega: S.entrega, fecha: S.fecha, cliente: c, comentario: S.comentario, web: $('dWeb') ? $('dWeb').value : '',
      contacto: conversar ? contacto : '',
      archivos: {
        comprobante: S.comprobante && !conversar ? { nombre: S.comprobante.nombre, tipo: S.comprobante.tipo, base64: S.comprobante.base64 } : null,
        referencias: hayPersonalizado() ? S.refs.map(function (a) { return { nombre: a.nombre, tipo: a.tipo, base64: a.base64 }; }) : []
      }
    };
    S.enviando = true;
    pintarBarra();
    G.api('publico.pedir', datos, { n: S.slug }).then(function (r) {
      S.enviando = false;
      S.listo = r;
      guardar(r);
      S.paso = 'listo';
      pintar();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }).catch(function (e) {
      S.enviando = false;
      pintarBarra();
      mostrarErrores(e.errores && e.errores.length ? e.errores : [e.message]);
    });
  }

  function mostrarErrores(lista) {
    var el = $('dErrores');
    el.innerHTML = lista.length > 1 ? '<ul>' + lista.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : esc(lista[0]);
    G.mostrar(el, true);
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  // ---------- listo ----------
  function mensajeWhatsapp(r, url) {
    var p = r.pedido;
    var lineas = p.items.map(function (it) {
      var d = it.detalle ? Object.keys(it.detalle.opciones || {}).map(function (k) { return it.detalle.opciones[k]; }).join(', ') : '';
      return '• ' + it.cantidad + ' × ' + it.nombre + (d ? ' (' + d + ')' : '') + (it.detalle && it.detalle.a_pedido ? ' · a pedido' : '');
    });
    var entrega = p.entrega === 'despacho' ? 'Despacho a ' + p.zona : p.entrega === 'retiro' ? 'Retiro' : 'Por coordinar';
    return '¡Hola ' + (S.m.nombre || '') + '! Acabo de ' + (p.conversar ? 'enviarte la solicitud ' : 'hacer el pedido ') + p.id + ' 🛍️\n' + lineas.join('\n') +
      '\n' + (p.conversar ? 'Total estimado: ' : 'Total: ') + (p.conversar && !p.total ? 'a conversar' : G.clp(p.total)) + '\nEntrega: ' + entrega + (p.fecha_entrega ? ' · ' + G.fechaLarga(p.fecha_entrega) : '') +
      '\nMi pedido: ' + url;
  }

  function listoHtml() {
    var r = S.listo, p = r.pedido, m = S.m;
    var url = G.urlPedido(S.slug, p.id, r.token);
    var msg = mensajeWhatsapp(r, url);
    var contacto = m.whatsapp
      ? '<a class="btn wa ancho" target="_blank" rel="noopener" href="' + esc(G.waLink(m.whatsapp, msg)) + '">Avisar por WhatsApp</a>'
      : m.instagram ? '<div class="acciones" style="justify-content:center"><button type="button" class="btn" id="lCopiarMsg">Copiar mensaje</button>' +
        '<a class="btn sec" target="_blank" rel="noopener" href="https://ig.me/m/' + esc(m.instagram) + '">Abrir Instagram</a></div>' : '';
    var canal = p.contacto === 'instagram' ? 'Instagram' : 'WhatsApp';
    var html = p.conversar
      ? '<div class="card t-listo"><div class="icono">✅</div><h2>¡Solicitud recibida!</h2>' +
        '<p>Tu número es <b>' + esc(p.id) + '</b>. ' + esc(m.nombre || 'La tienda') + ' te escribirá por <b>' + canal + '</b> para conversar tu diseño.</p>' +
        '<p class="muted">No pagas todavía: cuando estés de acuerdo con la propuesta te enviamos el precio final y cómo pagar.</p>' +
        (contacto ? '<p class="muted">Si quieres adelantarte, escríbele tú:</p>' + contacto : '') +
        '<hr class="separador"><p class="muted">Con este enlace puedes ver tu solicitud:</p>'
      : '<div class="card t-listo"><div class="icono">✅</div><h2>¡Pedido recibido!</h2>' +
        '<p>Tu número de pedido es <b>' + esc(p.id) + '</b>. Total: <b>' + G.clp(p.total) + '</b>.</p>' +
        (contacto ? '<p class="muted">Para terminar, avísale a ' + esc(m.nombre || 'la tienda') + ':</p>' + contacto : '') +
        '<hr class="separador"><p class="muted">Con este enlace puedes ver cómo va tu pedido' + (S.cat.pago.comprobante && !p.comprobantes ? ' y subir el comprobante de pago' : '') + ':</p>';
    html +=
      '<div class="acciones" style="justify-content:center"><a class="btn sec" href="' + esc(url) + '">Ver mi pedido</a>' +
      '<button type="button" class="btn sec" id="lCopiar">Copiar enlace</button></div>' +
      '<p style="margin-top:1.4em"><button type="button" class="boton-texto" id="lOtro">Hacer otro pedido</button></p></div>';
    setTimeout(function () {
      if ($('lCopiar')) $('lCopiar').onclick = function () { G.copiar(url, 'Enlace copiado ✓'); };
      if ($('lCopiarMsg')) $('lCopiarMsg').onclick = function () { G.copiar(msg, 'Mensaje copiado ✓'); };
      if ($('lOtro')) $('lOtro').onclick = function () { location.reload(); };
    });
    return html;
  }

  // ---------- pedidos guardados en este teléfono ----------
  function guardados() {
    try { return JSON.parse(localStorage.getItem('gestia:pedidos:' + S.slug) || '[]'); } catch (e) { return []; }
  }
  function guardar(r) {
    var lista = guardados().filter(function (x) { return x.id !== r.pedido.id; });
    lista.unshift({ id: r.pedido.id, t: r.token, fecha: r.pedido.fecha_entrega || '' });
    try { localStorage.setItem('gestia:pedidos:' + S.slug, JSON.stringify(lista.slice(0, 5))); } catch (e) { }
  }
})();
