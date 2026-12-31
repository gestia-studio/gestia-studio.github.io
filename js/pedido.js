/* "Mi pedido": pedido.html?n=negocio&p=numero&t=clave-del-enlace */
(function () {
  var G = window.Gestia, $ = G.$, esc = G.esc;
  var slug = G.param('n').toLowerCase(), id = G.param('p'), token = G.param('t');
  var PASOS = ['Nuevo', 'Confirmado', 'En preparación', 'Listo', 'Entregado'];
  var TEXTO_ESTADO = {
    'Nuevo': 'Recibimos tu pedido. Pronto te confirmamos.',
    'Confirmado': 'Tu pedido está confirmado.',
    'En preparación': 'Estamos preparando tu pedido.',
    'Listo': 'Tu pedido está listo.',
    'Entregado': 'Tu pedido fue entregado. ¡Gracias!',
    'Cancelado': 'Este pedido fue cancelado.'
  };
  // Un personalizado que se conversa: primero la propuesta, después el pago.
  var NOMBRE_CONVERSAR = { 'Nuevo': 'Por conversar', 'Confirmado': 'Propuesta aceptada' };
  var D = null;

  function error(msg) {
    G.mostrar('cargando', false);
    $('errorGeneral').innerHTML = '<div class="icono">🔎</div><h2>No encontramos tu pedido</h2><p class="muted">' + esc(msg) + '</p>';
    G.mostrar('errorGeneral', true);
  }

  function cabecera(m) {
    document.title = 'Mi pedido · ' + (m.nombre || '');
    G.aplicarColores(m.color_principal, m.color_fondo);
    G.aplicarEstilo(m);
    if (m.logo) { $('logo').src = m.logo; G.mostrar('logo', true); }
    else { $('inicial').textContent = G.inicial(m.nombre); G.mostrar('inicial', true); }
    $('nombre').innerHTML = '<a href="' + esc(G.urlPublica(slug)) + '">' + esc(m.nombre || '') + '</a>';
  }

  function chipPago(p) {
    var c = { 'Pendiente': 'aviso', 'Comprobante recibido': 'marca', 'Pagado': 'ok' }[p] || '';
    return '<span class="chip ' + c + '">' + esc(p === 'Comprobante recibido' ? 'Comprobante enviado' : p) + '</span>';
  }

  function pintar() {
    var p = D.pedido, m = D.negocio, pago = D.pago;
    var cancelado = p.estado === 'Cancelado';
    var i = PASOS.indexOf(p.estado);
    var canal = p.contacto === 'instagram' ? 'Instagram' : 'WhatsApp';
    var nombreEstado = function (e) { return (p.conversar && NOMBRE_CONVERSAR[e]) || e; };
    var texto = p.por_conversar ? 'Recibimos tu idea. Te escribiremos por ' + canal + ' para conversar tu diseño y enviarte la propuesta.' : TEXTO_ESTADO[p.estado] || '';
    var html = '<div class="card"><div class="fila-titulo"><h2>Pedido ' + esc(p.id) + '</h2>' +
      '<span class="chip ' + (cancelado ? 'error' : p.estado === 'Entregado' ? 'ok' : 'marca') + '">' + esc(nombreEstado(p.estado)) + '</span></div>' +
      '<p class="muted" style="margin:0 0 1em">Hola ' + esc(p.nombre) + '. ' + esc(texto) + '</p>';
    if (!cancelado) {
      html += '<ol class="linea-tiempo">' + PASOS.map(function (e, j) {
        return '<li class="' + (j < i ? 'hecho' : j === i ? 'actual' : '') + '"><span></span>' + esc(nombreEstado(e)) + '</li>';
      }).join('') + '</ol>';
    }
    html += '</div>';

    // Un personalizado sin precio base: mientras se conversa no tiene monto; después, el precio sale de la propuesta.
    var monto = function (n) { return !n && p.conversar ? (p.por_conversar ? 'A conversar' : 'En la propuesta') : G.clp(n); };
    html += '<div class="card"><h2>Tu pedido</h2><div class="t-carrito">' + p.items.map(function (it) {
      var d = it.detalle, partes = [];
      if (d) {
        Object.keys(d.opciones || {}).forEach(function (k) { partes.push(k + ': ' + d.opciones[k]); });
        if (d.descripcion) partes.push('“' + d.descripcion + '”');
        if (d.a_pedido) partes.push((d.a_pedido >= it.cantidad ? 'A pedido' : d.a_pedido + ' a pedido') + ' (' + (d.plazo || '') + ')');
      }
      return '<div class="linea"><div><b>' + it.cantidad + ' × ' + esc(it.nombre) + '</b>' +
        (partes.length ? '<div class="t-detalle">' + esc(partes.join(' · ')) + '</div>' : '') + '</div><b>' + monto(it.subtotal) + '</b></div>';
    }).join('') + '</div><hr class="separador">' +
      '<div class="t-detalle" style="margin-bottom:.8em">' +
      (p.entrega === 'despacho' ? '<b>Despacho</b> a ' + esc(p.direccion) + ', ' + esc(p.zona) : p.entrega === 'retiro' ? '<b>Retiro</b>' : '<b>Entrega</b>: por coordinar') +
      (p.fecha_entrega ? '<br><b>Día</b>: ' + esc(G.fechaLarga(p.fecha_entrega)) : '') + '</div>' +
      '<div class="totales"><span>Productos</span><span>' + monto(p.subtotal) + '</span>' +
      (p.despacho ? '<span>Despacho</span><span>' + G.clp(p.despacho) + '</span>' : '') +
      // Si la tienda acordó otro total (propuesta aceptada o precio cambiado), se muestra la diferencia.
      (p.total !== p.subtotal + p.despacho ? '<span>' + (p.conversar ? 'Ajuste de la propuesta' : 'Ajuste acordado') + '</span><span>' +
        (p.total > p.subtotal + p.despacho ? '+' : '−') + G.clp(Math.abs(p.total - p.subtotal - p.despacho)) + '</span>' : '') +
      '<span class="total">' + (p.por_conversar ? 'Total estimado' : 'Total') + '</span><span class="total">' + monto(p.total) + '</span></div></div>';

    var puedeSubir = pago.comprobante && !cancelado && p.pago !== 'Pagado' && !p.por_conversar;
    html += '<div class="card"><div class="fila-titulo"><h2>Pago</h2>' + (p.por_conversar ? '' : chipPago(p.pago)) + '</div>';
    if (p.por_conversar && !cancelado) {
      html += '<p>Todavía no pagas. Primero conversamos tu diseño y, cuando estés de acuerdo con la propuesta, aquí verás el precio final y los datos para pagar.</p>';
    } else if (p.pago === 'Pagado') html += '<p class="muted">Tu pago está confirmado. ¡Gracias!</p>';
    else if (!cancelado) {
      html += (pago.texto ? '<p>' + esc(pago.texto) + '</p>' : '') +
        (pago.banco ? '<div class="banco">' + esc(pago.banco) + '</div><div class="acciones" style="margin:.6em 0 1em"><button type="button" class="btn sec chico" id="copiarBanco">Copiar datos</button></div>' : '');
      if (p.comprobantes) html += '<p class="muted">Recibimos ' + (p.comprobantes > 1 ? p.comprobantes + ' comprobantes' : 'tu comprobante') + '. Te avisaremos cuando confirmemos el pago.</p>';
      if (puedeSubir) {
        html += '<label class="btn ' + (p.comprobantes ? 'sec ' : '') + 'subir" id="btnSubir">' + (p.comprobantes ? 'Subir otro comprobante' : 'Subir comprobante') +
          '<input type="file" id="archivo" accept="image/*,application/pdf"></label>';
      }
    }
    html += '</div>';

    if (m.whatsapp || m.instagram) {
      html += '<div class="acciones" style="justify-content:center;margin-top:16px">' +
        (m.whatsapp ? '<a class="btn wa" target="_blank" rel="noopener" href="' + esc(G.waLink(m.whatsapp, 'Hola, te escribo por mi pedido ' + p.id)) + '">Escribir por WhatsApp</a>' : '') +
        (m.instagram ? '<a class="btn sec" target="_blank" rel="noopener" href="' + esc(G.igLink(m.instagram)) + '">@' + esc(m.instagram) + '</a>' : '') + '</div>';
    }
    $('contenido').innerHTML = html;
    if ($('copiarBanco')) $('copiarBanco').onclick = function () { G.copiar(pago.banco, 'Datos copiados ✓'); };
    if ($('archivo')) $('archivo').onchange = subir;
  }

  function subir() {
    var f = this.files[0];
    this.value = '';
    if (!f) return;
    var btn = $('btnSubir');
    btn.classList.add('ocupado');
    btn.firstChild.textContent = 'Subiendo…';
    G.leerArchivo(f).then(function (a) {
      return G.api('publico.comprobante', { p: id, t: token, archivo: { nombre: a.nombre, tipo: a.tipo, base64: a.base64 } }, { n: slug });
    }).then(function (r) {
      D.pedido = r.pedido;
      pintar();
      G.toast('Comprobante enviado ✓');
    }).catch(function (e) {
      btn.classList.remove('ocupado');
      btn.firstChild.textContent = 'Subir comprobante';
      G.toast(e.message, 'error');
    });
  }

  if (!slug || !id || !token) return error('El enlace está incompleto. Ábrelo tal como te llegó.');
  G.api('publico.pedido', { p: id, t: token }, { n: slug }).then(function (r) {
    D = r;
    cabecera(r.negocio);
    G.mostrar('cargando', false);
    G.mostrar('vistaPedido', true);
    G.mostrar('pie', true);
    pintar();
  }).catch(function (e) { error(e.message); });
})();
