/* Panel · «Tu página»: el editor de la página pública. A la izquierda, las páginas del menú y sus bloques, la cabecera
   y el aspecto (estilo, letras de Google Fonts, colores); a la derecha, la página real con lo que se está cambiando
   (index.html?vista=previa en un iframe del mismo sitio, que se repinta con cada cambio). En el celular, la página se
   ve con «Ver cómo queda». Lo que se cambia se guarda solo como borrador; los clientes lo ven al tocar «Publicar».
   El motor vuelve a revisar todo (LogicPagina.gs). */
(function () {
  var G = window.Gestia, $ = G.$, esc = G.esc;
  var COLORES = ['#b4532a', '#c2410c', '#be123c', '#a21caf', '#6d28d9', '#1d4ed8', '#0f766e', '#15803d', '#4d7c0f', '#1f2937'];
  var FONDOS = ['#fbf7f2', '#ffffff', '#fff7ed', '#fdf2f8', '#f5f3ff', '#eff6ff', '#f0fdf4', '#f4f4f5', '#1f1d2b'];
  var LETRAS = [['sistema', 'Moderna'], ['serif', 'Elegante'], ['grotesca', 'Minimal'], ['redonda', 'Amigable']];
  var ICONOS = { texto: '¶', texto_foto: '◧', galeria: '▦', botones: '↗', productos: '🛍', destacados: '★', preguntas: '?', resenas: '❝', contacto: '✆' };
  var AYUDA = {
    texto: 'Un título y un texto: quiénes son, cómo comprar, cuidados…',
    texto_foto: 'Un texto con una foto al lado.',
    galeria: 'Varias fotos, en grilla o en carrusel.',
    botones: 'Botones que llevan a otro sitio: tu catálogo en PDF, una guía de tallas…',
    productos: 'Tu tienda: el catálogo entero o algunas categorías. Aquí te hacen los pedidos.',
    destacados: 'Algunos productos elegidos, para mostrarlos donde quieras.',
    preguntas: 'Preguntas y respuestas que se abren al tocarlas.',
    resenas: 'Lo que dicen tus clientes (tú las escribes).',
    contacto: 'WhatsApp, Instagram, correo, dirección con «Cómo llegar» y horario.'
  };
  var TITULOS = { galeria: 'Galería', preguntas: 'Preguntas frecuentes', resenas: 'Lo que dicen nuestros clientes', contacto: 'Contacto', destacados: 'Los favoritos' };

  var E = null;            // respuesta de panel.pagina: {pagina, estado, avisos, imagenes, contacto, tipos, limites, catalogo}
  var sub = 'paginas';     // paginas | cabecera | aspecto
  var selP = '', abierto = ''; // página elegida y bloque abierto
  var algunas = {};        // bloques de Productos en modo «algunas categorías» (aunque todavía no marquen ninguna)
  var sucio = false, enVuelo = null, reloj = null, vistaLista = false, cuadro = 0, marcoCargado = false;

  function llamar(a, d) { return G.panel.llamar(a, d); }
  function doc() { return E.pagina; }
  function paginaPorId(id) { return doc().paginas.filter(function (p) { return p.id === id; })[0] || null; }
  function bloquePorId(id) {
    for (var i = 0; i < doc().paginas.length; i++) {
      var b = doc().paginas[i].bloques.filter(function (x) { return x.id === id; })[0];
      if (b) return b;
    }
    return null;
  }
  function pagSel() { return paginaPorId(selP) || doc().paginas[0] || null; }
  function nuevoId(prefijo) {
    var id;
    do id = prefijo + Date.now().toString(36).slice(-5) + Math.random().toString(36).slice(2, 6);
    while (paginaPorId(id) || bloquePorId(id));
    return id;
  }
  /** «b:id.items.2.pregunta» → [objeto, clave]. */
  function lugar(ruta) {
    var partes = ruta.split('.'), cab = partes.shift(), o;
    if (cab === 'aspecto' || cab === 'cabecera') o = doc()[cab];
    else if (cab.indexOf('p:') === 0) o = paginaPorId(cab.slice(2));
    else if (cab.indexOf('b:') === 0) o = bloquePorId(cab.slice(2));
    while (o && partes.length > 1) o = o[partes.shift()];
    return [o, partes[0]];
  }
  function leer(ruta) { var l = lugar(ruta); return l[0] ? l[0][l[1]] : undefined; }
  function poner(ruta, v) { var l = lugar(ruta); if (l[0]) l[0][l[1]] = v; }

  // ---------- cargar, guardar, publicar ----------
  function abrir() {
    if (!marcoCargado) {
      marcoCargado = true;
      var url = './?n=' + encodeURIComponent(G.panel.slug) + '&vista=previa';
      $('ppMarco').src = url;
      $('ppAbrir').href = url;
    }
    if (!sucio && !enVuelo) cargar(); // trae lo último (el catálogo pudo cambiar)
  }

  function cargar() {
    if (!E) $('ppEditor').innerHTML = '<div class="spinner"></div>';
    return llamar('panel.pagina').then(function (r) { recibir(r, true); }).catch(G.panel.manejar);
  }

  /** Usa una respuesta del motor. todo: también el documento (si no, se queda lo que se está escribiendo). */
  function recibir(r, todo) {
    var antes = E;
    E = Object.assign({}, r, { imagenes: Object.assign({}, antes ? antes.imagenes : {}, r.imagenes) });
    if (!todo && antes) E.pagina = antes.pagina;
    if (!paginaPorId(selP)) { selP = doc().paginas.length ? doc().paginas[0].id : ''; abierto = ''; }
    pintarEstado();
    pintarAvisos();
    if (todo) { pintarEditor(); enviarVista(); }
  }

  /** Después de cambiar algo: la vista previa al tiro, y el borrador se guarda un momento después. */
  function cambio(repintar) {
    sucio = true;
    pintarEstado();
    enviarVista();
    clearTimeout(reloj);
    reloj = setTimeout(guardar, 1200);
    if (repintar) pintarEditor();
  }

  function guardar() {
    clearTimeout(reloj);
    if (enVuelo) return enVuelo.then(guardar);
    if (!sucio) return Promise.resolve();
    sucio = false;
    pintarEstado();
    enVuelo = llamar('panel.guardarBorrador', { pagina: JSON.parse(JSON.stringify(doc())) }).then(function (r) {
      enVuelo = null;
      recibir(r, false);
    }).catch(function (e) {
      enVuelo = null;
      sucio = true;
      pintarEstado(e.message);
      if (e.codigo !== 'validacion') G.panel.manejar(e);
      throw e;
    });
    return enVuelo;
  }

  function publicar() {
    var listo = G.ocupado($('ppPublicar'), 'Publicando…');
    clearTimeout(reloj);
    (enVuelo || Promise.resolve()).catch(function () { }).then(function () {
      sucio = false;
      return llamar('panel.publicar', { pagina: JSON.parse(JSON.stringify(doc())) });
    }).then(function (r) {
      listo();
      recibir(r, !sucio);
      if (r.ajustes) G.panel.actualizarAjustes(r.ajustes);
      G.toast(r.publicada ? '¡Listo! Tus clientes ya ven tu página nueva ✓' : 'No había cambios por publicar');
    }).catch(function (e) {
      listo();
      if (e.codigo === 'validacion') {
        E.avisos = e.errores && e.errores.length ? e.errores : [e.message];
        E.estado.cambios = true;
        pintarAvisos(true);
        pintarEstado();
      } else { sucio = true; pintarEstado(); G.panel.manejar(e); }
    });
  }

  function descartar() {
    if (!confirm('¿Descartar los cambios? Tu página vuelve a quedar como está publicada.')) return;
    clearTimeout(reloj);
    sucio = false;
    (enVuelo || Promise.resolve()).catch(function () { }).then(function () {
      return llamar('panel.descartar');
    }).then(function (r) {
      algunas = {};
      recibir(r, true);
      G.toast('Cambios descartados');
    }).catch(G.panel.manejar);
  }

  window.addEventListener('beforeunload', function (ev) {
    if (sucio || enVuelo) { ev.preventDefault(); ev.returnValue = ''; }
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden && sucio) guardar().catch(function () { }); });

  // ---------- estado, avisos ----------
  function hora(f) { return f ? String(f).slice(11, 16) : ''; }
  function fecha(f) { return f ? G.fechaLarga(String(f).slice(0, 10)) + ', ' + hora(f) : ''; }

  function pintarEstado(error) {
    if (!E) return;
    var t, x, s = E.estado;
    if (error) { t = 'No se pudo guardar'; x = error; }
    else if (sucio || enVuelo) { t = 'Guardando…'; x = 'Tus clientes todavía ven la versión publicada.'; }
    else if (s.cambios) { t = 'Borrador guardado' + (s.guardado ? ' · ' + hora(s.guardado) : ''); x = 'Tus clientes todavía no ven estos cambios: tócale «Publicar» cuando esté lista.'; }
    else if (s.publicada) { t = 'Publicada'; x = 'Tus clientes ven esta versión desde el ' + fecha(s.publicado) + '.'; }
    else { t = 'Tu página tal como la ven tus clientes'; x = 'Se arma sola con tus textos y tu catálogo. Cámbiala aquí y publícala cuando quieras.'; }
    $('ppEstadoTitulo').textContent = t;
    $('ppEstadoTexto').textContent = x;
    var hay = s.cambios || sucio || !!enVuelo;
    $('ppPublicar').disabled = !hay;
    G.mostrar('ppDescartar', hay);
    G.mostrar('puntoPagina', hay);
  }

  function pintarAvisos(mover) {
    var a = E.avisos || [], el = $('ppAvisos');
    el.innerHTML = a.length ? '<b>Antes de publicar, revisa:</b><ul>' + a.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '';
    G.mostrar(el, a.length > 0);
    if (mover && a.length) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  // ---------- vista previa ----------
  function enviarVista() {
    if (!vistaLista || !E) return;
    clearTimeout(cuadro);
    cuadro = setTimeout(function () {
      var w = $('ppMarco').contentWindow;
      if (w) w.postMessage({ tipo: 'gestia:pagina', pagina: doc(), imagenes: E.imagenes }, location.origin);
    }, 60);
  }
  function irEnVista() {
    var w = $('ppMarco').contentWindow;
    if (vistaLista && w && selP) w.postMessage({ tipo: 'gestia:ir', id: selP }, location.origin);
  }
  window.addEventListener('message', function (ev) {
    if (ev.origin !== location.origin || !ev.data || !E) return;
    if (ev.data.tipo === 'gestia:lista') { vistaLista = true; enviarVista(); setTimeout(irEnVista, 50); }
    else if (ev.data.tipo === 'gestia:viendo' && ev.data.id !== selP && paginaPorId(ev.data.id)) {
      selP = ev.data.id;
      abierto = '';
      if (sub === 'paginas') pintarEditor();
    }
  });

  // ---------- campos ----------
  function texto(ruta, etiqueta, max, extra) {
    return '<label class="campo"><span>' + etiqueta + '</span><input type="text" maxlength="' + max + '" data-campo="' + ruta + '" value="' + esc(leer(ruta) || '') + '"' + (extra || '') + '></label>';
  }
  function area(ruta, etiqueta, max, filas, ayuda) {
    return '<label class="campo"><span>' + etiqueta + '</span><textarea maxlength="' + max + '" rows="' + (filas || 4) + '" data-campo="' + ruta + '">' + esc(leer(ruta) || '') + '</textarea>' +
      (ayuda ? '<small>' + ayuda + '</small>' : '') + '</label>';
  }
  function interruptor(ruta, etiqueta, siNoHay) {
    var v = leer(ruta);
    if (v === undefined) v = siNoHay;
    return '<label class="interruptor pp-int"><input type="checkbox" data-campo="' + ruta + '"' + (v ? ' checked' : '') + '><span>' + etiqueta + '</span></label>';
  }
  function opciones(ruta, lista) {
    var v = leer(ruta);
    return '<div class="opciones-pills">' + lista.map(function (o) {
      return '<label class="pill"><input type="radio" name="' + ruta + '" value="' + o[0] + '" data-campo="' + ruta + '"' + (v === o[0] ? ' checked' : '') + '>' + o[1] + '</label>';
    }).join('') + '</div>';
  }
  function foto(ruta, etiqueta, max, ayuda) {
    var id = leer(ruta), url = id ? E.imagenes[id] : '';
    return '<div class="campo"><span>' + etiqueta + '</span><div class="pp-foto">' +
      (url ? '<img src="' + esc(url) + '" alt="">' : '<span class="pp-foto-vacia">Sin foto</span>') +
      '<div class="acciones"><label class="btn sec chico subir">' + (url ? 'Cambiar' : 'Subir foto') + '<input type="file" accept="image/*" data-pp-foto="' + ruta + '" data-max="' + max + '"></label>' +
      (url ? '<button type="button" class="btn peligro chico" data-pp="foto-quitar" data-ruta="' + ruta + '">Quitar</button>' : '') + '</div></div>' +
      (ayuda ? '<small>' + ayuda + '</small>' : '') + '</div>';
  }
  function flechas(accion, extra, i, n) {
    return '<span class="pp-flechas"><button type="button" data-pp="' + accion + '" data-dir="-1" ' + extra + (i === 0 ? ' disabled' : '') + ' aria-label="Subir">↑</button>' +
      '<button type="button" data-pp="' + accion + '" data-dir="1" ' + extra + (i === n - 1 ? ' disabled' : '') + ' aria-label="Bajar">↓</button></span>';
  }
  /** Lista de cosas iguales (preguntas, reseñas, botones): cada una con sus campos, flechas y Quitar. */
  function lista(ruta, max, nombre, campos) {
    var items = leer(ruta) || [];
    return '<div class="pp-lista">' + items.map(function (it, i) {
      return '<div class="pp-item"><div class="pp-item-cab"><b>' + nombre + ' ' + (i + 1) + '</b>' + flechas('item-mover', 'data-ruta="' + ruta + '" data-i="' + i + '"', i, items.length) +
        '<button type="button" class="boton-texto" data-pp="item-quitar" data-ruta="' + ruta + '" data-i="' + i + '">Quitar</button></div>' + campos(ruta + '.' + i) + '</div>';
    }).join('') + '</div>' +
      (items.length < max ? '<button type="button" class="btn sec chico" data-pp="item-agregar" data-ruta="' + ruta + '">+ ' + nombre + '</button>' : '<p class="muted chico">Llegaste al máximo (' + max + ').</p>');
  }
  function enlaces(ruta, max) {
    return lista(ruta, max, 'Botón', function (r) {
      return '<div class="dos">' + texto(r + '.texto', 'Texto del botón', 40, ' placeholder="Ej: Catálogo PDF"') +
        texto(r + '.url', 'Enlace', 300, ' inputmode="url" autocapitalize="none" spellcheck="false" placeholder="https://…"') + '</div>';
    });
  }

  // ---------- editores de cada bloque ----------
  var EDITOR = {
    texto: function (r) { return texto(r + '.titulo', 'Título <small>(opcional)</small>', 80) + area(r + '.texto', 'Texto', 3000, 7); },
    texto_foto: function (r) {
      return texto(r + '.titulo', 'Título <small>(opcional)</small>', 80) + area(r + '.texto', 'Texto', 3000, 6) +
        foto(r + '.foto', 'Foto', 1600) + '<div class="campo"><span>La foto va a la</span>' + opciones(r + '.lado', [['izquierda', 'Izquierda'], ['derecha', 'Derecha']]) +
        '<small>En el celular, la foto va arriba del texto.</small></div>';
    },
    galeria: function (r, b) {
      var fotos = b.fotos || [], max = E.limites.fotos;
      return texto(r + '.titulo', 'Título <small>(opcional)</small>', 80) +
        '<div class="campo"><span>Cómo se ven</span>' + opciones(r + '.forma', [['grilla', 'Grilla'], ['carrusel', 'Carrusel']]) + '</div>' +
        '<div class="campo"><span>Fotos <small>(' + fotos.length + ' de ' + max + ')</small></span><div class="pp-galeria">' + fotos.map(function (f, i) {
          var url = E.imagenes[f.id] || '';
          return '<div class="pp-gal-foto">' + (url ? '<img src="' + esc(url) + '" alt="">' : '<span class="pp-foto-vacia">…</span>') +
            '<input type="text" maxlength="120" placeholder="Pie de foto (opcional)" data-campo="' + r + '.fotos.' + i + '.pie" value="' + esc(f.pie || '') + '">' +
            '<div class="pp-gal-acciones">' + flechas('item-mover', 'data-ruta="' + r + '.fotos" data-i="' + i + '"', i, fotos.length) +
            '<button type="button" class="boton-texto" data-pp="item-quitar" data-ruta="' + r + '.fotos" data-i="' + i + '">Quitar</button></div></div>';
        }).join('') + '</div>' +
        (fotos.length < max ? '<label class="btn sec chico subir" style="align-self:flex-start">Subir fotos<input type="file" accept="image/*" multiple data-pp-foto="' + r + '.fotos" data-max="1600"></label>' : '') + '</div>';
    },
    botones: function (r) { return texto(r + '.titulo', 'Título <small>(opcional)</small>', 80) + enlaces(r + '.enlaces', E.limites.botones); },
    productos: function (r, b) {
      var cats = E.catalogo ? E.catalogo.categorias : [];
      var modo = (b.categorias || []).length || algunas[b.id] ? 'algunas' : 'todo';
      var h = texto(r + '.titulo', 'Título <small>(opcional)</small>', 80) +
        '<div class="campo"><span>Qué productos se ven</span><div class="opciones-pills">' +
        '<label class="pill"><input type="radio" name="modo-' + b.id + '" value="todo" data-pp-modo="' + b.id + '"' + (modo === 'todo' ? ' checked' : '') + '>Todo el catálogo</label>' +
        '<label class="pill"><input type="radio" name="modo-' + b.id + '" value="algunas" data-pp-modo="' + b.id + '"' + (modo === 'algunas' ? ' checked' : '') + '>Algunas categorías</label></div></div>';
      if (modo === 'algunas') {
        h += '<div class="pp-checks">' + (cats.length ? cats.map(function (c) {
          return '<label><input type="checkbox" data-pp-cat="' + b.id + '" value="' + esc(c.id) + '"' + ((b.categorias || []).indexOf(c.id) >= 0 ? ' checked' : '') + '> ' + esc(c.nombre) +
            (c.activa ? '' : ' <small class="muted">(oculta)</small>') + '</label>';
        }).join('') : '<p class="muted chico">Todavía no tienes categorías: créalas en Catálogo.</p>') + '</div>' +
          (!(b.categorias || []).length ? '<p class="muted chico">Marca al menos una: mientras no marques ninguna, se ve todo el catálogo.</p>' : '') +
          interruptor(r + '.resto', 'Y también las categorías que no elegiste en otra página (y los productos sin categoría)', false);
      }
      return h + '<p class="muted chico">Aquí tus clientes eligen y hacen su pedido. El carrito los acompaña por todas las páginas.</p>';
    },
    destacados: function (r, b) {
      var prods = E.catalogo ? E.catalogo.productos : [], sel = b.productos || [], max = E.limites.destacados;
      return texto(r + '.titulo', 'Título <small>(opcional)</small>', 80) +
        '<div class="campo"><span>Productos <small>(' + sel.length + ' de ' + max + ', en el orden en que los marcas)</small></span><div class="pp-checks pp-prods">' +
        (prods.length ? prods.map(function (p) {
          var i = sel.indexOf(p.id);
          return '<label' + (i < 0 && sel.length >= max ? ' class="apagado"' : '') + '><input type="checkbox" data-pp-prod="' + b.id + '" value="' + esc(p.id) + '"' + (i >= 0 ? ' checked' : '') +
            (i < 0 && sel.length >= max ? ' disabled' : '') + '>' + (p.foto ? '<img src="' + esc(p.foto) + '" alt="">' : '<span class="pp-sin-foto"></span>') +
            '<span>' + esc(p.nombre) + (p.activo ? '' : ' <small class="muted">(oculto)</small>') + '</span>' + (i >= 0 ? '<span class="chip marca">' + (i + 1) + '</span>' : '') + '</label>';
        }).join('') : '<p class="muted chico">Todavía no tienes productos.</p>') + '</div></div>';
    },
    preguntas: function (r) {
      return texto(r + '.titulo', 'Título <small>(opcional)</small>', 80) + lista(r + '.items', E.limites.preguntas, 'Pregunta', function (x) {
        return texto(x + '.pregunta', 'Pregunta', 200, ' placeholder="Ej: ¿Hacen despacho?"') + area(x + '.respuesta', 'Respuesta', 1500, 3);
      });
    },
    resenas: function (r) {
      return texto(r + '.titulo', 'Título <small>(opcional)</small>', 80) +
        '<p class="muted chico">Copia aquí lo que te han escrito tus clientes (con su permiso).</p>' + lista(r + '.items', E.limites.resenas, 'Reseña', function (x) {
          return area(x + '.texto', 'Lo que dijo', 600, 3) + '<div class="dos">' + texto(x + '.nombre', 'Nombre', 60, ' placeholder="Ej: Camila"') +
            texto(x + '.detalle', 'Detalle <small>(opcional)</small>', 60, ' placeholder="Ej: Pedido de cumpleaños"') + '</div>';
        });
    },
    contacto: function (r) {
      var c = E.contacto || {};
      return texto(r + '.titulo', 'Título <small>(opcional)</small>', 80) +
        interruptor(r + '.whatsapp', 'Botón de WhatsApp' + (c.whatsapp ? ' (+' + esc(c.whatsapp) + ')' : ' <small class="muted">(agrega tu número en Ajustes)</small>'), true) +
        interruptor(r + '.instagram', 'Botón de Instagram' + (c.instagram ? ' (@' + esc(c.instagram) + ')' : ' <small class="muted">(agrégalo en Ajustes)</small>'), true) +
        '<div class="dos">' + texto(r + '.telefono', 'Teléfono <small>(opcional)</small>', 30, ' inputmode="tel" placeholder="+56 2 2345 6789"') +
        texto(r + '.email', 'Correo <small>(opcional)</small>', 120, ' inputmode="email" autocapitalize="none" placeholder="hola@tunegocio.cl"') + '</div>' +
        texto(r + '.direccion', 'Dirección <small>(opcional)</small>', 200, ' placeholder="Calle, número, comuna"') +
        interruptor(r + '.como_llegar', 'Botón «Cómo llegar» (abre Google Maps)', true) +
        area(r + '.horario', 'Horario <small>(opcional)</small>', 400, 2);
    }
  };

  function resumen(b) {
    if (b.titulo) return b.titulo;
    if (b.texto) return b.texto.slice(0, 60);
    var n = { galeria: (b.fotos || []).length + ' fotos', preguntas: (b.items || []).length + ' preguntas', resenas: (b.items || []).length + ' reseñas',
      botones: (b.enlaces || []).length + ' botones', destacados: (b.productos || []).length + ' productos' }[b.tipo];
    if (b.tipo === 'productos') return (b.categorias || []).length ? b.categorias.length + ' categorías' : 'Todo el catálogo';
    return n || '';
  }

  // ---------- pintar ----------
  function pintarEditor() {
    if (!E) return;
    document.querySelectorAll('#ppSub [data-v]').forEach(function (b) { b.classList.toggle('activa', b.getAttribute('data-v') === sub); });
    var foco = document.activeElement && $('ppEditor').contains(document.activeElement) ? document.activeElement.getAttribute('data-campo') : '';
    $('ppEditor').innerHTML = sub === 'cabecera' ? htmlCabecera() : sub === 'aspecto' ? htmlAspecto() : htmlPaginas();
    if (foco) { var el = $('ppEditor').querySelector('[data-campo="' + foco + '"]'); if (el && el.type !== 'radio' && el.type !== 'checkbox') el.focus(); }
  }

  function htmlPaginas() {
    var d = doc(), L = E.limites, p = pagSel();
    var h = '<div class="card"><div class="fila-titulo"><h2>Páginas del menú</h2><span class="chip">' + d.paginas.length + ' de ' + L.paginas + '</span></div>' +
      '<p class="muted chico">Cada página es una opción del menú de arriba de tu página. La primera es la que se abre al entrar.</p><ol class="pp-paginas">' +
      d.paginas.map(function (x, i) {
        var tienda = x.bloques.some(function (b) { return b.tipo === 'productos'; });
        return '<li class="pp-pag' + (p && x.id === p.id ? ' sel' : '') + '"><button type="button" class="pp-pag-nombre" data-pp="pag-elegir" data-p="' + x.id + '">' +
          '<span data-eco="p:' + x.id + '.titulo">' + esc(x.titulo || 'Sin nombre') + '</span>' + (tienda ? '<span class="chip marca">Tienda</span>' : '') + (x.oculta ? '<span class="chip">Oculta</span>' : '') + '</button>' +
          flechas('pag-mover', 'data-p="' + x.id + '"', i, d.paginas.length) + '</li>';
      }).join('') + '</ol>' +
      (d.paginas.length < L.paginas ? '<button type="button" class="btn sec chico" data-pp="pag-agregar">+ Agregar página</button>' : '') + '</div>';
    return h + (p ? htmlPagina(p) : '');
  }

  function htmlPagina(p) {
    var L = E.limites, r = 'p:' + p.id;
    return '<div class="card"><div class="fila-titulo"><h2 data-eco="' + r + '.titulo">' + esc(p.titulo || 'Página') + '</h2>' +
      (doc().paginas.indexOf(p) === 0 ? '<span class="chip">La primera</span>' : '') + '</div>' +
      texto(r + '.titulo', 'Nombre en el menú', 60, ' placeholder="Ej: Nosotros"') +
      interruptor(r + '.oculta', 'Ocultarla del menú <small class="muted">(queda guardada, pero tus clientes no la ven)</small>', false) +
      '<h3 class="pp-sub">Bloques <small class="muted">(' + p.bloques.length + ' de ' + L.bloques + ')</small></h3>' +
      (p.bloques.length ? '' : '<p class="muted chico">Esta página todavía no tiene bloques.</p>') +
      '<div class="pp-bloques">' + p.bloques.map(function (b, i) { return htmlBloque(b, i, p.bloques.length); }).join('') + '</div>' +
      (p.bloques.length < L.bloques ? '<button type="button" class="btn chico" data-pp="bloque-agregar">+ Agregar bloque</button>' : '<p class="muted chico">Llegaste al máximo de bloques de una página.</p>') +
      (doc().paginas.length > 1 ? '<hr class="separador"><button type="button" class="btn peligro chico" data-pp="pag-quitar" data-p="' + p.id + '">Quitar esta página</button>' : '') + '</div>';
  }

  function htmlBloque(b, i, n) {
    var t = E.tipos[b.tipo] || { nombre: b.tipo }, ab = b.id === abierto, r = 'b:' + b.id;
    return '<div class="pp-bloque' + (ab ? ' abierto' : '') + '"><div class="pp-bloque-cab">' +
      '<button type="button" class="pp-bloque-nombre" data-pp="bloque-abrir" data-b="' + b.id + '" aria-expanded="' + ab + '"><span class="pp-icono">' + (ICONOS[b.tipo] || '•') + '</span>' +
      '<span><b>' + esc(t.nombre) + '</b><small data-eco="' + r + '.titulo">' + esc(resumen(b)) + '</small></span></button>' +
      flechas('bloque-mover', 'data-b="' + b.id + '"', i, n) + '</div>' +
      (ab ? '<div class="pp-bloque-cuerpo">' + (EDITOR[b.tipo] ? EDITOR[b.tipo](r, b) : '') +
        '<div class="pp-bloque-pie"><button type="button" class="boton-texto pp-peligro" data-pp="bloque-quitar" data-b="' + b.id + '">Quitar este bloque</button></div></div>' : '') + '</div>';
  }

  function htmlCabecera() {
    return '<div class="card"><h2>Cabecera</h2><p class="muted chico">Lo que se ve arriba de todas las páginas.</p>' +
      foto('cabecera.logo_id', 'Logo', 600, 'Cuadrado o redondo se ve mejor.') +
      texto('cabecera.nombre', 'Nombre del negocio', 80) +
      area('cabecera.bienvenida', 'Bienvenida', 600, 3, 'Se ve en la primera página y en las de productos.') +
      foto('cabecera.portada_id', 'Foto de portada <small>(opcional, va arriba de todo)</small>', 1800, 'Una foto horizontal. En las demás páginas no se muestra.') +
      '</div><div class="card"><h2>Botones con enlaces</h2><p class="muted chico">Van bajo la bienvenida, junto a WhatsApp e Instagram (ej: tu catálogo en PDF).</p>' +
      enlaces('cabecera.enlaces', E.limites.enlaces) + '</div>';
  }

  function nombreLetra(ruta) {
    var v = leer(ruta);
    if (v) return '<span style="font-family:' + esc(G.cargarFuente(v, v)) + '">' + esc(v) + '</span>';
    var base = LETRAS.filter(function (l) { return l[0] === doc().aspecto.letra; })[0];
    return '<span class="muted">La del estilo' + (base ? ' (' + base[1] + ')' : '') + '</span>';
  }

  function htmlAspecto() {
    var a = doc().aspecto;
    function colores(ruta, lista) {
      var v = leer(ruta);
      return '<div class="colores">' + lista.map(function (c) {
        return '<button type="button" class="muestra' + (c === v ? ' sel' : '') + '" data-pp="color" data-ruta="' + ruta + '" data-c="' + c + '" style="background:' + c + '" title="' + c + '"></button>';
      }).join('') + '<input type="color" value="' + esc(v) + '" data-campo="' + ruta + '" title="Otro color"></div>';
    }
    function letraLibre(ruta, etiqueta) {
      return '<div class="campo"><span>' + etiqueta + '</span><div class="pp-letra"><span class="pp-letra-nombre">' + nombreLetra(ruta) + '</span>' +
        '<button type="button" class="btn sec chico" data-pp="fuente" data-ruta="' + ruta + '">Elegir</button>' +
        (leer(ruta) ? '<button type="button" class="boton-texto" data-pp="fuente-usar" data-ruta="' + ruta + '" data-f="">Volver a la del estilo</button>' : '') + '</div></div>';
    }
    return '<div class="card"><h2>Estilo</h2><div class="estilos">' +
      [['clasico', 'Clásico', 'Tarjetas redondeadas y botones grandes. Para pedir rápido.'], ['editorial', 'Editorial', 'Fotos grandes y líneas finas, como un catálogo impreso.']].map(function (e) {
        return '<label class="estilo-op"><input type="radio" name="ppEstilo" value="' + e[0] + '" data-campo="aspecto.estilo"' + (a.estilo === e[0] ? ' checked' : '') + '>' +
          '<span class="eo-dibujo eo-' + e[0] + '"><i></i><b></b><b></b></span><b>' + e[1] + '</b><small>' + e[2] + '</small></label>';
      }).join('') + '</div></div>' +
      '<div class="card"><h2>Letras</h2><span class="etiqueta">Letra del estilo</span><div class="letras">' + LETRAS.map(function (l) {
        var fam = G.cargarLetra(l[0]);
        return '<label class="pill letra-op"><input type="radio" name="ppLetra" value="' + l[0] + '" data-campo="aspecto.letra"' + (a.letra === l[0] ? ' checked' : '') + '>' +
          '<span style="font-family:' + esc(fam ? (G.LETRAS[l[0]].titulos || fam) : 'inherit') + '">' + l[1] + '</span></label>';
      }).join('') + '</div>' +
      '<p class="muted chico" style="margin-top:.8em">Si quieres otra, elige cualquier letra gratuita de Google Fonts para los títulos o para los textos:</p>' +
      letraLibre('aspecto.letra_titulos', 'Letra de los títulos') + letraLibre('aspecto.letra_texto', 'Letra de los textos') +
      '<div class="campo"><span>Tamaño del texto</span>' + opciones('aspecto.tamano', [['normal', 'Normal'], ['grande', 'Grande']]) + '</div></div>' +
      '<div class="card"><h2>Colores</h2><div class="campo"><span>Color principal <small>(botones y títulos)</small></span>' + colores('aspecto.color_principal', COLORES) + '</div>' +
      '<div class="campo"><span>Fondo</span>' + colores('aspecto.color_fondo', FONDOS) + '</div></div>';
  }

  /** Cambia el texto de lo que repite un campo (el nombre de una página en la lista) sin repintar mientras se escribe. */
  function eco(ruta, valor) {
    document.querySelectorAll('[data-eco="' + ruta + '"]').forEach(function (el) { el.textContent = valor || (ruta.indexOf('p:') === 0 ? 'Sin nombre' : ''); });
  }

  // ---------- letras de Google Fonts ----------
  function elegirFuente(ruta) {
    var v = leer(ruta);
    var h = '<h2>' + (/titulos/.test(ruta) ? 'Letra de los títulos' : 'Letra de los textos') + '</h2>' +
      '<p class="muted chico">Todas son gratuitas, de Google Fonts. Cada nombre se ve en su letra.</p>' +
      '<button type="button" class="pp-fuente ancha' + (!v ? ' sel' : '') + '" data-pp="fuente-usar" data-ruta="' + ruta + '" data-f="">La del estilo</button>';
    Object.keys(G.FUENTES).forEach(function (g) {
      h += '<h3 class="pp-sub">' + G.GRUPOS_FUENTES[g] + '</h3><div class="pp-fuentes">' + G.FUENTES[g].map(function (n) {
        return '<button type="button" class="pp-fuente' + (n === v ? ' sel' : '') + '" data-pp="fuente-usar" data-ruta="' + ruta + '" data-f="' + esc(n) + '" style="font-family:' + esc(G.cargarFuente(n, n)) + '">' + esc(n) + '</button>';
      }).join('') + '</div>';
    });
    h += '<div class="campo" style="margin-top:1.2em"><span>Otra letra de Google Fonts</span><div class="enlace-caja"><input type="text" id="ppFuenteOtra" maxlength="50" placeholder="Ej: Libre Caslon Text" value="' +
      esc(v && !G.grupoFuente(v) ? v : '') + '"><button type="button" class="btn chico" data-pp="fuente-otra" data-ruta="' + ruta + '">Usar</button></div>' +
      '<small>Escribe el nombre tal como aparece en fonts.google.com.</small></div>';
    G.modal.abrir(h, true);
  }

  function usarFuente(ruta, nombre) {
    poner(ruta, nombre);
    G.modal.cerrar();
    cambio(true);
  }

  function fuenteOtra(ruta) {
    var n = G.limpiarFuente($('ppFuenteOtra').value);
    if (!n) return G.toast('Escribe el nombre de la letra, solo con letras, números y espacios.', 'error');
    // Se revisa que exista en Google Fonts; si no se puede revisar (sin conexión), se usa igual.
    fetch('https://fonts.googleapis.com/css2?family=' + n.replace(/ /g, '+')).then(function (r) {
      if (!r.ok) throw new Error('no');
      usarFuente(ruta, n);
    }).catch(function (e) {
      if (e.message === 'no') G.toast('No encontramos «' + n + '» en Google Fonts. Revisa cómo se escribe.', 'error');
      else usarFuente(ruta, n);
    });
  }

  // ---------- agregar ----------
  function elegirTipo() {
    var p = pagSel(), conTienda = !!E.catalogo;
    var tiene = p.bloques.some(function (b) { return b.tipo === 'productos'; });
    var h = '<h2>Agregar un bloque</h2><p class="muted chico">Se agrega al final de «' + esc(p.titulo || 'esta página') + '». Después lo puedes mover.</p><div class="pp-tipos">' +
      Object.keys(E.tipos).filter(function (t) { return conTienda || !E.tipos[t].catalogo; }).map(function (t) {
        var no = t === 'productos' && tiene;
        return '<button type="button" class="pp-tipo" data-pp="tipo-elegir" data-tipo="' + t + '"' + (no ? ' disabled' : '') + '><span class="pp-icono">' + (ICONOS[t] || '•') + '</span>' +
          '<span><b>' + esc(E.tipos[t].nombre) + '</b><small>' + (no ? 'Esta página ya tiene uno.' : AYUDA[t] || '') + '</small></span></button>';
      }).join('') + '</div>';
    G.modal.abrir(h, true);
  }

  function nuevoBloque(tipo) {
    var b = { id: nuevoId('b'), tipo: tipo, titulo: TITULOS[tipo] || '' };
    if (tipo === 'texto' || tipo === 'texto_foto') b.texto = '';
    if (tipo === 'texto_foto') { b.foto = ''; b.lado = 'izquierda'; }
    if (tipo === 'galeria') { b.fotos = []; b.forma = 'grilla'; }
    if (tipo === 'botones') b.enlaces = [{ texto: '', url: '' }];
    if (tipo === 'productos') { b.categorias = []; b.resto = false; }
    if (tipo === 'destacados') b.productos = [];
    if (tipo === 'preguntas') b.items = [{ pregunta: '', respuesta: '' }];
    if (tipo === 'resenas') b.items = [{ nombre: '', texto: '', detalle: '' }];
    if (tipo === 'contacto') { b.whatsapp = true; b.instagram = true; b.email = ''; b.telefono = ''; b.direccion = ''; b.horario = ''; b.como_llegar = true; }
    return b;
  }

  function itemNuevo(ruta) {
    if (/\.enlaces$/.test(ruta)) return { texto: '', url: '' };
    var b = bloquePorId(ruta.split('.')[0].slice(2));
    return b && b.tipo === 'resenas' ? { nombre: '', texto: '', detalle: '' } : { pregunta: '', respuesta: '' };
  }

  function mover(arr, i, dir) {
    var j = i + dir;
    if (j < 0 || j >= arr.length) return;
    var x = arr[i]; arr[i] = arr[j]; arr[j] = x;
  }

  // ---------- fotos ----------
  function subirFotos(ruta, archivos, max) {
    var esLista = /\.fotos$/.test(ruta);
    if (esLista) archivos = archivos.slice(0, Math.max(0, E.limites.fotos - (leer(ruta) || []).length));
    else archivos = archivos.slice(0, 1);
    if (!archivos.length) return;
    G.toast(archivos.length > 1 ? 'Subiendo ' + archivos.length + ' fotos…' : 'Subiendo foto…');
    var cadena = Promise.resolve();
    archivos.forEach(function (f) {
      cadena = cadena.then(function () {
        return G.leerImagen(f, max).then(function (img) {
          return llamar('panel.subirImagenPagina', { archivo: { nombre: img.nombre, tipo: img.tipo, base64: img.base64 } });
        }).then(function (r) {
          E.imagenes[r.id] = r.url;
          if (esLista) { var l = leer(ruta); if (l.length < E.limites.fotos) l.push({ id: r.id, pie: '' }); }
          else poner(ruta, r.id);
          cambio(true);
        });
      });
    });
    cadena.then(function () { G.toast('Listo ✓'); }).catch(function (e) { G.toast(e.message, 'error'); });
  }

  // ---------- eventos ----------
  function valorDe(el) { return el.type === 'checkbox' ? el.checked : el.value; }

  document.addEventListener('input', function (ev) {
    var el = ev.target;
    if (!E || !el.matches || !el.matches('#ppEditor [data-campo]') || el.type === 'checkbox' || el.type === 'radio') return;
    var ruta = el.getAttribute('data-campo');
    poner(ruta, valorDe(el));
    if (/\.titulo$/.test(ruta)) eco(ruta, el.value);
    if (el.type === 'color') el.parentNode.querySelectorAll('.muestra').forEach(function (m) { m.classList.toggle('sel', m.getAttribute('data-c') === el.value); });
    cambio(false);
  });

  document.addEventListener('change', function (ev) {
    var el = ev.target;
    if (!E || !el.matches) return;
    if (el.matches('#ppEditor [data-campo]') && (el.type === 'checkbox' || el.type === 'radio')) {
      var ruta = el.getAttribute('data-campo');
      if (/\.resto$/.test(ruta) && el.checked) {
        // Solo un bloque puede mostrar «las demás categorías»: se le quita a los otros.
        doc().paginas.forEach(function (p) { p.bloques.forEach(function (b) { if (b.tipo === 'productos') b.resto = false; }); });
      }
      poner(ruta, valorDe(el));
      cambio(/\.(oculta|lado|forma|estilo|letra|resto)$/.test(ruta));
    } else if (el.matches('[data-pp-modo]')) {
      var b = bloquePorId(el.getAttribute('data-pp-modo'));
      algunas[b.id] = el.value === 'algunas';
      if (el.value === 'todo') { b.categorias = []; b.resto = false; }
      cambio(true);
    } else if (el.matches('[data-pp-cat]')) {
      var bc = bloquePorId(el.getAttribute('data-pp-cat')), ids = E.catalogo.categorias.map(function (c) { return c.id; });
      var marcadas = (bc.categorias || []).filter(function (id) { return id !== el.value; });
      if (el.checked) marcadas.push(el.value);
      bc.categorias = ids.filter(function (id) { return marcadas.indexOf(id) >= 0; }); // en el orden del catálogo
      algunas[bc.id] = true;
      cambio(true);
    } else if (el.matches('[data-pp-prod]')) {
      var bp = bloquePorId(el.getAttribute('data-pp-prod'));
      bp.productos = (bp.productos || []).filter(function (id) { return id !== el.value; });
      if (el.checked && bp.productos.length < E.limites.destacados) bp.productos.push(el.value);
      cambio(true);
    } else if (el.matches('[data-pp-foto]')) {
      var archivos = Array.prototype.slice.call(el.files);
      el.value = '';
      subirFotos(el.getAttribute('data-pp-foto'), archivos, Number(el.getAttribute('data-max')) || 1600);
    }
  });

  document.addEventListener('click', function (ev) {
    var t = ev.target.closest('[data-pp]');
    if (!t || !E) return;
    var a = t.getAttribute('data-pp'), ruta = t.getAttribute('data-ruta'), dir = Number(t.getAttribute('data-dir'));
    var p = pagSel();
    if (a === 'sub') { sub = t.getAttribute('data-v'); pintarEditor(); }
    else if (a === 'publicar') publicar();
    else if (a === 'descartar') descartar();
    else if (a === 'ver') {
      var abiertaV = $('ppVista').classList.toggle('abierta');
      document.body.classList.toggle('pp-viendo', abiertaV);
    } else if (a === 'dispositivo') {
      $('ppVista').classList.toggle('celular', t.getAttribute('data-v') === 'celular');
      document.querySelectorAll('[data-pp=dispositivo]').forEach(function (b) { b.classList.toggle('activa', b === t); });
    } else if (a === 'pag-elegir') {
      selP = t.getAttribute('data-p'); abierto = '';
      pintarEditor(); irEnVista();
    } else if (a === 'pag-mover') {
      var i = doc().paginas.indexOf(paginaPorId(t.getAttribute('data-p')));
      mover(doc().paginas, i, dir); cambio(true);
    } else if (a === 'pag-agregar') {
      var nombre = 'Nueva página', k = 2;
      var usados = doc().paginas.map(function (x) { return String(x.titulo || '').toLowerCase(); });
      while (usados.indexOf(nombre.toLowerCase()) >= 0) nombre = 'Nueva página ' + (k++);
      var np = { id: nuevoId('p'), titulo: nombre, oculta: false, bloques: [nuevoBloque('texto')] };
      doc().paginas.push(np);
      selP = np.id; abierto = np.bloques[0].id;
      cambio(true);
      setTimeout(function () { var el = $('ppEditor').querySelector('[data-campo="p:' + np.id + '.titulo"]'); if (el) { el.focus(); el.select(); } irEnVista(); }, 200);
    } else if (a === 'pag-quitar') {
      var pq = paginaPorId(t.getAttribute('data-p'));
      if (!confirm('¿Quitar la página «' + (pq.titulo || 'sin nombre') + '» con todos sus bloques?')) return;
      doc().paginas.splice(doc().paginas.indexOf(pq), 1);
      selP = doc().paginas[0].id; abierto = '';
      cambio(true); irEnVista();
    } else if (a === 'bloque-abrir') {
      var id = t.getAttribute('data-b');
      abierto = abierto === id ? '' : id;
      pintarEditor();
    } else if (a === 'bloque-mover') {
      var bm = bloquePorId(t.getAttribute('data-b'));
      mover(p.bloques, p.bloques.indexOf(bm), dir); cambio(true);
    } else if (a === 'bloque-quitar') {
      var bq = bloquePorId(t.getAttribute('data-b'));
      if (!confirm('¿Quitar este bloque (' + (E.tipos[bq.tipo] || {}).nombre + ')?')) return;
      p.bloques.splice(p.bloques.indexOf(bq), 1);
      abierto = '';
      cambio(true);
    } else if (a === 'bloque-agregar') elegirTipo();
    else if (a === 'tipo-elegir') {
      var nb = nuevoBloque(t.getAttribute('data-tipo'));
      p.bloques.push(nb);
      abierto = nb.id;
      G.modal.cerrar();
      cambio(true);
      setTimeout(function () { var el = $('ppEditor').querySelector('.pp-bloque.abierto'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 50);
    } else if (a === 'item-agregar') {
      leer(ruta).push(itemNuevo(ruta)); cambio(true);
    } else if (a === 'item-mover') {
      mover(leer(ruta), Number(t.getAttribute('data-i')), dir); cambio(true);
    } else if (a === 'item-quitar') {
      leer(ruta).splice(Number(t.getAttribute('data-i')), 1); cambio(true);
    } else if (a === 'foto-quitar') {
      poner(ruta, ''); cambio(true);
    } else if (a === 'color') {
      poner(ruta, t.getAttribute('data-c')); cambio(true);
    } else if (a === 'fuente') elegirFuente(ruta);
    else if (a === 'fuente-usar') usarFuente(ruta, t.getAttribute('data-f'));
    else if (a === 'fuente-otra') fuenteOtra(ruta);
  });

  // Primeros pasos: «Tu marca» abre la cabecera.
  document.addEventListener('click', function (ev) {
    var t = ev.target.closest('[data-ir="pagina"][data-sub]');
    if (t) { sub = t.getAttribute('data-sub'); if (E) pintarEditor(); }
  }, true);

  G.panelPagina = { abrir: abrir };
})();
