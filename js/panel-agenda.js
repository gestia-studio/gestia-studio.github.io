/* Plantilla Catálogo · panel del dueño: agenda (calendario del mes y hoja de cada día). */
(function () {
  var G = window.Gestia, $ = G.$, esc = G.esc;
  var mesVisto = '', diaSel = '';
  var SEMANA = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  var DIAS_PLURAL = ['domingos', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábados'];

  G.panelAgenda = { pintar: pintar, irADia: irADia };

  function D() { return G.panel.datos(); }
  function C() { return D().ajustes.catalogo; }
  function U() { return G.panelCatalogo.u; }
  function hoy() { return D().hoy; }
  function diaSemana(f) { return new Date(f + 'T12:00:00').getDay(); }
  function plural(n, uno, varios) { return n + ' ' + (n === 1 ? uno : varios); }

  /** Pedidos de un día que cuentan (los cancelados no). */
  function delDia(f) {
    return D().pedidos.filter(function (p) { return p.fecha_entrega === f && p.estado !== 'Cancelado'; });
  }

  /** Lo que muestra el calendario para un día. */
  function estadoDia(f) {
    var c = C(), ps = delDia(f);
    var uso = ps.reduce(function (s, p) { return s + p.capacidad; }, 0);
    return {
      pedidos: ps,
      pendientes: ps.filter(function (p) { return U().activo(p); }).length,
      uso: uso,
      cupo: c.cupo,
      cerrado: c.cerrados.indexOf(diaSemana(f)) >= 0,
      bloqueado: c.bloqueados.indexOf(f) >= 0,
      pasado: f < hoy()
    };
  }

  function nivelCupo(e) {
    if (!e.cupo || !e.uso) return '';
    var r = e.uso / e.cupo;
    return r >= 1 ? 'lleno' : r >= 0.7 ? 'casi' : 'libre';
  }

  function irADia(f) {
    diaSel = f;
    mesVisto = f.slice(0, 7);
    G.panel.irA('agenda');
    pintar();
  }

  // ---------- pintar ----------
  function pintar() {
    if (!D() || !G.panelCatalogo) return;
    if (!mesVisto) { diaSel = hoy(); mesVisto = diaSel.slice(0, 7); }
    var sec = $('p-agenda');
    if (!sec.dataset.listo) {
      sec.innerHTML = '<div class="agenda"><div class="ag-izq"><div class="card ag-cal" id="agCal"></div><div id="agSinFecha"></div></div>' +
        '<div class="ag-der" id="agDia"></div></div>';
      sec.dataset.listo = '1';
      sec.addEventListener('click', alTocar);
    }
    pintarMes();
    pintarSinFecha();
    pintarDia();
  }

  function pintarMes() {
    var p = mesVisto.split('-'), anio = Number(p[0]), mes = Number(p[1]);
    var primero = mesVisto + '-01';
    var hueco = (diaSemana(primero) + 6) % 7;                  // la semana parte el lunes
    var dias = new Date(anio, mes, 0).getDate();
    var celdas = [];
    for (var i = 0; i < hueco; i++) celdas.push('<span class="ag-vacio"></span>');
    var totalMes = 0;
    for (var d = 1; d <= dias; d++) {
      var f = mesVisto + '-' + String(d).padStart(2, '0');
      var e = estadoDia(f);
      totalMes += e.pedidos.length;
      var clases = ['ag-dia'];
      if (f === hoy()) clases.push('hoy');
      if (f === diaSel) clases.push('sel');
      if (e.pasado) clases.push('pasado');
      if (e.cerrado) clases.push('cerrado');
      else if (e.bloqueado) clases.push('bloqueado');
      var nivel = nivelCupo(e);
      var info = '';
      if (e.pedidos.length) {
        info = '<span class="ag-n' + (e.pendientes ? '' : ' hechos') + '">' + e.pedidos.length + '<em> ' + (e.pedidos.length === 1 ? 'pedido' : 'pedidos') + '</em></span>';
        if (e.cupo) info += '<span class="ag-barra ' + nivel + '"><i style="width:' + Math.min(100, Math.round(e.uso * 100 / e.cupo)) + '%"></i></span>' +
          '<span class="ag-uso">' + e.uso + '/' + e.cupo + '</span>';
      } else if (e.cerrado || e.bloqueado) {
        info = '<span class="ag-marca">' + (e.cerrado ? 'Cerrado' : 'Bloqueado') + '</span>';
      }
      var titulo = G.fechaLarga(f) + (e.pedidos.length ? ': ' + plural(e.pedidos.length, 'pedido', 'pedidos') : '') +
        (e.cupo && e.uso ? ', ' + e.uso + ' de ' + e.cupo + ' ' + C().cupo_unidad : '') + (e.cerrado ? ', cerrado' : e.bloqueado ? ', bloqueado' : '');
      celdas.push('<button type="button" class="' + clases.join(' ') + '" data-dia="' + f + '" aria-label="' + esc(titulo) + '"' + (f === diaSel ? ' aria-pressed="true"' : '') + '>' +
        '<span class="ag-num">' + d + '</span>' + info + '</button>');
    }
    $('agCal').innerHTML =
      '<div class="ag-cabeza"><button type="button" class="btn sec chico" data-mes="-1" aria-label="Mes anterior">‹</button>' +
      '<div class="ag-titulo"><b>' + G.MESES[mes - 1] + ' ' + anio + '</b><span class="muted">' + (totalMes ? plural(totalMes, 'pedido', 'pedidos') : 'Sin pedidos') + '</span></div>' +
      '<button type="button" class="btn sec chico" data-mes="1" aria-label="Mes siguiente">›</button>' +
      (mesVisto !== hoy().slice(0, 7) ? '<button type="button" class="btn sec chico" data-mes="0">Hoy</button>' : '') + '</div>' +
      '<div class="ag-semana">' + SEMANA.map(function (s) { return '<span>' + s + '</span>'; }).join('') + '</div>' +
      '<div class="ag-grilla">' + celdas.join('') + '</div>' +
      '<div class="ag-leyenda">' + (C().cupo
        ? '<span><i class="libre"></i>Con cupo</span><span><i class="casi"></i>Casi lleno</span><span><i class="lleno"></i>Lleno</span>'
        : '<span class="muted">Sin cupo diario: lo puedes fijar en Ajustes.</span>') +
      '<span><i class="cerrado"></i>Sin entregas</span></div>';
  }

  function pintarSinFecha() {
    var ps = D().pedidos.filter(function (p) { return !p.fecha_entrega && U().activo(p); });
    $('agSinFecha').innerHTML = ps.length ? '<div class="card"><div class="fila-titulo"><h2>Sin día de entrega</h2><span class="chip aviso">' + ps.length + '</span></div>' +
      '<p class="muted chico" style="margin-top:0">Ábrelos para fijarles un día y aparecerán en el calendario.</p>' +
      '<div class="ag-lista">' + ps.map(function (p) { return filaCorta(p, false); }).join('') + '</div></div>' : '';
  }

  // ---------- el día ----------
  function pintarDia() {
    var f = diaSel, e = estadoDia(f), c = C();
    var chips = (f === hoy() ? '<span class="chip marca">Hoy</span>' : e.pasado ? '<span class="chip">Pasado</span>' : '') +
      (e.cerrado ? '<span class="chip">Sin entregas</span>' : e.bloqueado ? '<span class="chip error">Bloqueado</span>' : '');
    var resumen = e.pedidos.length ? plural(e.pedidos.length, 'pedido', 'pedidos') + (e.pendientes < e.pedidos.length ? ' · ' + (e.pedidos.length - e.pendientes) + ' entregados' : '') : 'Sin pedidos';
    var cupoTxt = e.cupo ? '<div class="ag-cupo-dia ' + nivelCupo(e) + '"><div><b>' + e.uso + '</b> de ' + e.cupo + ' ' + esc(c.cupo_unidad) + '</div>' +
      '<span class="ag-barra ' + nivelCupo(e) + '"><i style="width:' + Math.min(100, Math.round(e.uso * 100 / e.cupo)) + '%"></i></span>' +
      '<div class="muted chico">' + (e.pasado || e.cerrado || e.bloqueado ? '' : e.uso >= e.cupo ? 'Lleno: tus clientes ya no pueden elegir este día.' : 'Quedan ' + (e.cupo - e.uso) + ' para pedidos nuevos.') + '</div></div>' : '';

    var acciones = [];
    if (!e.pasado && !e.cerrado) acciones.push('<button type="button" class="btn sec chico" data-bloquear="' + (e.bloqueado ? '0' : '1') + '">' + (e.bloqueado ? 'Desbloquear día' : 'Bloquear día') + '</button>');
    if (e.pedidos.length) acciones.push('<button type="button" class="btn chico" id="agImprimir">Imprimir hoja del día</button>');
    var nota = e.cerrado ? '<p class="muted chico">Los ' + DIAS_PLURAL[diaSemana(f)] + ' no hay entregas. Lo cambias en <a href="#" data-ir="ajustes" data-a="acEntregaCard">Ajustes</a>.</p>'
      : e.bloqueado && !e.pasado ? '<p class="muted chico">Tus clientes no pueden elegir este día.' + (e.pedidos.length ? ' Los pedidos que ya tenía se mantienen.' : '') + '</p>' : '';

    var html = '<div class="card ag-dia-card"><div class="fila-titulo"><h2>' + esc(primeraMayus(G.fechaLarga(f))) + '</h2><span>' + chips + '</span></div>' +
      '<p class="muted" style="margin:-.2em 0 .8em">' + resumen + '</p>' + cupoTxt + nota +
      (acciones.length ? '<div class="acciones">' + acciones.join('') + '</div>' : '') + '</div>';

    if (e.pedidos.length) {
      html += '<div class="card"><h2>Qué preparar</h2>' + prepararHtml(e.pedidos) + '</div>' +
        '<div class="card"><h2>Entregas</h2>' + entregasHtml(e.pedidos) + '</div>';
    } else if (!e.cerrado) {
      html += '<div class="card vacio-chico"><span class="muted">' + (e.pasado ? 'Este día no tuvo pedidos.' : 'Todavía no hay pedidos para este día.') + '</span></div>';
    }
    $('agDia').innerHTML = html;
  }

  function ahora() {
    var d = new Date(), dos = function (n) { return String(n).padStart(2, '0'); };
    return G.fechaCorta(d.getFullYear() + '-' + dos(d.getMonth() + 1) + '-' + dos(d.getDate()) + ' ' + dos(d.getHours()) + ':' + dos(d.getMinutes()));
  }

  function primeraMayus(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  /** Totales por producto y, dentro, por variante y opciones. Los personalizados muestran lo que pidió cada cliente. */
  function totales(pedidos) {
    var orden = [], porProd = {};
    pedidos.forEach(function (p) {
      p.items.forEach(function (it) {
        var k = it.producto_id || it.nombre;
        if (!porProd[k]) { porProd[k] = { nombre: it.nombre, cantidad: 0, variantes: [], porVar: {}, notas: [] }; orden.push(k); }
        var x = porProd[k];
        x.cantidad += it.cantidad;
        var ops = it.detalle && it.detalle.opciones ? it.detalle.opciones : {};
        var claves = Object.keys(ops);
        if (claves.length) {
          var txt = claves.map(function (c) { return ops[c]; }).join(' · ');
          if (!x.porVar[txt]) { x.porVar[txt] = 0; x.variantes.push(txt); }
          x.porVar[txt] += it.cantidad;
        }
        if (it.detalle && it.detalle.descripcion) x.notas.push({ id: p.id, nombre: p.nombre, cantidad: it.cantidad, texto: it.detalle.descripcion });
      });
    });
    return orden.map(function (k) { return porProd[k]; }).sort(function (a, b) { return b.cantidad - a.cantidad || a.nombre.localeCompare(b.nombre); });
  }

  function prepararHtml(pedidos) {
    return '<div class="ag-preparar">' + totales(pedidos).map(function (x) {
      return '<div class="ag-prod"><div class="ag-prod-fila"><b>' + esc(x.nombre) + '</b><span class="ag-cant">' + x.cantidad + '</span></div>' +
        (x.variantes.length ? '<div class="ag-vars">' + x.variantes.map(function (v) {
          return '<span>' + esc(v) + ' <b>×' + x.porVar[v] + '</b></span>';
        }).join('') + '</div>' : '') +
        (x.notas.length ? '<ul class="ag-notas">' + x.notas.map(function (n) {
          return '<li><button type="button" class="boton-texto" data-pedido="' + esc(n.id) + '">' + esc(n.id) + '</button> ' + esc(n.nombre.split(' ')[0]) + (n.cantidad > 1 ? ' (' + n.cantidad + ')' : '') + ': <span class="cita">“' + esc(n.texto) + '”</span></li>';
        }).join('') + '</ul>' : '') + '</div>';
    }).join('') + '</div>';
  }

  /** Retiros, despachos por comuna y por coordinar. */
  function grupos(pedidos) {
    var g = [], porClave = {};
    function poner(clave, titulo, p) {
      if (!porClave[clave]) { porClave[clave] = { titulo: titulo, pedidos: [] }; g.push(clave); }
      porClave[clave].pedidos.push(p);
    }
    pedidos.forEach(function (p) {
      if (p.entrega === 'retiro') poner('0', 'Retiro', p);
      else if (p.entrega === 'despacho') poner('1' + (p.zona || '').toLowerCase(), 'Despacho · ' + (p.zona || 'sin comuna'), p);
      else poner('2', 'Por coordinar', p);
    });
    return g.sort().map(function (k) {
      var x = porClave[k];
      x.pedidos.sort(function (a, b) { return (a.direccion || '').localeCompare(b.direccion || '') || a.id.localeCompare(b.id); });
      return x;
    });
  }

  function entregasHtml(pedidos) {
    return grupos(pedidos).map(function (gr) {
      return '<div class="ag-grupo"><div class="grupo-fecha"><span>' + esc(gr.titulo) + '</span><span class="muted">' + plural(gr.pedidos.length, 'pedido', 'pedidos') + '</span></div>' +
        '<div class="ag-lista">' + gr.pedidos.map(function (p) { return filaCorta(p, true); }).join('') + '</div></div>';
    }).join('');
  }

  function filaCorta(p, conBotones) {
    var u = U(), botones = '';
    if (conBotones) {
      if (['Nuevo', 'Confirmado', 'En preparación'].indexOf(p.estado) >= 0) botones += '<button type="button" class="btn sec chico" data-marcar="' + esc(p.id) + '" data-estado="Listo">Listo</button>';
      if (u.activo(p)) botones += '<button type="button" class="btn sec chico" data-marcar="' + esc(p.id) + '" data-estado="Entregado">Entregado</button>';
    }
    var lugar = p.entrega === 'despacho' && p.direccion ? p.direccion : p.fecha_entrega && !conBotones ? G.fechaLarga(p.fecha_entrega) : '';
    return '<div class="ag-ped' + (u.activo(p) ? '' : ' hecho') + '"><button type="button" class="ag-ped-info" data-pedido="' + esc(p.id) + '">' +
      '<span class="ag-ped-titulo"><b>' + esc(p.id) + '</b> · ' + esc(p.nombre) + '</span>' +
      '<span class="pf-meta">' + esc(u.resumenItems(p)) + '</span>' +
      (lugar ? '<span class="pf-meta">' + esc(lugar) + '</span>' : '') +
      '<span class="pf-chips">' + u.chipEstado(p.estado) + u.chipPago(p.pago) + '<b>' + G.clp(p.total) + '</b></span></button>' +
      (botones ? '<div class="ag-ped-botones">' + botones + '</div>' : '') + '</div>';
  }

  // ---------- acciones ----------
  function alTocar(e) {
    var t;
    if ((t = e.target.closest('[data-dia]'))) {
      diaSel = t.getAttribute('data-dia');
      pintarMes();
      pintarDia();
      if (window.matchMedia('(max-width: 860px)').matches) $('agDia').scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if ((t = e.target.closest('[data-mes]'))) {
      var paso = Number(t.getAttribute('data-mes'));
      if (!paso) { mesVisto = hoy().slice(0, 7); diaSel = hoy(); }
      else {
        var p = mesVisto.split('-'), d = new Date(Number(p[0]), Number(p[1]) - 1 + paso, 1);
        mesVisto = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
        diaSel = mesVisto === hoy().slice(0, 7) ? hoy() : mesVisto + '-01';
      }
      pintar();
    } else if ((t = e.target.closest('[data-marcar]'))) {
      marcar(t, t.getAttribute('data-marcar'), t.getAttribute('data-estado'));
    } else if ((t = e.target.closest('[data-bloquear]'))) {
      bloquear(t, t.getAttribute('data-bloquear') === '1');
    } else if (e.target.closest('#agImprimir')) {
      imprimir();
    }
  }

  function marcar(btn, id, estado) {
    var listo = G.ocupado(btn, '…');
    G.panel.llamar('panel.guardarPedido', { id: id, cambios: { estado: estado } }).then(function (r) {
      listo();
      var ps = D().pedidos;
      for (var i = 0; i < ps.length; i++) if (ps[i].id === id) ps[i] = r.pedido;
      U().refrescar();
      G.toast(id + ': ' + estado.toLowerCase() + ' ✓ Ábrelo si quieres avisarle al cliente.');
    }).catch(function (e) { listo(); G.panel.manejar(e); });
  }

  function bloquear(btn, si) {
    var f = diaSel, n = delDia(f).length;
    var lista = C().bloqueados.filter(function (x) { return x !== f && x >= hoy(); });
    if (si) lista.push(f);
    lista.sort();
    var listo = G.ocupado(btn, 'Guardando…');
    G.panel.llamar('panel.guardarAjustes', { dias_bloqueados: lista }).then(function (r) {
      listo();
      C().bloqueados = r.ajustes.catalogo.bloqueados;
      U().bloqueo(f, si);
      pintar();
      G.toast(si ? 'Día bloqueado ✓' + (n === 1 ? ' El pedido que ya tenía se mantiene.' : n ? ' Los ' + n + ' pedidos que ya tenía se mantienen.' : ' Nadie podrá pedir para ese día.') : 'Día abierto otra vez ✓');
    }).catch(function (e) { listo(); G.panel.manejar(e); });
  }

  // ---------- hoja para imprimir ----------
  function imprimir() {
    var f = diaSel, e = estadoDia(f), a = D().ajustes, u = U();
    var hoja = $('hojaDia');
    if (!hoja) { hoja = document.createElement('div'); hoja.id = 'hojaDia'; document.body.appendChild(hoja); }
    var detalleItem = function (it) {
      var d = it.detalle, partes = [];
      if (d) {
        Object.keys(d.opciones || {}).forEach(function (k) { partes.push(k + ': ' + d.opciones[k]); });
        if (d.descripcion) partes.push('“' + d.descripcion + '”');
      }
      return '<li>' + it.cantidad + ' × ' + esc(it.nombre) + (partes.length ? ' <small>(' + esc(partes.join(' · ')) + ')</small>' : '') + '</li>';
    };
    hoja.innerHTML = '<header><div><b>' + esc(a.negocio_nombre) + '</b><h1>' + esc(primeraMayus(G.fechaLarga(f))) + ' de ' + f.slice(0, 4) + '</h1></div>' +
      '<div class="hd-resumen">' + plural(e.pedidos.length, 'pedido', 'pedidos') + (e.cupo ? '<br>' + e.uso + ' de ' + e.cupo + ' ' + esc(C().cupo_unidad) : '') + '</div></header>' +
      '<h2>Qué preparar</h2><table class="hd-tabla"><thead><tr><th></th><th>Producto</th><th>Detalle</th><th>Cant.</th></tr></thead><tbody>' +
      totales(e.pedidos).map(function (x) {
        var filas = x.variantes.length ? x.variantes.map(function (v) { return [v, x.porVar[v]]; }) : [['', x.cantidad]];
        var sinVar = x.cantidad - x.variantes.reduce(function (s, v) { return s + x.porVar[v]; }, 0);
        if (x.variantes.length && sinVar > 0) filas.push(['Sin opciones', sinVar]);
        return filas.map(function (fl, i) {
          return '<tr' + (i ? '' : ' class="hd-primera"') + '><td class="hd-caja">☐</td><td>' + (i ? '' : '<b>' + esc(x.nombre) + '</b>' + (filas.length > 1 ? ' <small>(' + x.cantidad + ')</small>' : '')) + '</td><td>' + esc(fl[0]) + '</td><td class="hd-num">' + fl[1] + '</td></tr>';
        }).join('') + x.notas.map(function (n) {
          return '<tr><td></td><td></td><td class="hd-nota">“' + esc(n.texto) + '” <small>' + esc(n.id) + '</small></td><td class="hd-num">' + n.cantidad + '</td></tr>';
        }).join('');
      }).join('') + '</tbody></table>' +
      '<h2>Entregas</h2>' + grupos(e.pedidos).map(function (gr) {
        return '<h3>' + esc(gr.titulo) + ' · ' + gr.pedidos.length + '</h3>' + gr.pedidos.map(function (p) {
          return '<div class="hd-ped"><div class="hd-ped-cabeza"><span class="hd-caja">☐</span><b>' + esc(p.id) + ' · ' + esc(p.nombre) + '</b>' +
            '<span>' + esc(u.telefono(p.telefono)) + (p.instagram ? ' · @' + esc(p.instagram) : '') + '</span>' +
            '<span class="hd-total">' + G.clp(p.total) + ' · ' + esc(p.pago === 'Pagado' ? 'Pagado' : 'Pago: ' + p.pago.toLowerCase()) + '</span></div>' +
            (p.entrega === 'despacho' ? '<div class="hd-dir">' + esc(p.direccion) + '</div>' : '') +
            '<ul>' + p.items.map(detalleItem).join('') + '</ul>' +
            (p.comentario ? '<div class="hd-com">Comentario: “' + esc(p.comentario) + '”</div>' : '') +
            (p.notas ? '<div class="hd-com">Notas: ' + esc(p.notas) + '</div>' : '') + '</div>';
        }).join('');
      }).join('') +
      '<footer>Impreso el ' + esc(ahora()) + '</footer>';
    document.body.classList.add('imprimiendo-hoja');
    var fin = function () { document.body.classList.remove('imprimiendo-hoja'); window.removeEventListener('afterprint', fin); };
    window.addEventListener('afterprint', fin);
    window.print();
  }
})();
