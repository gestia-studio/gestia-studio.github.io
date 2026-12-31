/* Utilidades compartidas por las páginas de Gestia Studio. */
(function () {
  var G = window.Gestia = window.Gestia || {};

  G.$ = function (id) { return document.getElementById(id); };

  G.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  G.mostrar = function (el, si) {
    if (typeof el === 'string') el = G.$(el);
    if (el) el.classList.toggle('oculto', !si);
  };

  G.param = function (nombre) {
    return new URLSearchParams(location.search).get(nombre) || '';
  };

  G.clp = function (n) {
    return '$' + String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  };

  G.toast = function (msg, tipo) {
    var t = document.createElement('div');
    t.className = 'toast' + (tipo === 'error' ? ' error' : '');
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, tipo === 'error' ? 4200 : 2400);
  };

  G.copiar = function (texto, aviso) {
    function ok() { G.toast(aviso || 'Copiado ✓'); }
    function viejo() {
      var a = document.createElement('textarea');
      a.value = texto; a.style.position = 'fixed'; a.style.opacity = '0';
      document.body.appendChild(a); a.select();
      try { document.execCommand('copy'); ok(); } catch (e) { G.toast('No pude copiar', 'error'); }
      a.remove();
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(texto).then(ok, viejo);
    else viejo();
  };

  /** Deshabilita un botón mientras espera; devuelve una función que lo restaura. */
  G.ocupado = function (btn, texto) {
    if (!btn) return function () { };
    var antes = btn.innerHTML;
    btn.disabled = true;
    if (texto) btn.textContent = texto;
    return function () { btn.disabled = false; btn.innerHTML = antes; };
  };

  // ---------- colores ----------
  function lum(hex) {
    var c = /^#[0-9a-f]{6}$/i.test(hex) ? hex : '#000000';
    var v = [1, 3, 5].map(function (i) {
      var x = parseInt(c.substr(i, 2), 16) / 255;
      return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
  }
  function contraste(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  G.contraste = contraste;
  G.colorTexto = function (fondo) { return contraste(fondo, '#ffffff') >= contraste(fondo, '#1c1917') ? '#ffffff' : '#1c1917'; };

  /** Aplica los colores de un negocio a la página (o a un elemento). */
  G.aplicarColores = function (principal, fondo, el) {
    var s = (el || document.documentElement).style;
    if (principal) {
      s.setProperty('--principal', principal);
      s.setProperty('--principal-texto', G.colorTexto(principal));
    }
    if (fondo) {
      var oscuro = G.colorTexto(fondo) === '#ffffff';
      s.setProperty('--fondo-negocio', fondo);
      s.setProperty('--texto-negocio', oscuro ? '#ffffff' : '#1f1d2b');
      s.setProperty('--texto-negocio-2', oscuro ? 'rgba(255,255,255,.78)' : '#4a4759');
      // El título va en el color principal, salvo que no se lea sobre el fondo.
      s.setProperty('--titulo-negocio', principal && contraste(principal, fondo) >= 2.2 ? principal : (oscuro ? '#ffffff' : '#1f1d2b'));
    }
  };

  /**
   * Estilo y letra de la página del negocio (clases en <body>). La letra se baja de Google Fonts solo si no es la del sistema.
   * Devuelve el nombre de la familia para usarla en una vista previa.
   */
  var LETRAS = {
    // Serif: Cardo en los textos y Cormorant Garamond en los títulos (las dos letras de un catálogo impreso).
    serif: {
      familia: "'Cardo', Georgia, 'Times New Roman', serif", titulos: "'Cormorant Garamond', Garamond, 'Times New Roman', serif",
      url: 'Cardo:ital,wght@0,400;0,700;1,400&family=Cormorant+Garamond:wght@500;600;700'
    },
    grotesca: { familia: "'Jost', 'Futura', 'Century Gothic', sans-serif", url: 'Jost:wght@300;400;500;600' },
    redonda: { familia: "'Nunito', 'Trebuchet MS', sans-serif", url: 'Nunito:wght@400;600;700;800' }
  };
  G.LETRAS = LETRAS;
  G.cargarLetra = function (letra) {
    var l = LETRAS[letra];
    if (!l) return '';
    var id = 'letra-' + letra;
    if (!document.getElementById(id)) {
      var link = document.createElement('link');
      link.id = id;
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=' + l.url + '&display=swap';
      document.head.appendChild(link);
    }
    return l.familia;
  };
  /**
   * Letras libres de Google Fonts para «Tu página» (títulos y textos por separado). Esta lista es la que se ofrece en el
   * editor, por grupo; el dueño también puede escribir el nombre de cualquier otra de Google Fonts.
   */
  G.FUENTES = {
    serif: ['Playfair Display', 'Cormorant Garamond', 'Lora', 'Merriweather', 'EB Garamond', 'Libre Baskerville', 'Cardo', 'Crimson Pro',
      'DM Serif Display', 'Fraunces', 'Prata', 'Spectral', 'Bodoni Moda', 'Marcellus', 'Cinzel', 'Gilda Display', 'Old Standard TT', 'Source Serif 4'],
    sans: ['Inter', 'Poppins', 'Montserrat', 'Lato', 'Open Sans', 'Raleway', 'Nunito', 'Jost', 'Work Sans', 'DM Sans', 'Manrope', 'Outfit',
      'Quicksand', 'Karla', 'Rubik', 'Mulish', 'Josefin Sans', 'Figtree', 'Plus Jakarta Sans', 'Lexend', 'Urbanist', 'Barlow', 'Cabin', 'Questrial'],
    manuscrita: ['Dancing Script', 'Great Vibes', 'Pacifico', 'Caveat', 'Satisfy', 'Sacramento', 'Parisienne', 'Allura', 'Amatic SC',
      'Kalam', 'Patrick Hand', 'Shadows Into Light', 'Indie Flower'],
    llamativa: ['Bebas Neue', 'Abril Fatface', 'Lobster', 'Righteous', 'Comfortaa', 'Fredoka', 'Baloo 2', 'Alfa Slab One', 'Oswald',
      'Anton', 'Archivo Black', 'Syne', 'Unbounded']
  };
  G.GRUPOS_FUENTES = { serif: 'Con remate (serif)', sans: 'Sin remate', manuscrita: 'Manuscritas', llamativa: 'Llamativas' };
  var RESPALDO = { serif: 'Georgia, serif', sans: 'system-ui, sans-serif', manuscrita: 'cursive', llamativa: 'system-ui, sans-serif' };
  G.grupoFuente = function (nombre) {
    for (var g in G.FUENTES) if (G.FUENTES[g].indexOf(nombre) >= 0) return g;
    return '';
  };
  /** Nombre válido de Google Fonts (el mismo filtro que el motor), o '' si no sirve. */
  G.limpiarFuente = function (v) {
    var t = String(v || '').trim().replace(/\s+/g, ' ');
    return /^[A-Za-z0-9][A-Za-z0-9 ]{0,49}$/.test(t) ? t : '';
  };
  /**
   * Baja una letra de Google Fonts y devuelve su familia para CSS. Se pide con normal y negrita; si esa letra no tiene
   * negrita (Google responde con error), se pide solo la normal. muestra: bajar solo las letras de ese texto (para el
   * selector del editor, donde cada letra se ve en su forma).
   */
  G.cargarFuente = function (nombre, muestra) {
    nombre = G.limpiarFuente(nombre);
    if (!nombre) return '';
    var fam = nombre.replace(/ /g, '+');
    var id = 'fuente-' + fam.toLowerCase() + (muestra ? '-m' : '');
    if (!document.getElementById(id)) {
      var link = document.createElement('link');
      link.id = id;
      link.rel = 'stylesheet';
      var base = 'https://fonts.googleapis.com/css2?family=' + fam;
      if (muestra) link.href = base + '&text=' + encodeURIComponent(muestra) + '&display=swap';
      else {
        link.href = base + ':wght@400;700&display=swap';
        link.onerror = function () { link.onerror = null; link.href = base + '&display=swap'; };
      }
      document.head.appendChild(link);
    }
    return "'" + nombre + "', " + (RESPALDO[G.grupoFuente(nombre)] || RESPALDO.sans);
  };

  /** m = {estilo, letra, letra_titulos, letra_texto, tamano_texto}: las letras libres mandan sobre la letra elegida. */
  G.aplicarEstilo = function (m) {
    var b = document.body, raiz = document.documentElement, s = raiz.style;
    b.className = b.className.replace(/\b(estilo|letra|titulos)-\S+/g, '').trim();
    b.classList.add('estilo-' + (m.estilo === 'editorial' ? 'editorial' : 'clasico'));
    s.removeProperty('--letra-negocio');
    s.removeProperty('--letra-titulos');
    var familia = G.cargarLetra(m.letra), titulos = '';
    if (familia) {
      b.classList.add('letra-' + m.letra);
      titulos = LETRAS[m.letra].titulos || familia;
    }
    if (m.letra_texto && G.limpiarFuente(m.letra_texto)) {
      familia = G.cargarFuente(m.letra_texto);
      b.classList.add('letra-libre');
    }
    if (m.letra_titulos && G.limpiarFuente(m.letra_titulos)) {
      titulos = G.cargarFuente(m.letra_titulos);
      b.classList.add('titulos-libres');
    }
    if (familia) s.setProperty('--letra-negocio', familia);
    if (titulos) s.setProperty('--letra-titulos', titulos);
    raiz.classList.toggle('texto-grande', m.tamano_texto === 'grande');
  };

  G.inicial = function (nombre) {
    var t = String(nombre || '').trim();
    return t ? t.charAt(0).toUpperCase() : '?';
  };

  // ---------- enlaces ----------
  G.urlPublica = function (slug) { return new URL('./?n=' + encodeURIComponent(slug), location.href).href; };
  G.urlPanel = function (slug) { return new URL('./panel.html?n=' + encodeURIComponent(slug), location.href).href; };
  G.urlPedido = function (slug, id, token) {
    return new URL('./pedido.html?n=' + encodeURIComponent(slug) + '&p=' + encodeURIComponent(id) + '&t=' + encodeURIComponent(token), location.href).href;
  };
  G.waLink = function (numero, texto) {
    return 'https://wa.me/' + String(numero || '').replace(/\D/g, '') + (texto ? '?text=' + encodeURIComponent(texto) : '');
  };
  G.igLink = function (usuario) { return 'https://instagram.com/' + encodeURIComponent(usuario || ''); };

  /** QR como imagen (data URL). Usa js/vendor/qrcode.js. */
  G.qr = function (texto, tamCelda) {
    if (typeof qrcode !== 'function') return '';
    var q = qrcode(0, 'M');
    q.addData(texto);
    q.make();
    return q.createDataURL(tamCelda || 6, 2);
  };

  // ---------- sesiones guardadas en este navegador ----------
  G.sesion = {
    leer: function (clave) {
      try {
        var s = JSON.parse(localStorage.getItem('gestia:' + clave) || 'null');
        if (s && s.vence > Date.now()) return s.token;
      } catch (e) { }
      return '';
    },
    guardar: function (clave, token, vence) { localStorage.setItem('gestia:' + clave, JSON.stringify({ token: token, vence: vence })); },
    borrar: function (clave) { localStorage.removeItem('gestia:' + clave); }
  };

  /** Lee una imagen, la achica (lado mayor = max px) y la entrega como {nombre, tipo, base64}. */
  G.leerImagen = function (archivo, max) {
    max = max || 800;
    return new Promise(function (ok, mal) {
      if (!archivo || !/^image\//.test(archivo.type)) return mal(new Error('Elige una imagen (JPG o PNG).'));
      var url = URL.createObjectURL(archivo);
      var img = new Image();
      img.onload = function () {
        var esc = Math.min(1, max / Math.max(img.width, img.height));
        var c = document.createElement('canvas');
        c.width = Math.round(img.width * esc);
        c.height = Math.round(img.height * esc);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        var tipo = archivo.type === 'image/png' ? 'image/png' : 'image/jpeg';
        var data = c.toDataURL(tipo, 0.88);
        ok({ nombre: archivo.name.replace(/\.[^.]+$/, '') + (tipo === 'image/png' ? '.png' : '.jpg'), tipo: tipo, base64: data.split(',')[1], vista: data });
      };
      img.onerror = function () { URL.revokeObjectURL(url); mal(new Error('No pude leer la imagen.')); };
      img.src = url;
    });
  };

  /** Foto (achicada) o PDF como {nombre, tipo, base64, vista}. Para comprobantes y referencias. */
  G.leerArchivo = function (archivo, max) {
    if (archivo && /^image\//.test(archivo.type) && !/heic|heif/i.test(archivo.type)) return G.leerImagen(archivo, max || 1600);
    return new Promise(function (ok, mal) {
      if (!archivo) return mal(new Error('Elige un archivo.'));
      var tipo = archivo.type || '';
      if (!/^application\/pdf$|^image\/(heic|heif)$/i.test(tipo)) return mal(new Error('Usa una foto (JPG o PNG) o un PDF.'));
      if (archivo.size > 8 * 1024 * 1024) return mal(new Error('El archivo es muy grande (máximo 8 MB).'));
      var fr = new FileReader();
      fr.onload = function () { ok({ nombre: archivo.name, tipo: /heif/i.test(tipo) ? 'image/heic' : tipo, base64: String(fr.result).split(',')[1], vista: '' }); };
      fr.onerror = function () { mal(new Error('No pude leer el archivo.')); };
      fr.readAsDataURL(archivo);
    });
  };

  var DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  G.MESES = MESES;
  /** '2027-01-03' → 'domingo 3 de enero' */
  G.fechaLarga = function (s) {
    if (!/^\d{4}-\d{2}-\d{2}/.test(s || '')) return s || '';
    var d = new Date(s.slice(0, 10) + 'T12:00:00');
    return DIAS[d.getDay()] + ' ' + d.getDate() + ' de ' + MESES[d.getMonth()];
  };
  G.sumarDias = function (s, n) {
    var d = new Date(s.slice(0, 10) + 'T12:00:00');
    d.setDate(d.getDate() + n);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };

  G.fechaCorta = function (s) {
    if (!/^\d{4}-\d{2}-\d{2}/.test(s || '')) return s || '—';
    var m = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
    var p = s.slice(0, 10).split('-');
    return Number(p[2]) + ' ' + m[Number(p[1]) - 1] + ' ' + p[0] + (s.length > 10 ? ' · ' + s.slice(11, 16) : '');
  };

  // ---------- modal ----------
  G.modal = {
    /** sinFoco: no poner el cursor en el primer campo (cuando el formulario no es lo primero del modal). */
    abrir: function (html, sinFoco) {
      var m = G.$('modal');
      G.$('modalCuerpo').innerHTML = html;
      G.mostrar(m, true);
      m.scrollTop = 0;
      var f = sinFoco ? null : m.querySelector('input:not([type=hidden]):not([type=file]):not([readonly]), textarea, select');
      if (f && window.matchMedia('(min-width: 700px)').matches) f.focus();
    },
    cerrar: function () { G.mostrar('modal', false); G.$('modalCuerpo').innerHTML = ''; }
  };
  document.addEventListener('DOMContentLoaded', function () {
    var m = G.$('modal');
    if (!m) return;
    G.$('modalCerrar').onclick = G.modal.cerrar;
    m.addEventListener('mousedown', function (e) { if (e.target === m) G.modal.cerrar(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !m.classList.contains('oculto')) G.modal.cerrar(); });
  });
})();
