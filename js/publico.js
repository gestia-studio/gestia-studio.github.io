/* Página pública de un negocio: index.html?n=direccion
   Con tienda, la cabecera lleva un menú: las pestañas del catálogo (o «Productos») y los textos del negocio
   (Nosotros, Cuidados…), que se abren como página aparte (#nosotros) sin perder el carrito; «Atrás» vuelve.
   Sin tienda (cerrada o sin catálogo), los textos van al final de la página. */
(function () {
  var G = window.Gestia, $ = G.$, esc = G.esc;
  var slug = G.param('n').toLowerCase();
  // Menú con tienda: pestañas [{clave, nombre}] y textos [{clave, titulo, texto}]. ultima = la pestaña que se estaba viendo.
  var menu = { pestanas: [], textos: [], nombre: '', vista: '', ultima: '' };

  function claveDe(t) {
    return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'texto';
  }

  function pintarNegocio(r) {
    var m = r.negocio || {};
    document.title = m.nombre || 'Gestia Studio';
    G.aplicarColores(m.color_principal, m.color_fondo);
    G.aplicarEstilo(m);

    if (m.portada) { $('portada').src = m.portada; G.mostrar('portada', true); document.body.classList.add('con-portada'); }
    if (m.logo) { $('logo').src = m.logo; $('logo').alt = m.nombre || ''; G.mostrar('logo', true); }
    else if (m.nombre && !m.portada) { $('inicial').textContent = G.inicial(m.nombre); G.mostrar('inicial', true); }
    $('nombre').textContent = m.nombre || '';
    $('bienvenida').textContent = m.bienvenida || '';
    G.mostrar('avisoDemo', !!m.demo);

    var contacto = '';
    var visible = r.estado !== 'no_disponible' && r.estado !== 'no_existe';
    if (visible) {
      if (m.whatsapp) {
        contacto += '<a class="btn wa chico" target="_blank" rel="noopener" href="' +
          esc(G.waLink(m.whatsapp, '¡Hola ' + (m.nombre || '') + '! Quiero hacer un pedido 😊')) + '">WhatsApp</a>';
      }
      if (m.instagram) {
        contacto += '<a class="btn sec chico" target="_blank" rel="noopener" href="' + esc(G.igLink(m.instagram)) + '">@' + esc(m.instagram) + '</a>';
      }
      (m.enlaces || []).forEach(function (e) {
        contacto += '<a class="btn sec chico" target="_blank" rel="noopener" href="' + esc(e.url) + '">' + esc(e.texto) + ' ↗</a>';
      });
    }
    $('contacto').innerHTML = contacto;
    var textos = visible ? m.secciones || [] : [];

    G.mostrar('vistaNegocio', true);
    G.mostrar('pie', true);
    if (r.estado === 'abierto' && r.catalogo && G.tienda) {
      G.mostrar('estadoCaja', false);
      G.tienda.iniciar(r, slug);
      prepararMenu(textos, G.tienda.pestanas(), m.nombre || '');
      return;
    }

    pintarSeccionesAlFinal(textos);
    var caja;
    if (r.estado === 'abierto') {
      caja = '<div class="icono">🛍️</div><h2>Muy pronto podrás pedir aquí</h2>' +
        '<p class="muted">Estamos preparando el catálogo.' + (m.whatsapp ? ' Mientras tanto, escríbenos por WhatsApp.' : '') + '</p>';
    } else if (r.estado === 'cerrado') {
      caja = '<div class="icono">🌙</div><h2>Por ahora estamos cerrados</h2><p class="muted">' + esc(r.mensaje) + '</p>';
    } else {
      caja = '<div class="icono">🔒</div><h2>Página no disponible</h2><p class="muted">' + esc(r.mensaje) + '</p>';
    }
    $('estadoCaja').innerHTML = caja;
  }

  // ---------- con tienda: menú, pestañas y textos como página aparte ----------
  function prepararMenu(textos, pestanas, nombre) {
    menu.nombre = nombre;
    menu.pestanas = pestanas.length > 1 ? pestanas : [{ clave: 'tienda', nombre: 'Productos' }];
    var usadas = {};
    menu.pestanas.forEach(function (p) { usadas[p.clave] = true; });
    menu.textos = textos.map(function (s) {
      var base = claveDe(s.titulo), clave = base, k = 2;
      while (usadas[clave] || /^texto-\d+$/.test(clave)) clave = base + '-' + (k++);
      usadas[clave] = true;
      return { clave: clave, titulo: s.titulo, texto: s.texto };
    });
    menu.ultima = menu.pestanas[0].clave;
    if (pestanas.length > 1 || menu.textos.length) {
      $('pubNav').innerHTML = menu.pestanas.concat(menu.textos).map(function (x) {
        return '<a href="#' + esc(x.clave) + '" data-ruta="' + esc(x.clave) + '">' + esc(x.nombre || x.titulo) + '</a>';
      }).join('');
      G.mostrar('pubNav', true);
      // Tocar lo que ya se está viendo también lleva a su comienzo.
      $('pubNav').addEventListener('click', function (ev) {
        var a = ev.target.closest('[data-ruta]');
        if (a && a.getAttribute('data-ruta') === menu.vista) { ev.preventDefault(); ir(true); }
      });
    }
    window.addEventListener('hashchange', function () { ir(true); });
    ir(!!location.hash);
  }

  /** Muestra lo que pide la dirección (#pestaña o #texto). desplazar: llevar la vista a su comienzo. */
  function ir(desplazar) {
    var h = decodeURIComponent(location.hash.slice(1));
    var viejo = h.match(/^texto-(\d+)$/); // enlaces de antes: #texto-0
    var texto = viejo ? menu.textos[Number(viejo[1])] : menu.textos.filter(function (t) { return t.clave === h; })[0];
    var venia = menu.vista;
    if (texto) return verTexto(texto);
    var pestana = menu.pestanas.filter(function (p) { return p.clave === h; })[0] || null;
    verTienda(pestana ? pestana.clave : menu.ultima, desplazar, venia);
  }

  function verTienda(clave, desplazar, venia) {
    var deTexto = menu.textos.some(function (t) { return t.clave === venia; });
    menu.vista = menu.ultima = clave;
    document.body.classList.remove('en-pagina');
    document.title = menu.nombre || 'Gestia Studio';
    G.mostrar('paginaTexto', false);
    marcarMenu();
    G.tienda.enPagina(false);
    G.tienda.verPestana(clave === 'tienda' ? '' : clave);
    if (desplazar || deTexto) {
      var nav = $('pubNav');
      var y = (nav.classList.contains('oculto') ? $('tienda') : nav).getBoundingClientRect().top + window.scrollY - 8;
      if (Math.abs(window.scrollY - y) > 40) window.scrollTo({ top: y, behavior: deTexto ? 'auto' : 'smooth' });
    }
  }

  function verTexto(t) {
    menu.vista = t.clave;
    document.body.classList.add('en-pagina');
    document.title = t.titulo + ' · ' + (menu.nombre || 'Gestia Studio');
    $('paginaTexto').innerHTML = '<article class="pub-texto"><h2>' + esc(t.titulo) + '</h2><div class="pub-texto-cuerpo">' + esc(t.texto) + '</div></article>' +
      '<p class="pub-volver"><a class="btn sec" href="#' + esc(menu.ultima) + '">← Volver a la tienda</a></p>';
    G.mostrar('paginaTexto', true);
    marcarMenu();
    G.tienda.enPagina(true, menu.ultima);
    window.scrollTo(0, 0);
  }

  function marcarMenu() {
    document.querySelectorAll('#pubNav [data-ruta]').forEach(function (a) {
      var si = a.getAttribute('data-ruta') === menu.vista;
      a.classList.toggle('actual', si);
      if (si) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }

  // ---------- sin tienda: los textos al final, con accesos en la cabecera ----------
  function pintarSeccionesAlFinal(lista) {
    if (!lista.length) return;
    $('pubNav').innerHTML = lista.map(function (s, i) { return '<a href="#texto-' + i + '">' + esc(s.titulo) + '</a>'; }).join('');
    $('secciones').innerHTML = lista.map(function (s, i) {
      return '<section class="pub-texto" id="texto-' + i + '"><h2>' + esc(s.titulo) + '</h2><div class="pub-texto-cuerpo">' + esc(s.texto) + '</div></section>';
    }).join('');
    G.mostrar('pubNav', true);
    G.mostrar('secciones', true);
  }

  if (!slug) {
    G.mostrar('cargando', false);
    G.mostrar('vistaGestia', true);
    return;
  }

  G.api('publico.info', {}, { n: slug }).then(function (r) {
    G.mostrar('cargando', false);
    pintarNegocio(r);
  }).catch(function (e) {
    G.mostrar('cargando', false);
    $('errorGeneral').textContent = e.message;
    G.mostrar('errorGeneral', true);
  });
})();
