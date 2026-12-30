/* Página pública de un negocio: index.html?n=direccion */
(function () {
  var G = window.Gestia, $ = G.$, esc = G.esc;
  var slug = G.param('n').toLowerCase();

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
    pintarSecciones(visible ? m.secciones || [] : [], r.estado === 'abierto' && !!r.catalogo);

    G.mostrar('vistaNegocio', true);
    G.mostrar('pie', true);
    if (r.estado === 'abierto' && r.catalogo && G.tienda) {
      G.mostrar('estadoCaja', false);
      G.tienda.iniciar(r, slug);
      return;
    }

    var caja;
    if (r.estado === 'abierto') {
      // El catálogo y el formulario de pedido llegan con la plantilla (Fase 2).
      caja = '<div class="icono">🛍️</div><h2>Muy pronto podrás pedir aquí</h2>' +
        '<p class="muted">Estamos preparando el catálogo.' + (m.whatsapp ? ' Mientras tanto, escríbenos por WhatsApp.' : '') + '</p>';
    } else if (r.estado === 'cerrado') {
      caja = '<div class="icono">🌙</div><h2>Por ahora estamos cerrados</h2><p class="muted">' + esc(r.mensaje) + '</p>';
    } else {
      caja = '<div class="icono">🔒</div><h2>Página no disponible</h2><p class="muted">' + esc(r.mensaje) + '</p>';
    }
    $('estadoCaja').innerHTML = caja;
  }

  /** Textos de la página (Nosotros, Cómo comprar…) al final, con accesos en la cabecera. */
  function pintarSecciones(lista, tienda) {
    if (!lista.length) return;
    $('pubNav').innerHTML = (tienda ? '<a href="#tienda">Productos</a>' : '') + lista.map(function (s, i) {
      return '<a href="#texto-' + i + '">' + esc(s.titulo) + '</a>';
    }).join('');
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
