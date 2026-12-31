/* Página pública de un negocio: index.html?n=direccion  ·  vista previa del dueño: index.html?n=direccion&vista=previa
   La página se arma con «Tu página»: páginas con bloques (textos, fotos, galería, productos…). Con más de una página,
   la cabecera lleva un menú (#nosotros). La tienda (tienda.js) se pone en el bloque de Productos de la página que se ve,
   y el carrito sigue al cambiar de página. Sin tienda (cerrada o sin catálogo), los bloques de todas las páginas van al
   final, con accesos en la cabecera.
   Vista previa: muestra el borrador del dueño (sus pedidos no se envían) y, dentro del editor del panel, se vuelve a
   pintar con lo que el dueño va cambiando (mensajes desde el panel, del mismo sitio). */
(function () {
  var G = window.Gestia, $ = G.$, esc = G.esc;
  var slug = G.param('n').toLowerCase();
  var previa = G.param('vista') === 'previa';
  var R = null;      // respuesta del motor
  var D = null;      // documento: {aspecto, cabecera, paginas, imagenes}
  // lista = páginas visibles [{id, titulo, clave, bloques, productos}]; vista = clave de la que se ve; ultima = la última con tienda.
  var P = { lista: [], vista: '', vistaId: '', ultima: '', conTienda: false, asignadas: {}, resto: '' };

  function claveDe(t) {
    return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'pagina';
  }

  // ---------- motor anterior (sin «Tu página»): las mismas páginas que arma el motor (L_paginasAutomaticas) ----------
  function docDeAntes(r) {
    var m = r.negocio || {}, paginas = [], np = 0, nb = 0;
    function pagina(titulo, bloques) {
      bloques.forEach(function (b) { b.id = 'b' + (++nb); });
      paginas.push({ id: 'p' + (++np), titulo: titulo, bloques: bloques });
    }
    var cat = r.catalogo;
    if (cat) {
      var nombres = [];
      cat.categorias.forEach(function (c) {
        var con = cat.productos.some(function (p) { return p.categoria_id === c.id; });
        if (c.pestana && con && nombres.indexOf(c.pestana) < 0) nombres.push(c.pestana);
      });
      if (nombres.length < 2) pagina('Productos', [{ tipo: 'productos', titulo: '', categorias: [], resto: true }]);
      else nombres.forEach(function (n, i) {
        var ids = cat.categorias.filter(function (c) { return c.pestana === n; }).map(function (c) { return String(c.id); });
        pagina(n, [{ tipo: 'productos', titulo: '', categorias: ids, resto: i === 0 }]);
      });
    }
    (m.secciones || []).forEach(function (s) { pagina(s.titulo, [{ tipo: 'texto', titulo: s.titulo, texto: s.texto }]); });
    return {
      aspecto: { estilo: m.estilo, letra: m.letra, letra_titulos: m.letra_titulos || '', letra_texto: m.letra_texto || '', tamano: m.tamano_texto || 'normal', color_principal: m.color_principal, color_fondo: m.color_fondo },
      cabecera: { nombre: m.nombre || '', bienvenida: m.bienvenida || '', logo_id: m.logo ? 'logo' : '', portada_id: m.portada ? 'portada' : '', enlaces: m.enlaces || [] },
      paginas: paginas,
      imagenes: { logo: m.logo || '', portada: m.portada || '' }
    };
  }

  // ---------- aspecto y cabecera ----------
  function visible() { return R.estado !== 'no_disponible' && R.estado !== 'no_existe'; }

  function pintarCabecera() {
    var m = R.negocio || {}, c = D.cabecera || {}, a = D.aspecto || {}, img = D.imagenes || {};
    G.aplicarColores(a.color_principal, a.color_fondo);
    G.aplicarEstilo({ estilo: a.estilo, letra: a.letra, letra_titulos: a.letra_titulos, letra_texto: a.letra_texto, tamano_texto: a.tamano });

    var portada = c.portada_id ? img[c.portada_id] || '' : '';
    var logo = c.logo_id ? img[c.logo_id] || '' : '';
    if (logo && !previa && m.logo) logo = m.logo; // la publicada viene en un tamaño más liviano
    if (portada) $('portada').src = portada;
    G.mostrar('portada', !!portada);
    document.body.classList.toggle('con-portada', !!portada);
    if (logo) { $('logo').src = logo; $('logo').alt = c.nombre || ''; }
    G.mostrar('logo', !!logo);
    $('inicial').textContent = G.inicial(c.nombre);
    G.mostrar('inicial', !logo && !!c.nombre && !portada);
    $('nombre').textContent = c.nombre || '';
    $('bienvenida').textContent = c.bienvenida || '';

    var contacto = '';
    if (visible()) {
      if (m.whatsapp) {
        contacto += '<a class="btn wa chico" target="_blank" rel="noopener" href="' +
          esc(G.waLink(m.whatsapp, '¡Hola ' + (c.nombre || '') + '! Quiero hacer un pedido 😊')) + '">WhatsApp</a>';
      }
      if (m.instagram) {
        contacto += '<a class="btn sec chico" target="_blank" rel="noopener" href="' + esc(G.igLink(m.instagram)) + '">@' + esc(m.instagram) + '</a>';
      }
      (c.enlaces || []).forEach(function (e) {
        if (!e.texto || !/^https?:\/\/\S+$/i.test(e.url || '')) return;
        contacto += '<a class="btn sec chico" target="_blank" rel="noopener" href="' + esc(e.url) + '">' + esc(e.texto) + ' ↗</a>';
      });
    }
    $('contacto').innerHTML = contacto;
  }

  function contexto() {
    var m = R.negocio || {};
    return { imagenes: D.imagenes || {}, negocio: { nombre: nombre(), whatsapp: m.whatsapp, instagram: m.instagram }, conTienda: P.conTienda };
  }
  function nombre() { return (D.cabecera || {}).nombre || (R.negocio || {}).nombre || 'Gestia Studio'; }

  // ---------- páginas ----------
  function armarPaginas() {
    var usadas = {};
    P.lista = (visible() ? D.paginas || [] : []).filter(function (p) { return !p.oculta; }).map(function (p) {
      var base = claveDe(p.titulo), clave = base, k = 2;
      while (usadas[clave] || /^texto-\d+$/.test(clave)) clave = base + '-' + (k++);
      usadas[clave] = true;
      var bloques = p.bloques || [];
      var prod = P.conTienda ? bloques.filter(function (b) { return b.tipo === 'productos'; })[0] || null : null;
      return { id: p.id, titulo: p.titulo, clave: clave, bloques: bloques, productos: prod };
    });
    // Las categorías que eligió algún bloque, y el que muestra «las demás». Si ninguno lo dice y ninguno muestra el
    // catálogo entero, las muestra el primero (así ningún producto queda fuera de la página).
    P.asignadas = {};
    var deProductos = P.lista.filter(function (x) { return x.productos; }).map(function (x) { return x.productos; });
    deProductos.forEach(function (b) { (b.categorias || []).forEach(function (id) { P.asignadas[String(id)] = true; }); });
    var todo = deProductos.some(function (b) { return !(b.categorias || []).length; });
    var resto = deProductos.filter(function (b) { return b.resto && (b.categorias || []).length; })[0] || (todo ? null : deProductos[0]) || null;
    P.resto = resto ? resto.id : '';
  }

  function filtroDe(b) {
    var cats = (b.categorias || []).map(String);
    return { todas: !cats.length, categorias: cats, resto: b.id === P.resto, asignadas: P.asignadas };
  }
  function primeraTienda() { return P.lista.filter(function (x) { return x.productos; })[0] || null; }
  /** Una página «corta»: sin productos y no es la primera. Lleva la cabecera sin portada ni bienvenida. */
  function corta(x) { return !!x && P.lista.indexOf(x) > 0 && !x.productos; }

  function pintarMenu() {
    var nav = $('pubNav');
    if (P.lista.length < 2) { nav.innerHTML = ''; G.mostrar(nav, false); return; }
    nav.innerHTML = P.lista.map(function (x) {
      return '<a href="#' + esc(x.clave) + '" data-ruta="' + esc(x.clave) + '">' + esc(x.titulo) + '</a>';
    }).join('');
    G.mostrar(nav, true);
  }

  /** Muestra lo que pide la dirección (#clave de una página). desplazar: llevar la vista a su comienzo. */
  function ir(desplazar) {
    if (!P.lista.length) return;
    var h = decodeURIComponent(location.hash.slice(1));
    var pag = P.lista.filter(function (x) { return x.clave === h; })[0];
    if (!pag && h === 'tienda') pag = primeraTienda();
    var viejo = h.match(/^texto-(\d+)$/); // enlaces de antes: #texto-0
    if (!pag && viejo) pag = P.lista.filter(function (x) { return !x.productos; })[Number(viejo[1])];
    if (!pag) pag = P.lista.filter(function (x) { return x.clave === P.ultima; })[0] || P.lista[0];
    verPagina(pag, desplazar);
  }

  /** quieto: repintar sin mover la vista (la vista previa en vivo, mientras el dueño escribe). */
  function verPagina(pag, desplazar, quieto) {
    var venia = P.lista.filter(function (x) { return x.clave === P.vista; })[0];
    P.vista = pag.clave;
    P.vistaId = pag.id;
    if (pag.productos) P.ultima = pag.clave;
    // La portada y la bienvenida se ven en la primera página y en las de productos; las demás llevan la cabecera corta.
    document.body.classList.toggle('cab-corta', corta(pag));
    document.body.classList.toggle('en-pagina', P.conTienda && !pag.productos);
    document.title = (corta(pag) ? pag.titulo + ' · ' : '') + nombre();
    pintarPagina(pag);
    marcarMenu();
    if (!quieto) {
      if (corta(pag)) window.scrollTo(0, 0);
      else if (desplazar || corta(venia)) {
        var nav = $('pubNav');
        var y = (nav.classList.contains('oculto') ? $('paginaActual') : nav).getBoundingClientRect().top + window.scrollY - 8;
        if (Math.abs(window.scrollY - y) > 40) window.scrollTo({ top: y, behavior: corta(venia) ? 'auto' : 'smooth' });
      }
    }
    // El editor sigue a la vista previa cuando el dueño navega en ella (no cuando se repinta con lo que escribe).
    if (previa && !quieto && window.parent !== window) window.parent.postMessage({ tipo: 'gestia:viendo', id: pag.id }, location.origin);
  }

  function pintarPagina(pag) {
    var cont = $('paginaActual'), tienda = $('tienda');
    $('guardaTienda').appendChild(tienda); // la tienda se mueve, no se vuelve a armar: su estado (el carrito) sigue
    var ctx = contexto(), html = '';
    pag.bloques.forEach(function (b) {
      if (b.tipo === 'productos' && b !== pag.productos) return; // uno por página
      html += G.bloques.html(b, ctx);
    });
    var tiendaDe = primeraTienda();
    if (P.conTienda && !pag.productos && tiendaDe) {
      // «Volver» solo si ya pasó por la tienda; si entró por esta página (ej: Inicio), la invita a verla.
      html += '<p class="pub-volver"><a class="btn sec" href="#' + esc(P.ultima || tiendaDe.clave) + '">' + (P.ultima ? '← Volver a la tienda' : 'Ver la tienda →') + '</a></p>';
    }
    cont.innerHTML = html;
    cont.classList.toggle('pub-pagina', !pag.productos);
    G.mostrar(cont, true);
    if (!P.conTienda) return;
    // Sin bloque de productos, la tienda queda al final y escondida: solo se usa su carrito (el botón de la bolsa).
    (cont.querySelector('[data-lugar-tienda]') || cont).appendChild(tienda);
    if (pag.productos) {
      G.tienda.enPagina(false);
      G.tienda.verPagina(pag.clave, filtroDe(pag.productos));
    } else {
      G.tienda.enPagina(true, P.ultima || (tiendaDe ? tiendaDe.clave : ''));
      G.tienda.pintarDestacados();
    }
  }

  function marcarMenu() {
    document.querySelectorAll('#pubNav [data-ruta]').forEach(function (a) {
      var si = a.getAttribute('data-ruta') === P.vista;
      a.classList.toggle('actual', si);
      if (si) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }

  // ---------- sin tienda: todo al final, con accesos en la cabecera ----------
  function pintarAlFinal() {
    var ctx = contexto(), accesos = [], html = '';
    P.lista.forEach(function (p) {
      var h = p.bloques.map(function (b) { return G.bloques.html(b, ctx); }).join('');
      if (!h) return;
      var i = accesos.length;
      accesos.push('<a href="#texto-' + i + '">' + esc(p.titulo) + '</a>');
      html += '<div class="pub-pagina-final" id="texto-' + i + '">' + h + '</div>';
    });
    $('pubNav').innerHTML = accesos.join('');
    G.mostrar('pubNav', accesos.length > 0);
    $('secciones').innerHTML = html;
    G.mostrar('secciones', !!html);
  }

  function pintarEstado() {
    var m = R.negocio || {}, caja;
    if (R.estado === 'abierto') {
      caja = '<div class="icono">🛍️</div><h2>Muy pronto podrás pedir aquí</h2>' +
        '<p class="muted">Estamos preparando el catálogo.' + (m.whatsapp ? ' Mientras tanto, escríbenos por WhatsApp.' : '') + '</p>';
    } else if (R.estado === 'cerrado') {
      caja = '<div class="icono">🌙</div><h2>Por ahora estamos cerrados</h2><p class="muted">' + esc(R.mensaje) + '</p>';
    } else {
      caja = '<div class="icono">🔒</div><h2>Página no disponible</h2><p class="muted">' + esc(R.mensaje) + '</p>';
    }
    $('estadoCaja').innerHTML = caja;
    G.mostrar('estadoCaja', true);
  }

  // ---------- arranque y repintado ----------
  function pintarTodo(desplazar) {
    pintarCabecera();
    armarPaginas();
    if (!P.conTienda) {
      document.title = nombre();
      pintarAlFinal();
      return;
    }
    pintarMenu();
    if (!P.lista.length) { // (vista previa de un borrador sin páginas visibles)
      $('guardaTienda').appendChild($('tienda'));
      $('paginaActual').innerHTML = '';
      return;
    }
    // Si la página que se veía sigue ahí (aunque haya cambiado de nombre en la vista previa), se sigue en ella.
    var antes = P.lista.filter(function (x) { return x.id === P.vistaId; })[0];
    if (!antes) return ir(desplazar);
    if (location.hash && antes.clave !== decodeURIComponent(location.hash.slice(1))) history.replaceState(null, '', '#' + antes.clave);
    verPagina(antes, false, true);
  }

  function arrancar(r) {
    R = r;
    D = r.pagina || docDeAntes(r);
    P.conTienda = r.estado === 'abierto' && !!r.catalogo && !!G.tienda;
    var m = r.negocio || {};
    if (previa) $('avisoDemo').textContent = 'Vista previa · así se verá tu página (aquí no se envían pedidos)';
    G.mostrar('avisoDemo', previa || !!m.demo);
    G.mostrar('vistaNegocio', true);
    G.mostrar('pie', true);
    if (P.conTienda) {
      G.mostrar('estadoCaja', false);
      G.tienda.iniciar(r, slug, { vistaPrevia: previa });
    } else pintarEstado();
    pintarTodo(!!location.hash);
    if (P.conTienda) {
      window.addEventListener('hashchange', function () { ir(true); });
      // Tocar en el menú la página que ya se está viendo también lleva a su comienzo.
      $('pubNav').addEventListener('click', function (ev) {
        var a = ev.target.closest('[data-ruta]');
        if (a && a.getAttribute('data-ruta') === P.vista) { ev.preventDefault(); ir(true); }
      });
    }
    if (previa && window.parent !== window) window.parent.postMessage({ tipo: 'gestia:lista' }, location.origin);
  }

  // Vista previa dentro del editor: el panel manda el borrador que se está editando, o qué página mostrar.
  if (previa) window.addEventListener('message', function (ev) {
    if (ev.origin !== location.origin || !ev.data || !R) return;
    var d = ev.data;
    if (d.tipo === 'gestia:pagina' && d.pagina) {
      D = { aspecto: d.pagina.aspecto || {}, cabecera: d.pagina.cabecera || {}, paginas: d.pagina.paginas || [], imagenes: d.imagenes || {} };
      pintarTodo(false);
    } else if (d.tipo === 'gestia:ir') {
      var p = P.lista.filter(function (x) { return x.id === d.id; })[0];
      if (!p || p.id === P.vistaId) return;
      if (location.hash.slice(1) === p.clave) verPagina(p, true);
      else location.hash = p.clave;
    }
  });

  if (!slug) {
    G.mostrar('cargando', false);
    G.mostrar('vistaGestia', true);
    return;
  }

  var token = previa ? G.sesion.leer('panel:' + slug) : '';
  if (previa && !token) {
    G.mostrar('cargando', false);
    $('errorGeneral').textContent = 'Para ver la vista previa, entra a tu panel en este navegador y ábrela desde «Tu página».';
    G.mostrar('errorGeneral', true);
    return;
  }
  (previa ? G.api('panel.vistaPrevia', {}, { n: slug, token: token }) : G.api('publico.info', {}, { n: slug })).then(function (r) {
    G.mostrar('cargando', false);
    arrancar(r);
  }).catch(function (e) {
    G.mostrar('cargando', false);
    $('errorGeneral').textContent = e.message;
    G.mostrar('errorGeneral', true);
  });
})();
