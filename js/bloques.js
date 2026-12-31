/* «Tu página»: cómo se ve cada bloque en la página pública. publico.js arma cada página con G.bloques.html y conecta la
   galería (ver una foto en grande) y el carrusel. Los productos los pone la tienda (tienda.js): aquí solo se deja su lugar.
   ctx = {imagenes: {id: url}, negocio: {nombre, whatsapp, instagram}, conTienda: bool}. */
(function () {
  var G = window.Gestia, esc = G.esc;
  var galerias = {}; // id del bloque → [{url, pie}], para verlas en grande

  function titulo(b) { return b.titulo ? '<h2 class="b-titulo">' + esc(b.titulo) + '</h2>' : ''; }
  function cuerpo(t) { return t ? '<div class="pub-texto-cuerpo">' + esc(t) + '</div>' : ''; }
  function enlaceOk(u) { return /^https?:\/\/\S+$/i.test(String(u || '')); }

  var PINTAR = {
    texto: function (b) {
      if (!b.titulo && !b.texto) return '';
      return '<section class="bloque b-texto pub-texto">' + (b.titulo ? '<h2>' + esc(b.titulo) + '</h2>' : '') + cuerpo(b.texto) + '</section>';
    },

    texto_foto: function (b, ctx) {
      var url = b.foto ? ctx.imagenes[b.foto] : '';
      if (!url && !b.titulo && !b.texto) return '';
      return '<section class="bloque b-tfoto lado-' + (b.lado === 'derecha' ? 'derecha' : 'izquierda') + (url ? ' con-foto' : '') + '">' +
        (url ? '<div class="b-tfoto-img"><img src="' + esc(url) + '" alt="" loading="lazy"></div>' : '') +
        '<div class="b-tfoto-texto pub-texto">' + (b.titulo ? '<h2>' + esc(b.titulo) + '</h2>' : '') + cuerpo(b.texto) + '</div></section>';
    },

    galeria: function (b, ctx) {
      var fotos = (b.fotos || []).map(function (f) { return { url: ctx.imagenes[f.id] || '', pie: f.pie || '' }; }).filter(function (f) { return f.url; });
      if (!fotos.length) return '';
      galerias[b.id] = fotos;
      var carrusel = b.forma === 'carrusel';
      return '<section class="bloque b-galeria forma-' + (carrusel ? 'carrusel' : 'grilla') + '">' + titulo(b) +
        '<div class="b-gal-marco"><div class="b-gal-lista">' + fotos.map(function (f, i) {
          return '<figure><button type="button" class="b-gal-foto" data-galeria="' + esc(b.id) + '" data-i="' + i + '" aria-label="Ver foto ' + (i + 1) + ' en grande">' +
            '<img src="' + esc(f.url) + '" alt="' + esc(f.pie) + '" loading="lazy"></button>' + (f.pie ? '<figcaption>' + esc(f.pie) + '</figcaption>' : '') + '</figure>';
        }).join('') + '</div>' +
        (carrusel && fotos.length > 1 ? '<button type="button" class="b-gal-flecha izq" data-carrusel="-1" aria-label="Fotos anteriores">‹</button>' +
          '<button type="button" class="b-gal-flecha der" data-carrusel="1" aria-label="Más fotos">›</button>' : '') +
        '</div></section>';
    },

    botones: function (b) {
      var enlaces = (b.enlaces || []).filter(function (e) { return e.texto && enlaceOk(e.url); });
      if (!enlaces.length) return '';
      return '<section class="bloque b-botones">' + titulo(b) + '<div class="b-botones-lista">' + enlaces.map(function (e) {
        return '<a class="btn sec" target="_blank" rel="noopener" href="' + esc(e.url) + '">' + esc(e.texto) + ' ↗</a>';
      }).join('') + '</div></section>';
    },

    contacto: function (b, ctx) {
      var m = ctx.negocio || {}, botones = '', filas = [];
      if (b.whatsapp !== false && m.whatsapp) {
        botones += '<a class="btn wa" target="_blank" rel="noopener" href="' + esc(G.waLink(m.whatsapp, '¡Hola ' + (m.nombre || '') + '! Tengo una consulta 😊')) + '">WhatsApp</a>';
      }
      if (b.instagram !== false && m.instagram) {
        botones += '<a class="btn sec" target="_blank" rel="noopener" href="' + esc(G.igLink(m.instagram)) + '">@' + esc(m.instagram) + '</a>';
      }
      if (b.telefono) filas.push(['Teléfono', '<a href="tel:' + esc(String(b.telefono).replace(/[^\d+]/g, '')) + '">' + esc(b.telefono) + '</a>']);
      if (b.email) filas.push(['Correo', '<a href="mailto:' + esc(b.email) + '">' + esc(b.email) + '</a>']);
      if (b.direccion) {
        filas.push(['Dirección', esc(b.direccion) + (b.como_llegar !== false ? ' <a class="b-como-llegar" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=' +
          encodeURIComponent(b.direccion) + '">Cómo llegar ↗</a>' : '')]);
      }
      if (b.horario) filas.push(['Horario', '<span class="b-pre">' + esc(b.horario) + '</span>']);
      if (!botones && !filas.length) return '';
      return '<section class="bloque b-contacto">' + titulo(b) +
        (filas.length ? '<dl class="b-contacto-datos">' + filas.map(function (f) { return '<div><dt>' + f[0] + '</dt><dd>' + f[1] + '</dd></div>'; }).join('') + '</dl>' : '') +
        (botones ? '<div class="b-botones-lista">' + botones + '</div>' : '') + '</section>';
    },

    preguntas: function (b) {
      var items = (b.items || []).filter(function (it) { return it.pregunta; });
      if (!items.length) return '';
      return '<section class="bloque b-preguntas">' + titulo(b) + items.map(function (it) {
        return '<details class="b-pregunta"><summary>' + esc(it.pregunta) + '</summary>' + cuerpo(it.respuesta) + '</details>';
      }).join('') + '</section>';
    },

    resenas: function (b) {
      var items = (b.items || []).filter(function (it) { return it.texto; });
      if (!items.length) return '';
      return '<section class="bloque b-resenas">' + titulo(b) + '<div class="b-resenas-lista">' + items.map(function (it) {
        return '<figure class="b-resena"><blockquote>' + esc(it.texto) + '</blockquote>' +
          (it.nombre || it.detalle ? '<figcaption>' + (it.nombre ? '<b>' + esc(it.nombre) + '</b>' : '') + (it.detalle ? '<span>' + esc(it.detalle) + '</span>' : '') + '</figcaption>' : '') +
          '</figure>';
      }).join('') + '</div></section>';
    },

    destacados: function (b, ctx) {
      if (!ctx.conTienda || !(b.productos || []).length) return '';
      // La tienda llena las tarjetas (y las vuelve a pintar cuando cambia el carrito).
      return '<section class="bloque b-destacados">' + titulo(b) + '<div class="t-productos" data-destacados="' + esc(b.productos.join(',')) + '"></div></section>';
    },

    productos: function (b, ctx) {
      if (!ctx.conTienda) return '';
      return '<div class="bloque b-productos" data-lugar-tienda>' + titulo(b) + '</div>';
    }
  };

  function html(b, ctx) {
    var f = PINTAR[b && b.tipo];
    return f ? f(b, ctx) : '';
  }

  // ---------- galería: ver en grande, y flechas del carrusel ----------
  function verFoto(id, i) {
    var fotos = galerias[id];
    if (!fotos || !fotos[i]) return;
    var f = fotos[i], n = fotos.length;
    G.modal.abrir('<div class="b-visor"><img src="' + esc(f.url) + '" alt="' + esc(f.pie) + '">' +
      (f.pie ? '<p class="b-visor-pie">' + esc(f.pie) + '</p>' : '') +
      (n > 1 ? '<div class="b-visor-nav"><button type="button" class="btn sec chico" data-visor="' + esc(id) + '" data-i="' + ((i - 1 + n) % n) + '">‹ Anterior</button>' +
        '<span class="muted">' + (i + 1) + ' de ' + n + '</span>' +
        '<button type="button" class="btn sec chico" data-visor="' + esc(id) + '" data-i="' + ((i + 1) % n) + '">Siguiente ›</button></div>' : '') +
      '</div>', true);
  }

  document.addEventListener('click', function (ev) {
    var t = ev.target.closest('[data-galeria],[data-visor],[data-carrusel]');
    if (!t) return;
    if (t.hasAttribute('data-carrusel')) {
      var lista = t.parentNode.querySelector('.b-gal-lista');
      var paso = lista.firstElementChild ? lista.firstElementChild.getBoundingClientRect().width + 12 : lista.clientWidth;
      lista.scrollBy({ left: Number(t.getAttribute('data-carrusel')) * paso, behavior: 'smooth' });
      return;
    }
    verFoto(t.getAttribute('data-galeria') || t.getAttribute('data-visor'), Number(t.getAttribute('data-i')));
  });
  document.addEventListener('keydown', function (ev) {
    if (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight') return;
    var botones = document.querySelectorAll('#modal:not(.oculto) [data-visor]');
    if (botones.length === 2) botones[ev.key === 'ArrowLeft' ? 0 : 1].click();
  });

  G.bloques = { html: html };
})();
