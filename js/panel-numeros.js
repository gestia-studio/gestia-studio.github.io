/* Plantilla Catálogo · panel del dueño: "Tus números" en Inicio (período, ventas, ticket, lo más vendido y clientes). */
(function () {
  var G = window.Gestia, $ = G.$, esc = G.esc;
  var periodo = 'mes';
  var PERIODOS = [['semana', 'Esta semana'], ['mes', 'Este mes'], ['mespasado', 'Mes pasado'], ['3meses', 'Últimos 3 meses']];
  var DIA_CORTO = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  var MES_CORTO = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  var grafico = [];                                   // los tramos del gráfico pintado, para la ayuda al pasar el mouse

  G.panelNumeros = { pintar: pintar, porCobrar: porCobrar };

  function D() { return G.panel.datos(); }
  function hoy() { return D().hoy; }
  function dia(f) { return f.slice(0, 10); }
  function fecha(f) { return new Date(f + 'T12:00:00'); }
  function lunes(f) { return G.sumarDias(f, -((fecha(f).getDay() + 6) % 7)); }
  function finDeMes(f) { var d = fecha(f.slice(0, 7) + '-01'); return G.sumarDias(f.slice(0, 7) + '-01', new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() - 1); }
  function mesAnterior(f) { var d = fecha(f.slice(0, 7) + '-01'); d.setMonth(d.getMonth() - 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-01'; }
  function diasEntre(a, b) { return Math.round((fecha(b) - fecha(a)) / 864e5); }
  function min(a, b) { return a < b ? a : b; }
  function max(a, b) { return a > b ? a : b; }
  function nombreMes(f) { return G.MESES[Number(f.slice(5, 7)) - 1]; }
  function corto(f) { return Number(f.slice(8, 10)) + ' ' + MES_CORTO[Number(f.slice(5, 7)) - 1]; }
  function vivos() { return D().pedidos.filter(function (p) { return p.estado !== 'Cancelado'; }); }

  /** Plata de pedidos vigentes que todavía no está marcada como pagada. */
  function porCobrar() {
    return vivos().filter(function (p) { return p.pago !== 'Pagado'; }).reduce(function (s, p) { return s + p.total; }, 0);
  }

  /**
   * El período elegido: desde/hasta (todo el período), corte (hasta dónde hay datos: hoy si no terminó),
   * el período anterior hasta la misma altura y cómo se agrupa el gráfico.
   */
  function rango(per) {
    var h = hoy(), r;
    if (per === 'semana') {
      var l = lunes(h);
      r = { desde: l, hasta: G.sumarDias(l, 6), porDia: true, ant: 'la semana pasada a esta altura' };
      r.antDesde = G.sumarDias(l, -7);
    } else if (per === 'mes' || per === 'mespasado') {
      var ini = per === 'mes' ? h.slice(0, 7) + '-01' : mesAnterior(h);
      var previo = mesAnterior(ini);
      r = { desde: ini, hasta: finDeMes(ini), ant: per === 'mes' ? nombreMes(previo) + ' a esta altura' : nombreMes(previo) };
      r.antDesde = previo;
      r.antFinMax = finDeMes(previo);
    } else {
      var desde = G.sumarDias(lunes(h), -7 * 12);
      r = { desde: desde, hasta: G.sumarDias(lunes(h), 6), ant: 'los 3 meses anteriores' };
      r.antDesde = G.sumarDias(desde, -7 * 13);
    }
    r.corte = min(r.hasta, h);
    r.antHasta = G.sumarDias(r.antDesde, diasEntre(r.desde, r.corte));
    if (r.antFinMax) r.antHasta = min(r.antHasta, r.antFinMax);
    return r;
  }

  function entre(ps, desde, hasta) {
    return ps.filter(function (p) { var c = dia(String(p.creado)); return c >= desde && c <= hasta; });
  }
  function suma(ps) { return ps.reduce(function (s, p) { return s + p.total; }, 0); }

  /** Tramos del gráfico: días de la semana, o semanas (lunes a domingo) recortadas al período. */
  function tramos(r, ps) {
    var t = [];
    if (r.porDia) {
      for (var i = 0; i < 7; i++) {
        var f = G.sumarDias(r.desde, i);
        t.push({ desde: f, hasta: f, etiqueta: DIA_CORTO[fecha(f).getDay()] + ' ' + Number(f.slice(8)), largo: G.fechaLarga(f) });
      }
    } else {
      for (var s = lunes(r.desde); s <= r.hasta; s = G.sumarDias(s, 7)) {
        var a = max(s, r.desde), b = min(G.sumarDias(s, 6), r.hasta);
        var mismoMes = a.slice(0, 7) === b.slice(0, 7);
        t.push({
          desde: a, hasta: b,
          etiqueta: r.desde.slice(0, 7) === r.hasta.slice(0, 7) ? Number(a.slice(8)) + '–' + Number(b.slice(8)) + ' ' + MES_CORTO[Number(a.slice(5, 7)) - 1] : corto(a),
          largo: a === b ? G.fechaLarga(a) : 'Del ' + Number(a.slice(8)) + (mismoMes ? '' : ' de ' + nombreMes(a)) + ' al ' + Number(b.slice(8)) + ' de ' + nombreMes(b)
        });
      }
    }
    t.forEach(function (x) {
      var del = entre(ps, x.desde, x.hasta);
      x.monto = suma(del);
      x.pedidos = del.length;
      x.futuro = x.desde > r.corte;
    });
    return t;
  }

  function clave(p) {
    return p.telefono ? 't' + p.telefono : p.instagram ? 'i' + String(p.instagram).toLowerCase() : 'n' + String(p.nombre || '').trim().toLowerCase();
  }

  // ---------- montos ----------
  function compacto(n) {
    if (n >= 1e6) return '$' + String(Math.round(n / 1e5) / 10).replace('.', ',') + ' M';
    if (n >= 1e4) return '$' + Math.round(n / 1e3) + ' mil';
    return G.clp(n);
  }
  function paso(maximo) {
    var crudo = maximo / 4, mag = Math.pow(10, Math.floor(Math.log10(crudo))), n = crudo / mag;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * mag;
  }
  function colorBarra() {
    var c = getComputedStyle(document.documentElement).getPropertyValue('--principal').trim() || '#5847d8';
    return /^#[0-9a-f]{6}$/i.test(c) && G.contraste(c, '#ffffff') >= 3 ? c : '#4a4759';
  }

  // ---------- pintar ----------
  function pintar() {
    var cont = $('inicioNumeros');
    if (!cont || !D()) return;
    var r = rango(periodo), todos = vivos();
    var ps = entre(todos, r.desde, r.corte), ant = entre(todos, r.antDesde, r.antHasta);
    var vendido = suma(ps), antes = suma(ant);
    var clientes = {}, historial = {};
    todos.forEach(function (p) { if (dia(String(p.creado)) <= r.corte) historial[clave(p)] = (historial[clave(p)] || 0) + 1; });
    ps.forEach(function (p) { clientes[clave(p)] = 1; });
    var nClientes = Object.keys(clientes).length;
    var repiten = Object.keys(clientes).filter(function (k) { return historial[k] > 1; }).length;

    var delta = '';
    if (antes > 0) {
      var pct = Math.round((vendido - antes) * 100 / antes);
      delta = '<small class="delta ' + (pct > 0 ? 'sube' : pct < 0 ? 'baja' : '') + '">' + (pct > 0 ? '▲ ' : pct < 0 ? '▼ ' : '') + Math.abs(pct) + '% vs ' + esc(r.ant) + '</small>';
    } else if (vendido > 0) {
      delta = '<small class="delta">Sin ventas en ' + esc(r.ant) + '</small>';
    }

    var html = '<div class="card numeros"><div class="fila-titulo"><h2>Tus números</h2></div>' +
      '<div class="periodos" role="group" aria-label="Período">' + PERIODOS.map(function (x) {
        return '<button type="button" data-periodo="' + x[0] + '" aria-pressed="' + (x[0] === periodo) + '">' + x[1] + '</button>';
      }).join('') + '</div>' +
      '<p class="muted chico periodo-txt">' + esc(textoRango(r)) + '</p>' +
      '<div class="kpis kpis-num">' +
      '<div class="kpi"><b>' + G.clp(vendido) + '</b><span>Vendido</span>' + delta + '</div>' +
      '<div class="kpi"><b>' + ps.length + '</b><span>' + (ps.length === 1 ? 'Pedido' : 'Pedidos') + '</span></div>' +
      '<div class="kpi"><b>' + (ps.length ? G.clp(vendido / ps.length) : '—') + '</b><span>Ticket promedio</span></div>' +
      '<div class="kpi"><b>' + nClientes + '</b><span>' + (nClientes === 1 ? 'Cliente' : 'Clientes') + '</span>' +
      (nClientes ? '<small class="delta">' + (repiten === 1 ? '1 volvió' : repiten + ' volvieron') + ' a comprar</small>' : '') + '</div></div>' +
      graficoHtml(r, ps) + masVendidosHtml(ps) + '</div>';
    cont.innerHTML = html;
  }

  function textoRango(r) {
    var tramo = r.corte < r.hasta ? 'desde el ' + G.fechaLarga(r.desde) + ' hasta hoy' : 'del ' + G.fechaLarga(r.desde) + ' al ' + G.fechaLarga(r.hasta);
    return 'Pedidos recibidos ' + tramo + '. No cuenta los cancelados.';
  }

  function graficoHtml(r, ps) {
    var t = tramos(r, ps);
    grafico = t;
    var titulo = r.porDia ? 'Ventas por día' : 'Ventas por semana';
    var maximo = Math.max.apply(null, t.map(function (x) { return x.monto; }));
    if (!maximo) return '<h3 class="num-sub">' + titulo + '</h3><div class="graf-vacio muted">Sin ventas en este período.</div>';
    var p = paso(maximo), tope = Math.ceil(maximo / p) * p, lineas = [];
    for (var v = 0; v <= tope + 1e-9; v += p) lineas.push(v);
    var etiquetaY = function (v) { return tope >= 1e4 ? compacto(v) : G.clp(v); };
    return '<h3 class="num-sub">' + titulo + '</h3>' +
      '<div class="graf" style="--color-barra:' + colorBarra() + '">' +
      '<div class="graf-plot"><div class="graf-grid" aria-hidden="true">' + lineas.map(function (v) {
        return '<div class="graf-linea" style="bottom:' + (v * 100 / tope) + '%"><span>' + etiquetaY(v) + '</span></div>';
      }).join('') + '</div>' +
      '<div class="graf-cols">' + t.map(function (x, i) {
        var alto = x.monto ? Math.max(1.5, x.monto * 100 / tope) : 0;
        return '<button type="button" class="graf-col' + (x.futuro ? ' futuro' : '') + '" data-tramo="' + i + '" aria-label="' + esc(x.largo + ': ' + G.clp(x.monto) + ', ' + x.pedidos + (x.pedidos === 1 ? ' pedido' : ' pedidos')) + '">' +
          (alto ? '<span class="graf-barra" style="height:' + alto + '%"></span>' : '') + '</button>';
      }).join('') + '</div></div>' +
      '<div class="graf-x" aria-hidden="true">' + t.map(function (x, i) {
        var clases = (x.futuro ? 'futuro ' : '') + (t.length > 7 && (t.length - 1 - i) % 3 ? 'x-sec' : '');
        return '<span' + (clases ? ' class="' + clases.trim() + '"' : '') + '>' + esc(x.etiqueta) + '</span>';
      }).join('') + '</div>' +
      '<div class="graf-tip" hidden><b></b><span></span></div></div>' +
      '<details class="tabla-vista"><summary>Ver como tabla</summary><table><thead><tr><th>' + (r.porDia ? 'Día' : 'Semana') + '</th><th>Pedidos</th><th>Vendido</th></tr></thead><tbody>' +
      t.filter(function (x) { return !x.futuro; }).map(function (x) {
        return '<tr><td>' + esc(x.largo) + '</td><td>' + x.pedidos + '</td><td>' + G.clp(x.monto) + '</td></tr>';
      }).join('') + '</tbody></table></details>';
  }

  function masVendidosHtml(ps) {
    var orden = [], porProd = {};
    ps.forEach(function (p) {
      p.items.forEach(function (it) {
        var k = it.producto_id || it.nombre;
        if (!porProd[k]) { porProd[k] = { nombre: it.nombre, unidades: 0, monto: 0 }; orden.push(k); }
        porProd[k].unidades += it.cantidad;
        porProd[k].monto += it.subtotal;
      });
    });
    var lista = orden.map(function (k) { return porProd[k]; })
      .sort(function (a, b) { return b.monto - a.monto || b.unidades - a.unidades; }).slice(0, 5);
    if (!lista.length) return '';
    var tope = lista[0].monto || 1;
    return '<h3 class="num-sub">Lo más vendido</h3><ol class="top-prod" style="--color-barra:' + colorBarra() + '">' + lista.map(function (x) {
      return '<li><div class="tp-fila"><span class="tp-nombre">' + esc(x.nombre) + '</span><span class="tp-num"><b>' + G.clp(x.monto) + '</b> · ' + x.unidades + (x.unidades === 1 ? ' unidad' : ' unidades') + '</span></div>' +
        '<span class="tp-barra"><i style="width:' + Math.max(2, x.monto * 100 / tope) + '%"></i></span></li>';
    }).join('') + '</ol>';
  }

  // ---------- interacción ----------
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-periodo]');
    if (!b || !D()) return;
    periodo = b.getAttribute('data-periodo');
    pintar();
  });

  function mostrarAyuda(col) {
    var graf = col.closest('.graf'), tip = graf.querySelector('.graf-tip'), x = grafico[Number(col.getAttribute('data-tramo'))];
    if (!x) return;
    tip.querySelector('b').textContent = G.clp(x.monto);
    tip.querySelector('span').textContent = x.largo + ' · ' + x.pedidos + (x.pedidos === 1 ? ' pedido' : ' pedidos');
    tip.hidden = false;
    var g = graf.getBoundingClientRect(), c = col.getBoundingClientRect(), barra = col.querySelector('.graf-barra');
    var arriba = (barra ? barra.getBoundingClientRect().top : c.bottom) - g.top;
    var centro = c.left + c.width / 2 - g.left;
    var ancho = tip.offsetWidth;
    tip.style.left = Math.max(0, Math.min(g.width - ancho, centro - ancho / 2)) + 'px';
    tip.style.top = Math.max(0, arriba - tip.offsetHeight - 8) + 'px';
  }
  function ocultarAyuda(graf) { var tip = graf && graf.querySelector('.graf-tip'); if (tip) tip.hidden = true; }
  document.addEventListener('pointerover', function (e) {
    var col = e.target.closest && e.target.closest('.graf-col');
    if (col) mostrarAyuda(col);
    else if (e.target.closest && !e.target.closest('.graf-tip')) document.querySelectorAll('.graf').forEach(ocultarAyuda);
  });
  document.addEventListener('focusin', function (e) {
    var col = e.target.closest && e.target.closest('.graf-col');
    if (col) mostrarAyuda(col);
  });
  document.addEventListener('focusout', function (e) {
    var col = e.target.closest && e.target.closest('.graf-col');
    if (col) ocultarAyuda(col.closest('.graf'));
  });
})();
