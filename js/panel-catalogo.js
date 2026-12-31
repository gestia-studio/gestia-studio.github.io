/* Plantilla Catálogo · panel del dueño: resumen, pedidos, catálogo y ajustes de entrega, fechas, pago y mensajes. */
(function () {
  var G = window.Gestia, $ = G.$, esc = G.esc;
  var F = { estado: 'activos', pago: '', buscar: '', orden: 'recientes' }; // filtros de la lista de pedidos
  var zonas = [], bloqueadas = [];                                           // se editan en Ajustes antes de guardar
  var DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  var DIA_NUM = [1, 2, 3, 4, 5, 6, 0];                                       // posición → número de día (0 = domingo)

  G.panelCatalogo = {
    pintar: pintar, pintarInicio: pintarInicio, datosAjustes: datosAjustes,
    // lo que usa la agenda (panel-agenda.js)
    u: { chipEstado: chipEstado, chipPago: chipPago, chipsPedido: chipsPedido, telefono: telefono, activo: activo, resumenItems: resumenItems, refrescar: refrescar, bloqueo: bloqueo }
  };

  function D() { return G.panel.datos(); }
  function C() { return D().ajustes.catalogo; }
  function llamar(accion, datos) { return G.panel.llamar(accion, datos); }
  function hoy() { return D().hoy; }

  function pintar() {
    pintarInicio();
    pintarPedidos();
    pintarCatalogo();
    pintarAjustes();
    if (G.panelAgenda) G.panelAgenda.pintar();
  }

  /** Después de cambiar pedidos: inicio, lista y agenda. */
  function refrescar() {
    pintarInicio();
    pintarPedidos();
    if (G.panelAgenda) G.panelAgenda.pintar();
  }

  /** La agenda bloqueó o abrió un día: que Ajustes no lo deshaga al guardar. */
  function bloqueo(f, si) {
    bloqueadas = bloqueadas.filter(function (x) { return x !== f; });
    if (si) bloqueadas.push(f);
    bloqueadas.sort();
    if ($('acBloqueadas')) pintarBloqueadas();
  }

  // ---------- utilidades ----------
  var COLOR_ESTADO = { 'Nuevo': 'marca', 'Confirmado': 'azul', 'En preparación': 'aviso', 'Listo': 'ok', 'Entregado': '', 'Cancelado': 'error' };
  var COLOR_PAGO = { 'Pendiente': 'aviso', 'Comprobante recibido': 'azul', 'Pagado': 'ok' };
  function chipEstado(e) { return '<span class="chip ' + (COLOR_ESTADO[e] || '') + '">' + esc(e) + '</span>'; }
  function chipPago(p) { return '<span class="chip ' + (COLOR_PAGO[p] || '') + '">' + esc(p === 'Comprobante recibido' ? 'Revisar pago' : p) + '</span>'; }
  /** Personalizado que se conversa y todavía sin propuesta aceptada: no se cobra aún. */
  function porConversar(p) { return !!p.conversar && p.estado === 'Nuevo'; }
  function chipsPedido(p) { return porConversar(p) ? '<span class="chip propuesta">Por conversar</span>' : chipEstado(p.estado) + chipPago(p.pago); }
  function telefono(t) { return t ? '+' + String(t).replace(/^56(9)(\d{4})(\d{4})$/, '56 $1 $2 $3') : ''; }
  function esUrl(x) { return /^https?:\/\//.test(x); }
  function activo(p) { return p.estado !== 'Entregado' && p.estado !== 'Cancelado'; }
  function opcionesHtml(lista, actual) {
    return lista.map(function (x) {
      var v = Array.isArray(x) ? x[0] : x, t = Array.isArray(x) ? x[1] : x;
      return '<option value="' + esc(v) + '"' + (String(v) === String(actual) ? ' selected' : '') + '>' + esc(t) + '</option>';
    }).join('');
  }
  function errorEn(id, e) {
    if (e.codigo === 'validacion' || e.codigo === 'no_existe') { $(id).textContent = e.message; G.mostrar(id, true); }
    else G.panel.manejar(e);
  }

  // ---------- inicio: resumen ----------
  function cuentas() {
    var ps = D().pedidos, h = hoy(), semana = G.sumarDias(h, 7);
    var vivos = ps.filter(function (p) { return p.estado !== 'Cancelado'; });
    return {
      nuevos: ps.filter(function (p) { return p.estado === 'Nuevo'; }).length,
      pagos: vivos.filter(function (p) { return p.pago === 'Comprobante recibido'; }).length,
      semana: vivos.filter(function (p) { return activo(p) && p.fecha_entrega && p.fecha_entrega >= h && p.fecha_entrega <= semana; }).length,
      cobrar: vivos.filter(function (p) { return p.pago !== 'Pagado' && !porConversar(p); }).reduce(function (s, p) { return s + p.total; }, 0)
    };
  }

  var KPIS = [
    { k: 'nuevos', t: 'Pedidos nuevos', f: { estado: 'Nuevo', pago: '', orden: 'recientes' } },
    { k: 'pagos', t: 'Pagos por revisar', f: { estado: '', pago: 'Comprobante recibido', orden: 'recientes' } },
    { k: 'semana', t: 'Entregas en los próximos 7 días', f: { estado: 'activos', pago: '', orden: 'entrega' } },
    { k: 'cobrar', t: 'Por cobrar', f: { estado: '', pago: 'porcobrar', orden: 'recientes' } }
  ];

  function kpisHtml() {
    var c = cuentas();
    return '<div class="kpis">' + KPIS.map(function (x, i) {
      return '<div class="kpi' + (x.f ? ' click' : '') + '" data-kpi="' + i + '"><b>' + (x.k === 'cobrar' ? G.clp(c.cobrar) : c[x.k]) + '</b><span>' + x.t + '</span></div>';
    }).join('') + '</div>';
  }

  function pintarInicio() {
    var c = cuentas();
    var ins = $('insigniaNuevos');
    ins.textContent = c.nuevos;
    G.mostrar(ins, c.nuevos > 0);
    $('inicioResumen').innerHTML = primerosPasosHtml() + kpisHtml() + (G.panelNumeros ? '<div id="inicioNumeros"></div>' : '');
    if (G.panelNumeros) G.panelNumeros.pintar();
  }

  /** Lista para dejar la página lista para vender. Desaparece cuando está todo hecho. */
  function primerosPasosHtml() {
    var a = D().ajustes, c = C(), prods = D().catalogo.productos;
    var pasos = [
      { ok: !!a.logo || a.color_principal !== '#b4532a', t: 'Tu marca: logo y colores', d: 'Sube tu logo y elige los colores y el estilo de tu página.', ir: 'ajustes', a: 'ajMarca', b: 'Ir a mi marca' },
      { ok: prods.some(function (p) { return p.foto; }), t: 'Tu primer producto con foto', d: 'Con nombre, precio y una buena foto. Después agregas el resto.', ir: 'catalogo', b: 'Agregar productos' },
      { ok: (c.retiro && !!c.retiro_texto.trim()) || (c.despacho && c.zonas.length > 0), t: 'Cómo entregas', d: 'Dónde se retira o a qué comunas despachas y cuánto cuesta.', ir: 'ajustes', a: 'acEntregaCard', b: 'Configurar entrega' },
      { ok: !!c.banco_texto.trim(), t: 'Cómo te pagan', d: 'Tus datos para transferir: tus clientes los ven al pedir.', ir: 'ajustes', a: 'acPagoCard', b: 'Agregar datos de pago' },
      { ok: !!a.enlace_compartido || D().pedidos.length > 0, t: 'Comparte tu enlace', d: 'En tu bio de Instagram, en WhatsApp o con el código QR.', compartir: true, b: 'Copiar mi enlace' }
    ];
    var hechos = pasos.filter(function (p) { return p.ok; }).length;
    if (hechos === pasos.length) return '';
    var siguiente = pasos.filter(function (p) { return !p.ok; })[0];
    return '<div class="card primeros-pasos"><div class="fila-titulo"><h2>Primeros pasos</h2><span class="chip marca">' + hechos + ' de ' + pasos.length + '</span></div>' +
      '<div class="pp-barra"><i style="width:' + Math.round(hechos * 100 / pasos.length) + '%"></i></div><ol class="pp-lista">' + pasos.map(function (p) {
        var actual = p === siguiente;
        return '<li class="' + (p.ok ? 'hecho' : actual ? 'actual' : '') + '"><span class="pp-check">' + (p.ok ? '✓' : '') + '</span><div><b>' + esc(p.t) + '</b>' +
          (actual ? '<div class="muted">' + esc(p.d) + '</div><div style="margin-top:.5em">' + (p.compartir
            ? '<button type="button" class="btn chico" id="ppCompartir">' + esc(p.b) + '</button>'
            : '<button type="button" class="btn chico" data-ir="' + p.ir + '"' + (p.a ? ' data-a="' + p.a + '"' : '') + '>' + esc(p.b) + '</button>') + '</div>' : '') +
          '</div></li>';
      }).join('') + '</ol></div>';
  }

  document.addEventListener('click', function (e) {
    if (!e.target.closest('#ppCompartir') || !D()) return;
    G.copiar(G.urlPublica(G.panel.slug), 'Enlace copiado ✓ Pégalo en tu Instagram o WhatsApp');
    G.panel.marcarCompartido();
  });

  document.addEventListener('click', function (e) {
    var k = e.target.closest('[data-kpi]');
    if (!k || !D()) return;
    var x = KPIS[Number(k.getAttribute('data-kpi'))];
    if (!x.f) return;
    Object.assign(F, x.f, { buscar: '' });
    G.panel.irA('pedidos');
    pintarPedidos();
  });

  // ---------- pedidos ----------
  function filtrados() {
    var q = F.buscar.trim().toLowerCase();
    var lista = D().pedidos.filter(function (p) {
      if (F.estado === 'activos' ? !activo(p) : F.estado && p.estado !== F.estado) return false;
      if (F.pago === 'porcobrar' ? p.pago === 'Pagado' || p.estado === 'Cancelado' || porConversar(p) : F.pago && p.pago !== F.pago) return false;
      if (q && [p.id, p.nombre, p.telefono, p.instagram].join(' ').toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
    if (F.orden === 'entrega') {
      lista = lista.slice().sort(function (a, b) {
        return (a.fecha_entrega || '9999').localeCompare(b.fecha_entrega || '9999') || a.id.localeCompare(b.id);
      });
    }
    return lista;
  }

  function resumenItems(p) {
    return p.items.map(function (i) { return i.cantidad + '× ' + i.nombre; }).join(', ');
  }

  function filaPedido(p) {
    var entrega = p.entrega === 'despacho' ? 'Despacho ' + p.zona : p.entrega === 'retiro' ? 'Retiro' : 'Por coordinar';
    return '<button class="ped-fila" data-pedido="' + esc(p.id) + '"><div class="pf-izq">' +
      '<div class="pf-titulo">' + esc(p.id) + ' · ' + esc(p.nombre) + '</div>' +
      '<div class="pf-meta">' + esc(resumenItems(p)) + '</div>' +
      '<div class="pf-meta">' + esc(entrega) + (p.fecha_entrega ? ' · ' + esc(G.fechaLarga(p.fecha_entrega)) : '') + '</div></div>' +
      '<div class="pf-der"><b>' + G.clp(p.total) + '</b><div class="pf-chips">' + chipsPedido(p) + '</div></div></button>';
  }

  function pintarPedidos() {
    var d = D();
    var sec = $('p-pedidos');
    if (!sec.dataset.listo) {
      sec.innerHTML = '<div id="kpisPedidos"></div><div class="herramientas">' +
        '<input type="search" id="fBuscar" placeholder="Buscar nombre, número o teléfono">' +
        '<select id="fEstado"></select><select id="fPago"></select>' +
        '<select id="fOrden"><option value="recientes">Más recientes</option><option value="entrega">Por día de entrega</option></select>' +
        '<span class="espacio"></span><button class="btn sec chico" id="btnRecargar">↻ Actualizar</button></div><div id="listaPedidos"></div>';
      sec.dataset.listo = '1';
      $('fBuscar').oninput = function () { F.buscar = this.value; pintarLista(); };
      $('fEstado').onchange = function () { F.estado = this.value; pintarLista(); };
      $('fPago').onchange = function () { F.pago = this.value; pintarLista(); };
      $('fOrden').onchange = function () { F.orden = this.value; pintarLista(); };
      $('btnRecargar').onclick = recargarPedidos;
    }
    $('fEstado').innerHTML = opcionesHtml([['activos', 'Por atender'], ['', 'Todos los estados']].concat(d.estados), F.estado);
    $('fPago').innerHTML = opcionesHtml([['', 'Todos los pagos'], ['porcobrar', 'Sin pagar']].concat(d.estados_pago), F.pago);
    $('fOrden').value = F.orden;
    $('fBuscar').value = F.buscar;
    $('kpisPedidos').innerHTML = kpisHtml();
    pintarLista();
  }

  function pintarLista() {
    var lista = filtrados();
    var cont = $('listaPedidos');
    if (!D().pedidos.length) {
      cont.innerHTML = '<div class="vacio"><div style="font-size:2rem">🧾</div>Aún no tienes pedidos. Comparte el enlace de tu página para recibir los primeros.</div>';
      return;
    }
    if (!lista.length) { cont.innerHTML = '<div class="vacio">No hay pedidos con estos filtros.</div>'; return; }
    if (F.orden !== 'entrega') { cont.innerHTML = '<div class="lista-pedidos">' + lista.map(filaPedido).join('') + '</div>'; return; }
    var grupos = [], porFecha = {};
    lista.forEach(function (p) {
      var k = p.fecha_entrega || '';
      if (!porFecha[k]) { porFecha[k] = []; grupos.push(k); }
      porFecha[k].push(p);
    });
    var unidad = C().cupo_unidad;
    cont.innerHTML = grupos.map(function (k) {
      var ps = porFecha[k];
      var u = ps.reduce(function (s, p) { return s + (p.estado === 'Cancelado' ? 0 : p.capacidad); }, 0);
      return '<div class="grupo-fecha"><span>' + (k ? esc(G.fechaLarga(k)) + (k === hoy() ? ' · hoy' : k < hoy() ? ' · pasado' : '') : 'Sin fecha') + '</span>' +
        '<span class="muted">' + ps.length + (ps.length === 1 ? ' pedido' : ' pedidos') + (u ? ' · ' + u + ' ' + esc(unidad) : '') + '</span></div>' +
        '<div class="lista-pedidos">' + ps.map(filaPedido).join('') + '</div>';
    }).join('');
  }

  function recargarPedidos() {
    G.toast('Actualizando…');
    llamar('panel.pedidos').then(function (r) {
      D().pedidos = r.pedidos;
      D().hoy = r.hoy;
      refrescar();
    }).catch(G.panel.manejar);
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-pedido]');
    if (b && D()) abrirPedido(b.getAttribute('data-pedido'));
  });

  // ---------- detalle de un pedido ----------
  function mensaje(p, estado) {
    var tpl = C().mensajes[estado] || '';
    var vals = {
      nombre: String(p.nombre || '').split(' ')[0], id: p.id, total: G.clp(p.total), estado: estado,
      fecha: p.fecha_entrega ? G.fechaLarga(p.fecha_entrega) : 'por coordinar',
      negocio: D().ajustes.negocio_nombre, enlace: G.urlPedido(G.panel.slug, p.id, p.token)
    };
    return tpl.replace(/\{(\w+)\}/g, function (m, k) { return vals[k] !== undefined ? vals[k] : m; });
  }

  function abrirPedido(id) {
    var p = D().pedidos.filter(function (x) { return x.id === id; })[0];
    if (!p) return;
    var estadoSel = p.estado;
    var conversando = porConversar(p);
    var items = p.items.map(function (i) {
      var d = i.detalle, partes = [];
      if (d) {
        Object.keys(d.opciones || {}).forEach(function (k) { partes.push('<b>' + esc(k) + ':</b> ' + esc(d.opciones[k])); });
        if (d.descripcion) partes.push('<span class="cita">“' + esc(d.descripcion) + '”</span>');
        if (d.a_pedido) partes.push('<span class="chip aviso">' + (d.a_pedido >= i.cantidad ? 'A pedido' : d.a_pedido + ' a pedido') + ' · ' + esc(d.plazo || '') + '</span>');
      }
      return '<div class="linea"><div><b>' + i.cantidad + ' × ' + esc(i.nombre) + '</b>' + (partes.length ? '<div class="t-detalle">' + partes.join('<br>') + '</div>' : '') +
        '</div><b>' + G.clp(i.subtotal) + '</b></div>';
    }).join('');
    var archivos = function (lista, nombre) {
      return lista.map(function (x, i) {
        var t = nombre + (lista.length > 1 ? ' ' + (i + 1) : '');
        return esUrl(x) ? '<a class="btn sec chico" target="_blank" rel="noopener" href="' + esc(x) + '">' + t + ' ↗</a>'
          : '<button type="button" class="btn sec chico" data-archivo="' + esc(x) + '">' + t + '</button>';
      }).join('');
    };
    var contacto = [];
    if (p.telefono) contacto.push('<a target="_blank" rel="noopener" href="' + esc(G.waLink(p.telefono)) + '">' + esc(telefono(p.telefono)) + '</a>');
    if (p.instagram) contacto.push('<a target="_blank" rel="noopener" href="' + esc(G.igLink(p.instagram)) + '">@' + esc(p.instagram) + '</a>');
    var entrega = p.entrega === 'despacho' ? 'Despacho a ' + esc(p.zona) : p.entrega === 'retiro' ? 'Retiro' : 'Por coordinar';

    var html = '<div class="fila-titulo"><h2>' + esc(p.id) + '</h2><span id="mChips">' + chipsPedido(p) + '</span></div>' +
      '<p class="muted" style="margin-top:-.2em">Recibido el ' + esc(G.fechaCorta(p.creado)) + '</p>' +
      '<dl class="datos-lista"><dt>Cliente</dt><dd><b>' + esc(p.nombre) + '</b>' + (contacto.length ? ' · ' + contacto.join(' · ') : '') + '</dd>' +
      '<dt>Entrega</dt><dd>' + entrega + (p.entrega === 'despacho' ? '<br><span id="mDirTxt">' + esc(p.direccion) + '</span>' : '') + '</dd>' +
      '<dt>Día</dt><dd>' + (p.fecha_entrega ? esc(G.fechaLarga(p.fecha_entrega)) : 'Por coordinar') + '</dd>' +
      (p.comentario ? '<dt>Comentario</dt><dd class="cita">“' + esc(p.comentario) + '”</dd>' : '') + '</dl>' +
      '<div class="t-carrito" style="margin-top:12px">' + items + '</div>' +
      '<div class="totales" style="margin-top:6px"><span>Productos</span><span>' + G.clp(p.subtotal) + '</span>' +
      (p.despacho ? '<span>Despacho</span><span>' + G.clp(p.despacho) + '</span>' : '') +
      '<span class="total">Total</span><span class="total">' + G.clp(p.total) + '</span></div>';
    if (p.referencias.length) html += '<div class="seccion-modal"><h3>Fotos de referencia</h3><div class="mini-fotos" id="mRefs">' + archivos(p.referencias, 'Referencia') + '</div></div>';
    if (conversando) {
      var prefiere = p.contacto === 'instagram' && p.instagram ? 'instagram' : 'whatsapp';
      var botonWa = p.telefono ? '<a class="btn ' + (prefiere === 'whatsapp' ? 'wa' : 'sec') + ' chico" id="mpWa" target="_blank" rel="noopener">Escribir por WhatsApp</a>' : '';
      var botonIg = p.instagram ? '<a class="btn ' + (prefiere === 'instagram' ? '' : 'sec ') + 'chico" id="mpIg" target="_blank" rel="noopener" href="https://ig.me/m/' + esc(p.instagram) + '">Escribir por Instagram</a>' : '';
      html += '<div class="seccion-modal caja-conversar"><h3>Propuesta por conversar</h3>' +
        '<p class="muted">' + esc(String(p.nombre).split(' ')[0]) + ' prefiere conversar por <b>' + (prefiere === 'instagram' ? 'Instagram' : 'WhatsApp') + '</b>. ' +
        'Mira su idea y sus fotos, escríbele y, cuando estén de acuerdo, anota el precio final. Recién ahí le llega cómo pagar.</p>' +
        '<div class="acciones">' + (prefiere === 'instagram' ? botonIg + botonWa : botonWa + botonIg) + '</div>' +
        (p.instagram ? '<p class="muted chico" style="margin:.4em 0 0">Instagram no deja escribir el mensaje por ti: al tocarlo se copia y lo pegas en el chat.</p>' : '') +
        '<div class="dos" style="margin-top:12px"><label class="campo"><span>Total acordado</span><input type="number" id="mpTotal" min="0" value="' + p.total + '"><small>Lo que pagará' + (p.despacho ? ', con el despacho' : '') + '. Hoy dice el estimado de la página.</small></label><span></span></div>' +
        '<div id="mpError" class="alerta error oculto"></div>' +
        '<div class="acciones"><button type="button" class="btn" id="mpAceptar">Propuesta aceptada</button><button type="button" class="btn sec" id="mpNo">No se puede hacer</button></div></div>';
    }
    html += '<div class="seccion-modal' + (conversando && !p.comprobantes.length ? ' oculto' : '') + '"><h3>Comprobantes</h3><div class="acciones">' +
      (p.comprobantes.length ? archivos(p.comprobantes, 'Ver comprobante') : '<span class="muted">Aún no hay comprobante.</span>') +
      '</div><div id="mArchivo"></div></div>';

    html += '<div class="seccion-modal"><h3>Gestionar</h3><span class="etiqueta">Estado</span>' +
      '<div class="estados-rapidos" id="mEstados">' + D().estados.map(function (e) {
        return '<button type="button" data-est="' + esc(e) + '" class="' + (e === p.estado ? 'sel' : '') + '">' + esc(e) + '</button>';
      }).join('') + '</div>' +
      '<div class="dos" style="margin-top:12px"><label class="campo"><span>Pago</span><select id="mPago">' + opcionesHtml(D().estados_pago, p.pago) + '</select></label>' +
      '<label class="campo"><span>Día de entrega</span><input type="date" id="mFecha" value="' + esc(p.fecha_entrega) + '"></label></div>' +
      '<div class="dos"><label class="campo"><span>Total cobrado</span><input type="number" id="mTotal" min="0" value="' + p.total + '"><small>Cámbialo si acordaste otro precio.</small></label>' +
      (p.entrega === 'despacho' ? '<label class="campo"><span>Dirección</span><input type="text" id="mDireccion" value="' + esc(p.direccion) + '"></label>' : '<span></span>') + '</div>' +
      '<label class="campo"><span>Notas internas</span><textarea id="mNotas" rows="2" placeholder="Solo las ves tú">' + esc(p.notas) + '</textarea></label>' +
      '<div id="mError" class="alerta error oculto"></div><button class="btn" id="mGuardar">Guardar cambios</button></div>';

    html += '<div class="seccion-modal"><h3>Mensaje para ' + esc(String(p.nombre).split(' ')[0]) + '</h3>' +
      '<textarea id="mMensaje" rows="4"></textarea><div class="acciones" style="margin-top:8px">' +
      (p.telefono ? '<a class="btn wa chico" id="mWa" target="_blank" rel="noopener">Enviar por WhatsApp</a>' : '') +
      '<button type="button" class="btn sec chico" id="mCopiar">Copiar</button>' +
      (p.instagram ? '<a class="btn sec chico" target="_blank" rel="noopener" href="https://ig.me/m/' + esc(p.instagram) + '">Abrir Instagram</a>' : '') +
      '<button type="button" class="btn sec chico" id="mEnlace">Copiar enlace del pedido</button></div></div>' +
      '<div class="seccion-modal"><h3>Historial</h3><div class="historial" id="mHistorial"><span class="muted">Cargando…</span></div></div>';
    G.modal.abrir(html, true);

    function pintarMensaje() {
      $('mMensaje').value = mensaje(p, conversando && estadoSel === 'Nuevo' ? 'Por conversar' : estadoSel);
      actualizarWa();
    }
    function actualizarWa() { if ($('mWa')) $('mWa').href = G.waLink(p.telefono, $('mMensaje').value); }
    $('mMensaje').oninput = actualizarWa;
    pintarMensaje();
    document.querySelectorAll('#mEstados [data-est]').forEach(function (b) {
      b.onclick = function () {
        estadoSel = b.getAttribute('data-est');
        document.querySelectorAll('#mEstados [data-est]').forEach(function (x) { x.classList.toggle('sel', x === b); });
        pintarMensaje();
      };
    });
    $('mCopiar').onclick = function () { G.copiar($('mMensaje').value, 'Mensaje copiado ✓'); };
    if (conversando) {
      var primero = mensaje(p, 'Por conversar');
      if ($('mpWa')) $('mpWa').href = G.waLink(p.telefono, primero);
      if ($('mpIg')) $('mpIg').onclick = function () { G.copiar(primero, 'Mensaje copiado: pégalo en el chat de Instagram ✓'); };
      /** Guarda el cambio, vuelve a abrir el pedido con el mensaje del nuevo estado listo para enviar. */
      var cerrarPropuesta = function (boton, cambios, texto) {
        G.mostrar('mpError', false);
        var listo = G.ocupado(boton, 'Guardando…');
        llamar('panel.guardarPedido', { id: p.id, cambios: cambios }).then(function (r) {
          listo();
          D().pedidos[D().pedidos.indexOf(p)] = r.pedido;
          refrescar();
          abrirPedido(r.pedido.id);
          if ($('mMensaje')) $('mMensaje').scrollIntoView({ behavior: 'smooth', block: 'center' });
          G.toast(texto);
        }).catch(function (e) { listo(); errorEn('mpError', e); });
      };
      $('mpAceptar').onclick = function () {
        var total = $('mpTotal').value;
        if (!(Number(total) > 0)) { $('mpError').textContent = 'Escribe el total acordado.'; return G.mostrar('mpError', true); }
        cerrarPropuesta(this, { estado: 'Confirmado', total: total }, 'Propuesta aceptada ✓ Mándale el mensaje con el enlace para pagar.');
      };
      $('mpNo').onclick = function () {
        if (!confirm('¿Cancelar la solicitud ' + p.id + '? Después puedes mandarle un mensaje para avisarle.')) return;
        cerrarPropuesta(this, { estado: 'Cancelado' }, 'Solicitud cancelada. Puedes avisarle con el mensaje de abajo.');
      };
    }
    $('mEnlace').onclick = function () { G.copiar(G.urlPedido(G.panel.slug, p.id, p.token), 'Enlace copiado ✓'); };

    $('mGuardar').onclick = function () {
      G.mostrar('mError', false);
      var cambios = { estado: estadoSel, pago: $('mPago').value, fecha_entrega: $('mFecha').value, total: $('mTotal').value, notas: $('mNotas').value };
      if ($('mDireccion')) cambios.direccion = $('mDireccion').value;
      var listo = G.ocupado($('mGuardar'), 'Guardando…');
      llamar('panel.guardarPedido', { id: p.id, cambios: cambios }).then(function (r) {
        listo();
        if (r.sinCambios) return G.toast('No había cambios');
        var i = D().pedidos.indexOf(p);
        D().pedidos[i] = r.pedido;
        p = r.pedido;
        $('mChips').innerHTML = chipsPedido(p);
        refrescar();
        cargarHistorial(p.id);
        G.toast('Pedido actualizado ✓' + (p.telefono || p.instagram ? ' Ahora puedes avisarle.' : ''));
      }).catch(function (e) { listo(); errorEn('mError', e); });
    };

    // Archivos: los comprobantes se abren al tocarlos; las referencias se cargan solas.
    document.querySelectorAll('#modalCuerpo [data-archivo]').forEach(function (b) {
      var esRef = !!b.closest('#mRefs');
      b.onclick = function () { verArchivo(p.id, b.getAttribute('data-archivo'), esRef ? b : null); };
      if (esRef) verArchivo(p.id, b.getAttribute('data-archivo'), b);
    });
    cargarHistorial(p.id);
  }

  function verArchivo(pedido, id, enLugarDe) {
    var destino = enLugarDe || $('mArchivo');
    if (!enLugarDe) destino.innerHTML = '<div class="spinner" style="margin:16px auto"></div>';
    llamar('panel.archivo', { pedido: pedido, id: id }).then(function (r) {
      var bytes = atob(r.base64), arr = new Uint8Array(bytes.length);
      for (var i = 0; i < bytes.length; i++) arr[i] = bytes.charCodeAt(i);
      var url = URL.createObjectURL(new Blob([arr], { type: r.tipo }));
      var esImagen = /^image\/(jpeg|png|webp|gif)$/.test(r.tipo);
      var html = esImagen
        ? '<a href="' + url + '" target="_blank" rel="noopener"><img src="' + url + '" alt="' + esc(r.nombre) + '"></a>'
        : '<a class="btn sec chico" href="' + url + '" target="_blank" rel="noopener" download="' + esc(r.nombre) + '">Abrir ' + esc(r.nombre) + ' ↗</a>';
      if (enLugarDe) { var s = document.createElement('span'); s.className = 'mini-foto'; s.innerHTML = html; enLugarDe.replaceWith(s); }
      else destino.innerHTML = '<div class="archivo-vista">' + html + '</div>';
    }).catch(function (e) {
      if (!enLugarDe) destino.innerHTML = '';
      G.toast(e.message, 'error');
    });
  }

  function cargarHistorial(id) {
    llamar('panel.seguimiento', { id: id }).then(function (r) {
      if (!$('mHistorial')) return;
      $('mHistorial').innerHTML = r.seguimiento.length ? r.seguimiento.map(function (h) {
        return '<div><b>' + esc(G.fechaCorta(h.fecha)) + '</b> · ' + esc(h.cambio) + ' <span class="muted">(' + esc(h.por) + ')</span></div>';
      }).join('') : '<span class="muted">Sin movimientos.</span>';
    }).catch(function () { if ($('mHistorial')) $('mHistorial').innerHTML = '<span class="muted">No pude cargar el historial.</span>'; });
  }

  // ---------- catálogo ----------
  function cat() { return D().catalogo; }
  function si(v) { return v === true || /^(true|verdadero|si|sí|1|x)$/i.test(String(v || '').trim()); }

  function pintarCatalogo() {
    var c = cat();
    var html = '<div class="card"><div class="fila-titulo"><h2>Productos</h2><button class="btn chico" data-nuevo="producto">+ Producto</button></div>';
    if (!c.productos.length) html += '<p class="muted">Todavía no hay productos. Agrega el primero con su precio y una foto.</p>';
    var grupos = c.categorias.map(function (x) { return { id: x.id, nombre: x.nombre, oculta: !si(x.activa) }; });
    grupos.push({ id: '', nombre: c.categorias.length ? 'Sin categoría' : '' });
    var ids = c.categorias.map(function (x) { return String(x.id); });
    grupos.forEach(function (g) {
      var ps = c.productos.filter(function (p) { return g.id ? String(p.categoria_id) === String(g.id) : ids.indexOf(String(p.categoria_id)) < 0; });
      if (!ps.length) return;
      if (g.nombre) html += '<h3 class="grupo-cat">' + esc(g.nombre) + (g.oculta ? ' <span class="chip">Oculta</span>' : '') + '</h3>';
      html += ps.map(function (p) {
        var encargo = Number(p.encargo_dias) > 0;
        var stock = p.stock === '' ? '' : Number(p.stock) <= 0 ? (encargo ? '' : '<span class="chip error">Agotado</span>') : '<span class="chip">Stock ' + esc(p.stock) + '</span>';
        var variantes = String(p.variantes || '').split(',').filter(function (x) { return x.trim(); }).length;
        return '<button class="cat-fila" data-editar-cat="producto:' + esc(p.id) + '">' +
          (p.foto ? '<img src="' + esc(p.foto) + '" alt="">' : '<span class="sin-foto">' + esc(G.inicial(p.nombre)) + '</span>') +
          '<span class="cf-txt"><b>' + esc(p.nombre) + '</b><span class="muted">' + (variantes ? 'Desde ' : '') + G.clp(p.precio) + (p.unidad ? ' · ' + esc(p.unidad) : '') +
          (variantes ? ' · ' + variantes + ' variantes' : '') + '</span></span>' +
          '<span class="cf-chips">' + stock + (encargo ? '<span class="chip">A pedido</span>' : '') + ((p.galeria || []).length > 1 ? '<span class="chip">' + p.galeria.length + ' fotos</span>' : '') + (si(p.personalizable) ? '<span class="chip marca">' + (si(p.conversar) ? 'Personalizado · se conversa' : 'Personalizado') + '</span>' : '') + (si(p.activo) ? '' : '<span class="chip">Oculto</span>') + '</span></button>';
      }).join('');
    });
    html += '</div>';

    html += '<div class="card"><div class="fila-titulo"><h2>Categorías</h2><button class="btn sec chico" data-nuevo="categoria">+ Categoría</button></div>' +
      '<p class="muted">Agrupan tus productos (ej: Temporada de verano). Si les pones fechas, solo se muestran entre esas fechas. Con pestañas (ej: Productos, Colecciones), cada una se ve por separado en tu página.</p>' +
      c.categorias.map(function (x) {
        var n = c.productos.filter(function (p) { return String(p.categoria_id) === String(x.id); }).length;
        var fechas = x.desde || x.hasta ? (x.desde ? 'Desde el ' + G.fechaLarga(x.desde) : '') + (x.desde && x.hasta ? ' hasta el ' : x.hasta ? 'Hasta el ' : '') + (x.hasta ? G.fechaLarga(x.hasta) : '') : 'Siempre visible';
        return '<button class="cat-fila" data-editar-cat="categoria:' + esc(x.id) + '"><span class="cf-txt"><b>' + esc(x.nombre) + '</b><span class="muted">' + esc(fechas) + ' · ' + n + (n === 1 ? ' producto' : ' productos') + '</span></span>' +
          '<span class="cf-chips">' + (x.pestana ? '<span class="chip">' + esc(x.pestana) + '</span>' : '') + (si(x.activa) ? '' : '<span class="chip">Oculta</span>') + '</span></button>';
      }).join('') + '</div>';

    var nombreProd = {};
    c.productos.forEach(function (p) { nombreProd[p.id] = p.nombre; });
    html += '<div class="card"><div class="fila-titulo"><h2>Opciones</h2><button class="btn sec chico" data-nuevo="opcion">+ Opción</button></div>' +
      '<p class="muted">Para que tu cliente elija tamaño, sabor, empaque… Cada alternativa puede sumar al precio.</p>' +
      c.opciones.map(function (o) {
        var aplica = String(o.productos || '').split(',').filter(String).map(function (id) { return nombreProd[id] || id; });
        return '<button class="cat-fila" data-editar-cat="opcion:' + esc(o.id) + '"><span class="cf-txt"><b>' + esc(o.campo) + '</b>' +
          '<span class="muted">' + esc(o.opciones || 'Texto libre') + '</span><span class="muted chico">' + esc(aplica.length ? 'En: ' + aplica.join(', ') : 'En todos los productos') + '</span></span>' +
          '<span class="cf-chips">' + (si(o.obligatorio) ? '<span class="chip">Obligatoria</span>' : '') + (si(o.activo) ? '' : '<span class="chip">Oculta</span>') + '</span></button>';
      }).join('') + '</div>';
    $('p-catalogo').innerHTML = html;
  }

  document.addEventListener('click', function (e) {
    var n = e.target.closest('[data-nuevo]');
    if (n && D()) return editar(n.getAttribute('data-nuevo'), null);
    var b = e.target.closest('[data-editar-cat]');
    if (b && D()) {
      var x = b.getAttribute('data-editar-cat').split(':');
      editar(x[0], x[1]);
    }
  });

  var TITULOS = { producto: 'producto', categoria: 'categoría', opcion: 'opción' };
  var LISTAS = { producto: 'productos', categoria: 'categorias', opcion: 'opciones' };

  function casilla(id, texto, marcada, ayuda) {
    return '<label class="interruptor" style="margin-bottom:.9em"><input type="checkbox" id="' + id + '"' + (marcada ? ' checked' : '') + '><span>' + texto +
      (ayuda ? '<br><small class="muted">' + ayuda + '</small>' : '') + '</span></label>';
  }

  function editar(tipo, id) {
    var o = id ? cat()[LISTAS[tipo]].filter(function (x) { return String(x.id) === String(id); })[0] : null;
    if (id && !o) return;
    o = o || { activo: 'TRUE', activa: 'TRUE', minimo: 1, capacidad: 1 };
    var html = '<h2>' + (id ? 'Editar ' : 'Nuevo/a ') + TITULOS[tipo] + '</h2><form id="fCat">';
    var nuevas = []; // fotos elegidas que se suben al guardar
    if (tipo === 'producto') {
      var cupo = C().cupo;
      var conVariantes = !!String(o.variantes || '').trim();
      var encargo = Number(o.encargo_dias) > 0;
      html += '<div class="campo"><span>Fotos <small>(hasta 6; la primera es la que se ve en la lista)</small></span><div class="fotos-editor" id="eFotos"></div></div>' +
        '<label class="campo"><span>Nombre *</span><input type="text" id="eNombre" maxlength="80" value="' + esc(o.nombre || '') + '"></label>' +
        '<div class="dos"><label class="campo"><span>Precio *</span><input type="text" id="ePrecio" inputmode="numeric" placeholder="Ej: 12000" value="' + esc(o.precio == null ? '' : o.precio) + '"></label>' +
        '<label class="campo"><span>Se vende por</span><input type="text" id="eUnidad" maxlength="40" placeholder="Ej: pack de 6, kg, unidad" value="' + esc(o.unidad || '') + '"></label></div>' +
        '<label class="campo"><span>Descripción</span><textarea id="eDescripcion" rows="3" maxlength="1000" placeholder="Materiales, medidas, sabor, cómo se usa…">' + esc(o.descripcion || '') + '</textarea></label>' +
        casilla('eConVariantes', 'Tiene variantes con distinto precio', conVariantes, 'Ej: un anillo en zafiro o rubí, una torta para 15 o 30 personas.') +
        '<div id="eVariantesCaja" class="sub-caja"><div class="dos"><label class="campo"><span>¿Qué cambia?</span><input type="text" id="eVarNombre" maxlength="40" placeholder="Ej: Piedra, Tamaño" value="' + esc(o.variante_nombre || '') + '"></label><span></span></div>' +
        '<label class="campo"><span>Variantes y precio</span><textarea id="eVariantes" rows="2" placeholder="Ej: Zafiros: 68000, Rubí: 65000, Circón">' + esc(o.variantes || '') + '</textarea>' +
        '<small>Sepáralas con comas. Con dos puntos y un monto, esa variante tiene su propio precio; sin monto, usa el precio de arriba (que puedes dejar vacío si todas tienen precio).</small></label></div>' +
        '<label class="campo"><span>Categoría</span><select id="eCategoria">' + opcionesHtml([['', 'Sin categoría']].concat(cat().categorias.map(function (x) { return [x.id, x.nombre]; })), o.categoria_id || '') + '</select></label>' +
        '<div class="dos"><label class="campo"><span>Stock disponible</span><input type="number" id="eStock" min="0" placeholder="Sin límite" value="' + esc(o.stock == null ? '' : o.stock) + '"><small>Vacío = sin límite. Baja solo con cada pedido.</small></label>' +
        '<label class="campo"><span>Mínimo por pedido</span><input type="number" id="eMinimo" min="1" value="' + esc(o.minimo || 1) + '"></label></div>' +
        casilla('eEncargo', 'También se hace a pedido', encargo, 'Se puede pedir aunque no haya stock: lo que falta lo elaboras y la fecha de entrega se corre.') +
        '<div id="eEncargoCaja" class="sub-caja"><div class="dos"><label class="campo"><span>Días de elaboración</span><input type="number" id="eEncargoDias" min="1" max="365" placeholder="Ej: 21" value="' + esc(encargo ? o.encargo_dias : '') + '"><small>Ej: 21 días se muestra como «3 semanas».</small></label><span></span></div></div>' +
        (cupo > 0 ? '<label class="campo"><span>Cuenta como (para tu máximo diario)</span><div class="con-prefijo"><input type="number" id="eCapacidad" min="0" value="' + esc(o.capacidad === '' || o.capacidad == null ? 1 : o.capacidad) + '"><span style="padding-right:.85em">' + esc(C().cupo_unidad) + '</span></div></label>' : '') +
        casilla('ePersonalizable', 'Pedido personalizado', si(o.personalizable), 'El cliente describe lo que quiere y puede subir fotos de referencia.') +
        '<div id="eConversarCaja" class="sub-caja">' + casilla('eConversar', 'Se conversa antes de pagar', si(o.conversar),
          'El precio se muestra como «desde». El cliente manda su idea o sus fotos sin pagar; tú le escribes, acuerdan el precio final y recién ahí paga.') + '</div>' +
        casilla('eActivo', 'Visible en tu página', si(o.activo)) +
        '<label class="campo"><span>Posición en la lista</span><input type="number" id="eOrden" min="0" value="' + esc(o.orden === '' || o.orden == null || Number(o.orden) === 999 ? '' : o.orden) + '" placeholder="Al final"></label>';
    } else if (tipo === 'categoria') {
      html += '<label class="campo"><span>Nombre *</span><input type="text" id="eNombre" maxlength="60" value="' + esc(o.nombre || '') + '" placeholder="Ej: Temporada de verano"></label>' +
        '<label class="campo"><span>Descripción</span><textarea id="eDescripcion" rows="3" maxlength="2000">' + esc(o.descripcion || '') + '</textarea>' +
        '<small>Si es larga, tu página muestra el primer párrafo y «Leer más».</small></label>' +
        '<label class="campo"><span>Pestaña <small>(opcional)</small></span><input type="text" id="ePestana" maxlength="30" list="ePestanas" value="' + esc(o.pestana || '') + '" placeholder="Ej: Colecciones">' +
        '<datalist id="ePestanas">' + cat().categorias.map(function (x) { return x.pestana; }).filter(function (x, i, a) { return x && a.indexOf(x) === i; }).map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist>' +
        '<small>Para separar tu página en pestañas (ej: Productos, A pedido, Colecciones). Las categorías sin pestaña van en la primera. Si ninguna tiene, todo se ve junto.</small></label>' +
        '<div class="dos"><label class="campo"><span>Visible desde</span><input type="date" id="eDesde" value="' + esc(o.desde || '') + '"></label>' +
        '<label class="campo"><span>Hasta</span><input type="date" id="eHasta" value="' + esc(o.hasta || '') + '"></label></div>' +
        '<p class="muted chico" style="margin-top:-.6em">Sin fechas, se muestra siempre.</p>' +
        casilla('eActivo', 'Visible en tu página', si(o.activa)) +
        '<label class="campo"><span>Posición</span><input type="number" id="eOrden" min="0" value="' + esc(o.orden === '' || o.orden == null || Number(o.orden) === 999 ? '' : o.orden) + '" placeholder="Al final"></label>';
    } else {
      var marcados = String(o.productos || '').split(',').filter(String);
      html += '<label class="campo"><span>¿Qué elige el cliente? *</span><input type="text" id="eCampo" maxlength="60" value="' + esc(o.campo || '') + '" placeholder="Ej: Tamaño"></label>' +
        '<label class="campo"><span>Alternativas</span><textarea id="eOpciones" rows="2" placeholder="Ej: Mediana, Grande:2000">' + esc(o.opciones || '') + '</textarea>' +
        '<small>Sepáralas con comas. Para sumar al precio escribe dos puntos y el monto (Grande:2000). Vacío = el cliente escribe un texto.</small></label>' +
        '<div class="campo"><span>En qué productos</span><div class="checks">' + (cat().productos.length ? cat().productos.map(function (p) {
          return '<label><input type="checkbox" value="' + esc(p.id) + '"' + (marcados.indexOf(String(p.id)) >= 0 ? ' checked' : '') + '> ' + esc(p.nombre) + '</label>';
        }).join('') : '<span class="muted">Aún no hay productos.</span>') + '</div><small>Si no marcas ninguno, aplica a todos.</small></div>' +
        casilla('eObligatorio', 'Obligatoria', si(o.obligatorio)) +
        casilla('eActivo', 'Visible en tu página', si(o.activo));
    }
    html += '<div id="eError" class="alerta error oculto"></div><div class="acciones" style="justify-content:space-between">' +
      (id ? '<button type="button" class="btn peligro" id="eBorrar">Borrar</button>' : '<span></span>') + '<button class="btn" id="eGuardar">Guardar</button></div></form>';
    G.modal.abrir(html);

    if (tipo === 'producto') {
      var cajasProducto = function () {
        G.mostrar('eVariantesCaja', $('eConVariantes').checked);
        G.mostrar('eEncargoCaja', $('eEncargo').checked);
        G.mostrar('eConversarCaja', $('ePersonalizable').checked);
      };
      $('eConVariantes').onchange = cajasProducto;
      $('ePersonalizable').onchange = cajasProducto;
      $('eEncargo').onchange = function () { cajasProducto(); if (this.checked && !$('eEncargoDias').value) $('eEncargoDias').focus(); };
      cajasProducto();
      pintarFotos();
    }

    /** Fotos del producto: las guardadas (se ordenan y quitan al tiro) y las nuevas (se suben al guardar). */
    function pintarFotos() {
      var guardadas = (o.galeria || []);
      var total = guardadas.length + nuevas.length;
      $('eFotos').innerHTML = guardadas.map(function (g, i) {
        return '<div class="fe-foto"><img src="' + esc(g.url) + '" alt="">' + (i === 0 ? '<span class="fe-principal">Principal</span>' : '') +
          '<div class="fe-acciones">' + (i > 0 ? '<button type="button" data-fe-principal="' + esc(g.id) + '" title="Usar como principal">★</button>' : '') +
          '<button type="button" data-fe-quitar="' + esc(g.id) + '" title="Quitar foto">×</button></div></div>';
      }).join('') + nuevas.map(function (img, i) {
        return '<div class="fe-foto nueva"><img src="' + esc(img.vista) + '" alt=""><span class="fe-principal">Nueva</span>' +
          '<div class="fe-acciones"><button type="button" data-fe-descartar="' + i + '" title="No subir">×</button></div></div>';
      }).join('') + (total < 6 ? '<label class="fe-agregar subir"><span>+</span>' + (total ? 'Agregar' : 'Subir fotos') + '<input type="file" id="eFoto" accept="image/*" multiple></label>' : '');
      if ($('eFoto')) $('eFoto').onchange = function () {
        var archivos = Array.prototype.slice.call(this.files, 0, 6 - total);
        this.value = '';
        archivos.forEach(function (f) {
          G.leerImagen(f, 1400).then(function (img) {
            if (guardadas.length + nuevas.length < 6) { nuevas.push(img); pintarFotos(); }
          }).catch(function (e) { G.toast(e.message, 'error'); });
        });
      };
      $('eFotos').querySelectorAll('[data-fe-descartar]').forEach(function (b) {
        b.onclick = function () { nuevas.splice(+b.getAttribute('data-fe-descartar'), 1); pintarFotos(); };
      });
      $('eFotos').querySelectorAll('[data-fe-principal]').forEach(function (b) {
        b.onclick = function () { accionFoto('panel.fotoPrincipal', b.getAttribute('data-fe-principal'), 'Foto principal cambiada ✓'); };
      });
      $('eFotos').querySelectorAll('[data-fe-quitar]').forEach(function (b) {
        b.onclick = function () {
          if (confirm('¿Quitar esta foto?')) accionFoto('panel.quitarFoto', b.getAttribute('data-fe-quitar'), 'Foto quitada');
        };
      });
    }
    function accionFoto(accion, foto, aviso) {
      llamar(accion, { id: id, foto: foto }).then(function (r) {
        D().catalogo = r.catalogo;
        o.galeria = (r.catalogo.productos.filter(function (x) { return String(x.id) === String(id); })[0] || {}).galeria || [];
        pintarFotos();
        pintarCatalogo();
        G.toast(aviso);
      }).catch(function (e) { errorEn('eError', e); });
    }
    if ($('eBorrar')) $('eBorrar').onclick = function () {
      if (!confirm('¿Borrar ' + TITULOS[tipo] + '?')) return;
      llamar('panel.borrarCatalogo', { tipo: tipo, id: id }).then(function (r) {
        D().catalogo = r.catalogo;
        pintarCatalogo();
        pintarInicio();
        G.modal.cerrar();
        G.toast(r.aviso || 'Borrado');
      }).catch(function (e) { errorEn('eError', e); });
    };

    $('fCat').onsubmit = function (ev) {
      ev.preventDefault();
      G.mostrar('eError', false);
      var d = { id: id || '' };
      if (tipo === 'producto') {
        Object.assign(d, {
          nombre: $('eNombre').value, precio: $('ePrecio').value, unidad: $('eUnidad').value, descripcion: $('eDescripcion').value,
          categoria_id: $('eCategoria').value, stock: $('eStock').value, minimo: $('eMinimo').value,
          capacidad: $('eCapacidad') ? $('eCapacidad').value : (o.capacidad === '' || o.capacidad == null ? 1 : o.capacidad),
          personalizable: $('ePersonalizable').checked, conversar: $('ePersonalizable').checked && $('eConversar').checked,
          activo: $('eActivo').checked, orden: $('eOrden').value,
          variante_nombre: $('eConVariantes').checked ? $('eVarNombre').value : '',
          variantes: $('eConVariantes').checked ? $('eVariantes').value : '',
          encargo_dias: $('eEncargo').checked ? ($('eEncargoDias').value || 0) : 0
        });
        if ($('eEncargo').checked && !(Number($('eEncargoDias').value) > 0)) {
          $('eError').textContent = 'Escribe cuántos días te toma elaborarlo.';
          return G.mostrar('eError', true);
        }
      } else if (tipo === 'categoria') {
        Object.assign(d, { nombre: $('eNombre').value, descripcion: $('eDescripcion').value, pestana: $('ePestana').value, desde: $('eDesde').value, hasta: $('eHasta').value, activa: $('eActivo').checked, orden: $('eOrden').value });
      } else {
        Object.assign(d, {
          campo: $('eCampo').value, opciones: $('eOpciones').value, obligatorio: $('eObligatorio').checked, activo: $('eActivo').checked, orden: o.orden,
          productos: Array.prototype.map.call(document.querySelectorAll('.checks input:checked'), function (x) { return x.value; })
        });
      }
      var listo = G.ocupado($('eGuardar'), 'Guardando…');
      llamar('panel.guardarCatalogo', { tipo: tipo, datos: d }).then(function (r) {
        D().catalogo = r.catalogo;
        // Las fotos nuevas se suben una por una, en orden.
        return nuevas.reduce(function (cadena, img, i) {
          return cadena.then(function () {
            $('eGuardar').textContent = 'Subiendo foto ' + (i + 1) + ' de ' + nuevas.length + '…';
            return llamar('panel.subirFoto', { id: r.id, agregar: true, archivo: { nombre: img.nombre, tipo: img.tipo, base64: img.base64 } })
              .then(function (r2) { D().catalogo = r2.catalogo; });
          });
        }, Promise.resolve()).catch(function (e) { G.toast('Se guardó, pero una foto no se pudo subir: ' + e.message, 'error'); });
      }).then(function () {
        listo();
        pintarCatalogo();
        pintarInicio();
        G.modal.cerrar();
        G.toast('Guardado ✓');
      }).catch(function (e) { listo(); errorEn('eError', e); });
    };
  }

  // ---------- ajustes del catálogo ----------
  function pintarAjustes() {
    var c = C();
    zonas = c.zonas.map(function (z) { return { nombre: z.nombre, costo: z.costo }; });
    bloqueadas = c.bloqueados.filter(function (f) { return f >= hoy(); });
    var html =
      '<div class="card" id="acEntregaCard"><h2>Entrega</h2>' +
      casilla('acRetiro', 'Retiro', c.retiro) +
      '<label class="campo"><span>Dónde y cómo se retira</span><textarea id="acRetiroTxt" rows="2" maxlength="400" placeholder="Ej: Retiro en Providencia, de lunes a viernes de 10 a 18 h.">' + esc(c.retiro_texto) + '</textarea></label>' +
      casilla('acDespacho', 'Despacho', c.despacho) +
      '<div id="acDespachoCaja"><label class="campo"><span>Indicaciones del despacho</span><textarea id="acDespachoTxt" rows="2" maxlength="400" placeholder="Ej: Despachamos martes y viernes en la tarde.">' + esc(c.despacho_texto) + '</textarea></label>' +
      '<span class="etiqueta">Comunas o zonas y su costo</span><div id="acZonas" class="zonas"></div>' +
      '<div class="zona-nueva"><input type="text" id="acZonaNombre" placeholder="Comuna" maxlength="60"><input type="number" id="acZonaCosto" placeholder="Costo" min="0"><button type="button" class="btn sec chico" id="acZonaAgregar">Agregar</button></div></div>' +
      '<p class="muted chico">Si no marcas ninguna, la entrega se coordina por WhatsApp.</p></div>' +

      '<div class="card"><h2>Día de entrega</h2>' + casilla('acPideFecha', 'El cliente elige el día', c.pide_fecha) +
      '<div id="acFechasCaja"><div class="dos"><label class="campo"><span>Días de anticipación</span><input type="number" id="acAnticipacion" min="0" max="90" value="' + c.anticipacion + '"><small>Mínimo entre el pedido y la entrega.</small></label>' +
      '<label class="campo"><span>Días hacia adelante</span><input type="number" id="acHorizonte" min="1" max="365" value="' + c.horizonte + '"><small>Hasta cuándo se puede elegir.</small></label></div>' +
      '<span class="etiqueta">Días sin entregas</span><div class="dias-semana">' + DIAS.map(function (d, i) {
        return '<label class="pill"><input type="checkbox" data-dia-cerrado="' + DIA_NUM[i] + '"' + (c.cerrados.indexOf(DIA_NUM[i]) >= 0 ? ' checked' : '') + '>' + d + '</label>';
      }).join('') + '</div>' +
      '<span class="etiqueta" style="display:block;margin-top:1em">Fechas bloqueadas (vacaciones, feriados)</span><div id="acBloqueadas" class="chips-fechas"></div>' +
      '<div class="zona-nueva"><input type="date" id="acBloquearFecha" min="' + hoy() + '"><button type="button" class="btn sec chico" id="acBloquear">Bloquear</button></div>' +
      '<div class="dos" style="margin-top:1em"><label class="campo"><span>Máximo por día</span><input type="number" id="acCupo" min="0" value="' + c.cupo + '"><small>0 = sin límite. Cuenta las unidades de todos los pedidos de ese día.</small></label>' +
      '<label class="campo"><span>¿Unidades de qué?</span><input type="text" id="acCupoUnidad" maxlength="30" value="' + esc(c.cupo_unidad) + '" placeholder="Ej: galletas, kg, cajas"></label></div></div></div>' +

      '<div class="card" id="acPagoCard"><h2>Pago</h2>' +
      '<label class="campo"><span>Instrucciones de pago</span><textarea id="acPagoTxt" rows="3" maxlength="800">' + esc(c.pago_texto) + '</textarea></label>' +
      '<label class="campo"><span>Datos para transferir</span><textarea id="acBanco" rows="5" maxlength="600" placeholder="Banco, tipo de cuenta, número, nombre, RUT, correo">' + esc(c.banco_texto) + '</textarea><small>Tus clientes los ven al pedir y en el enlace de su pedido.</small></label>' +
      casilla('acComprobante', 'Tus clientes pueden subir su comprobante', c.comprobante) + '</div>' +

      '<div class="card"><h2>Datos que pides al cliente</h2><div class="dos">' +
      '<label class="campo"><span>WhatsApp</span><select id="acClienteTel">' + opcionesHtml([['obligatorio', 'Obligatorio'], ['opcional', 'Opcional']], c.cliente_telefono) + '</select></label>' +
      '<label class="campo"><span>Instagram</span><select id="acClienteIg">' + opcionesHtml([['no', 'No lo pido'], ['opcional', 'Opcional'], ['obligatorio', 'Obligatorio']], c.cliente_instagram) + '</select></label></div></div>' +

      '<div class="card"><h2>Pedidos</h2><div class="dos">' +
      '<label class="campo"><span>Compra mínima</span><input type="number" id="acMinimo" min="0" value="' + c.pedido_minimo + '"><small>0 = sin mínimo (no cuenta el despacho).</small></label>' +
      '<label class="campo"><span>Letras del número de pedido</span><input type="text" id="acPrefijo" maxlength="5" value="' + esc(c.prefijo) + '"><small>Ej: ' + esc(c.prefijo) + '-0001</small></label></div></div>' +

      '<div class="card"><h2>Mensajes para tus clientes</h2><p class="muted">Se arman solos en cada pedido para enviarlos por WhatsApp. Puedes usar ' +
      '<code>{nombre}</code> <code>{id}</code> <code>{total}</code> <code>{fecha}</code> <code>{enlace}</code> <code>{negocio}</code>.</p>' +
      Object.keys(c.mensajes).map(function (e) {
        var titulo = e === 'Por conversar' ? 'Por conversar <small class="muted">(el primero, en personalizados que se conversan)</small>' : esc(e);
        return '<label class="campo"><span>' + titulo + '</span><textarea rows="2" maxlength="700" data-mensaje="' + esc(e) + '">' + esc(c.mensajes[e] || '') + '</textarea></label>';
      }).join('') + '</div>';
    $('ajustesPlantilla').innerHTML = html;

    pintarZonas();
    pintarBloqueadas();
    function cajas() {
      G.mostrar('acDespachoCaja', $('acDespacho').checked);
      G.mostrar('acFechasCaja', $('acPideFecha').checked);
    }
    $('acDespacho').onchange = cajas;
    $('acPideFecha').onchange = cajas;
    cajas();
    $('acZonaAgregar').onclick = function () {
      var n = $('acZonaNombre').value.trim();
      if (!n) return G.toast('Escribe la comuna', 'error');
      if (zonas.some(function (z) { return z.nombre.toLowerCase() === n.toLowerCase(); })) return G.toast('Esa comuna ya está', 'error');
      zonas.push({ nombre: n, costo: Math.max(0, Math.round(Number($('acZonaCosto').value) || 0)) });
      $('acZonaNombre').value = '';
      $('acZonaCosto').value = '';
      pintarZonas();
    };
    $('acBloquear').onclick = function () {
      var f = $('acBloquearFecha').value;
      if (!f) return G.toast('Elige una fecha', 'error');
      if (bloqueadas.indexOf(f) < 0) bloqueadas.push(f);
      bloqueadas.sort();
      $('acBloquearFecha').value = '';
      pintarBloqueadas();
    };
  }

  function pintarZonas() {
    $('acZonas').innerHTML = zonas.length ? zonas.map(function (z, i) {
      return '<div class="zona"><span>' + esc(z.nombre) + '</span><input type="number" min="0" data-zona-costo="' + i + '" value="' + z.costo + '" aria-label="Costo de despacho a ' + esc(z.nombre) + '">' +
        '<button type="button" class="boton-texto" data-zona-quitar="' + i + '">Quitar</button></div>';
    }).join('') : '<p class="muted chico">Aún no hay comunas.</p>';
    $('acZonas').querySelectorAll('[data-zona-costo]').forEach(function (inp) {
      inp.oninput = function () { zonas[Number(inp.getAttribute('data-zona-costo'))].costo = Math.max(0, Math.round(Number(inp.value) || 0)); };
    });
    $('acZonas').querySelectorAll('[data-zona-quitar]').forEach(function (b) {
      b.onclick = function () { zonas.splice(Number(b.getAttribute('data-zona-quitar')), 1); pintarZonas(); };
    });
  }

  function pintarBloqueadas() {
    $('acBloqueadas').innerHTML = bloqueadas.length ? bloqueadas.map(function (f, i) {
      return '<span class="chip">' + esc(G.fechaLarga(f)) + ' <button type="button" class="boton-texto" data-desbloquear="' + i + '" aria-label="Quitar">×</button></span>';
    }).join(' ') : '<span class="muted chico">Ninguna.</span>';
    $('acBloqueadas').querySelectorAll('[data-desbloquear]').forEach(function (b) {
      b.onclick = function () { bloqueadas.splice(Number(b.getAttribute('data-desbloquear')), 1); pintarBloqueadas(); };
    });
  }

  /** Lo que se suma a panel.guardarAjustes al presionar "Guardar cambios". */
  function datosAjustes() {
    var mensajes = {};
    document.querySelectorAll('[data-mensaje]').forEach(function (t) { mensajes[t.getAttribute('data-mensaje')] = t.value; });
    return {
      retiro_activo: $('acRetiro').checked, retiro_texto: $('acRetiroTxt').value,
      despacho_activo: $('acDespacho').checked, despacho_texto: $('acDespachoTxt').value, zonas: zonas,
      pide_fecha: $('acPideFecha').checked, anticipacion_dias: $('acAnticipacion').value, horizonte_dias: $('acHorizonte').value,
      dias_cerrados: Array.prototype.map.call(document.querySelectorAll('[data-dia-cerrado]:checked'), function (x) { return Number(x.getAttribute('data-dia-cerrado')); }),
      dias_bloqueados: bloqueadas, cupo_diario: $('acCupo').value, cupo_unidad: $('acCupoUnidad').value,
      pago_texto: $('acPagoTxt').value, banco_texto: $('acBanco').value, pago_comprobante: $('acComprobante').checked,
      cliente_telefono: $('acClienteTel').value, cliente_instagram: $('acClienteIg').value,
      pedido_minimo: $('acMinimo').value, prefijo_pedido: $('acPrefijo').value, mensajes: mensajes
    };
  }
})();
