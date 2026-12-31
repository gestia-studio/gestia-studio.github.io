/* Propuestas: contenido de muestra para la primera reunión con un cliente nuevo. El Estudio lo carga en su tienda
   (en propuesta y todavía vacía) con "Llenar con una propuesta": estilo, productos con dibujos en su paleta, su página
   con bloques (como en demos.js: kit.paginas) y pedidos de prueba. Después, con el cliente, se cambian textos, precios y fotos por los reales. Se carga con
   G.demos.llenarPropuesta (demos.js). Cada propuesta tiene armar(hoy), que devuelve el kit con las fechas
   calculadas desde hoy: temporadas que vienen y pedidos con días de entrega válidos. */
(function () {
  var G = window.Gestia = window.Gestia || {};

  // ---------- fechas 'AAAA-MM-DD' ----------
  function sumarDias(f, n) {
    var d = new Date(f + 'T12:00:00Z');
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  }
  function diaSemana(f) { return new Date(f + 'T12:00:00Z').getUTCDay(); }
  /** La próxima vez que ocurre una temporada que todavía no termina: desdeDe(año) y hastaDe(año) dan sus fechas. */
  function temporada(hoy, desdeDe, hastaDe) {
    var y = Number(hoy.slice(0, 4));
    if (hastaDe(y) < hoy) y++;
    return { desde: desdeDe(y), hasta: hastaDe(y) };
  }
  /** En Chile, el segundo domingo de mayo. */
  function diaDeLaMadre(y) {
    var primero = y + '-05-01';
    return sumarDias(primero, (7 - diaSemana(primero)) % 7 + 7);
  }
  /** Día de entrega a n días de hoy; si cae en un día cerrado, el siguiente abierto. */
  function entrega(hoy, n, cerrados) {
    var f = sumarDias(hoy, n);
    while (cerrados.indexOf(diaSemana(f)) >= 0) f = sumarDias(f, 1);
    return f;
  }

  var BANCO_PROPUESTA = 'Propuesta: aquí van tus datos para transferir.\nBanco de Ejemplo · Cuenta Vista 000-000-000';

  var PROPUESTAS = [
    {
      clave: 'galletas-temporada',
      nombre: 'Galletas decoradas de temporada',
      para: 'Galletera',
      resumen: 'Café y crema, letra redonda · personalizadas que se conversan por chat antes de pagar · San Valentín, Día de la Madre y Navidad programadas · galería, preguntas y reseñas de ejemplo · 6 pedidos de prueba',
      armar: function (hoy) {
        var cerrados = [0];
        var sv = temporada(hoy, function (y) { return sumarDias(y + '-02-13', -50); }, function (y) { return y + '-02-13'; });
        var mama = temporada(hoy, function (y) { return y + '-04-15'; }, function (y) { return sumarDias(diaDeLaMadre(y), -1); });
        var navidad = temporada(hoy, function (y) { return y + '-11-01'; }, function (y) { return y + '-12-23'; });

        // San Valentín: pedidos solo si ya se ve en la página y la entrega del 12 de febrero cabe en el calendario.
        var diaSV = sumarDias(sv.hasta, -1);
        while (cerrados.indexOf(diaSemana(diaSV)) >= 0) diaSV = sumarDias(diaSV, -1);
        var haySV = sv.desde <= hoy && diaSV >= sumarDias(hoy, 5) && diaSV <= sumarDias(hoy, 60);
        var packSV = function (variante, cantidad) {
          return haySV ? { producto: 'sanvalentin', variante: variante, cantidad: cantidad } : { producto: 'degustacion', cantidad: 1 };
        };

        return {
          color_principal: '#7a4b2c', color_fondo: '#fbf5ee',
          logo: 'galletera-logo', portada: 'galletera-portada',
          ajustes: {
            estilo: 'clasico', letra: 'redonda',
            bienvenida: 'Galletas decoradas hechas a mano 🍪 Elige un pack de temporada o pide tu diseño personalizado.',
            mensaje_cerrado: 'Por ahora no estamos tomando pedidos. ¡Síguenos en Instagram para saber cuándo abrimos!',
            prefijo_pedido: 'GAL', pedido_minimo: 0,
            retiro_activo: true, retiro_texto: 'Retiro en domicilio (te enviamos la dirección por Instagram).',
            despacho_activo: true, despacho_texto: 'Despacho a domicilio el día de entrega que elijas.',
            zonas: [{ nombre: 'Providencia', costo: 3500 }, { nombre: 'Ñuñoa', costo: 3500 }, { nombre: 'Las Condes', costo: 4500 }],
            pide_fecha: true, anticipacion_dias: 5, horizonte_dias: 60, dias_cerrados: cerrados, cupo_diario: 0, cupo_unidad: 'galletas',
            pago_texto: 'Para confirmar tu pedido transfiere el total y sube el comprobante (puedes hacerlo después con el enlace que te damos).',
            banco_texto: BANCO_PROPUESTA,
            cliente_telefono: 'obligatorio', cliente_instagram: 'opcional',
            mensajes: {
              'Nuevo': '¡Hola {nombre}! 🍪 Recibimos tu pedido {id} para el {fecha}. Total: {total}. Lo revisamos y te confirmamos por aquí.',
              'Por conversar': '¡Hola {nombre}! Soy de {negocio} 🍪 Recibí tu idea para el pedido {id}. Conversemos los detalles: te cuento si se puede hacer y te paso la propuesta con el precio final.',
              'Confirmado': '¡Hola {nombre}! Tu pedido {id} está confirmado para el {fecha} 🎉 Total: {total}. Si aún no transfieres, aquí están los datos y puedes subir el comprobante: {enlace}',
              'En preparación': '¡Hola {nombre}! Ya estamos horneando tu pedido {id} 🍪✨',
              'Listo': '¡Hola {nombre}! Tu pedido {id} está listo 🎁 Coordinemos la entrega.',
              'Entregado': '¡Gracias {nombre}! Esperamos que disfrutes tus galletas 💛 Si nos etiquetas en tu historia, ¡nos encanta!',
              'Cancelado': 'Hola {nombre}, tu pedido {id} quedó cancelado. Cualquier duda nos escribes por aquí.'
            }
          },
          categorias: [
            { ref: 'pers', nombre: 'Personalizadas', descripcion: 'Con el diseño que tú quieras. Cuéntanos tu idea o mándanos fotos y la conversamos por chat antes de pagar.' },
            { ref: 'sv', nombre: 'San Valentín 💝', descripcion: 'Corazones decorados para regalar a quien más quieres.', desde: sv.desde, hasta: sv.hasta },
            { ref: 'siempre', nombre: 'Para regalar', descripcion: 'Disponibles todo el año.' },
            { ref: 'mama', nombre: 'Día de la Madre 💐', descripcion: 'Para regalar a mamá 💐', desde: mama.desde, hasta: mama.hasta },
            { ref: 'navidad', nombre: 'Navidad 🎄', descripcion: 'Packs navideños 🎄', desde: navidad.desde, hasta: navidad.hasta }
          ],
          productos: [
            { ref: 'pers', cat: 'pers', nombre: 'Galletas personalizadas', unidad: 'por galleta', precio: 1800, minimo: 12, capacidad: 1, personalizable: true, conversar: true, descripcion: 'Diseño a tu pedido: cumpleaños, baby shower, empresas y más. Precio por galleta.', fotos: ['galletera-personalizadas'] },
            { ref: 'sanvalentin', cat: 'sv', nombre: 'Pack San Valentín', variante_nombre: 'Tamaño', variantes: 'Caja de 6: 12000, Caja de 12: 22000', capacidad: 6, descripcion: 'Corazones y galletas decoradas a mano, en caja de regalo con cinta.', fotos: ['galletera-sanvalentin'] },
            { ref: 'degustacion', cat: 'siempre', nombre: 'Caja degustación', unidad: 'caja de 9', precio: 15000, capacidad: 9, descripcion: 'Nueve galletas surtidas, con distintas formas y diseños, para probar un poco de todo.', fotos: ['galletera-degustacion'] },
            { ref: 'mama', cat: 'mama', nombre: 'Pack Mamá', variante_nombre: 'Tamaño', variantes: 'Caja de 6: 12000, Caja de 12: 22000', capacidad: 6, descripcion: 'Flores y corazones decorados a mano, en caja de regalo.', fotos: ['galletera-mama'] },
            { ref: 'navidad', cat: 'navidad', nombre: 'Pack Navidad', variante_nombre: 'Tamaño', variantes: 'Caja de 6: 12000, Caja de 12 + tarjeta: 22000', capacidad: 6, descripcion: 'Arbolitos, estrellas y esferas decoradas, en caja de regalo.', fotos: ['galletera-navidad'] }
          ],
          opciones: [
            { campo: 'Tamaño', opciones: 'Normal (7 cm), Grande (10 cm):600', obligatorio: true, productos: ['pers'] },
            { campo: 'Empaque', opciones: 'Bolsita individual, Caja de regalo:300', obligatorio: true, productos: ['pers'] }
          ],
          paginas: [
            { titulo: 'Tienda', bloques: [{ tipo: 'productos', titulo: '', categorias: [], resto: true }] },
            {
              titulo: 'Galería', bloques: [
                {
                  tipo: 'galeria', titulo: 'Algunos de nuestros trabajos', forma: 'grilla', fotos: [
                    { foto: 'galletera-personalizadas', pie: 'Personalizadas para un cumpleaños' }, { foto: 'galletera-degustacion', pie: 'Caja degustación' },
                    { foto: 'galletera-sanvalentin', pie: 'San Valentín' }, { foto: 'galletera-mama', pie: 'Día de la Madre' }, { foto: 'galletera-navidad', pie: 'Navidad' }
                  ]
                },
                {
                  tipo: 'resenas', titulo: 'Lo que dicen', items: [
                    { nombre: 'Clienta feliz', texto: 'Aquí van los comentarios de tus clientas: los copiamos juntas de tus mensajes o de Instagram.', detalle: 'Reseña de ejemplo' },
                    { nombre: 'Cliente feliz', texto: 'Las galletas del baby shower quedaron igual a la foto que mandé. ¡Gracias!', detalle: 'Reseña de ejemplo' }
                  ]
                }
              ]
            },
            {
              titulo: 'Cómo pedir', bloques: [
                { tipo: 'texto', titulo: 'Cómo pedir', texto: 'Pide con al menos 5 días de anticipación.\n\nPara galletas personalizadas (desde 12) cuéntanos tu idea o sube fotos de lo que te gustaría. Te escribimos por Instagram o WhatsApp, vemos juntas si se puede hacer y te mandamos la propuesta con el precio final. Pagas recién cuando estés de acuerdo.' },
                {
                  tipo: 'preguntas', titulo: 'Preguntas frecuentes', items: [
                    { pregunta: '¿Cuándo aparecen los packs de temporada?', respuesta: 'San Valentín, Día de la Madre y Navidad tienen packs especiales que aparecen aquí unas semanas antes. Síguenos en Instagram para no perdértelos.' },
                    { pregunta: '¿Cuánto duran las galletas?', respuesta: 'Guárdalas en un lugar fresco y seco, lejos del sol. En su bolsita sellada se mantienen ricas hasta 3 semanas.' },
                    { pregunta: '¿Cuándo pago una galleta personalizada?', respuesta: 'Recién cuando conversamos tu idea y estás de acuerdo con la propuesta y el precio final.' }
                  ]
                },
                { tipo: 'contacto', titulo: 'Contacto', horario: '', direccion: '', telefono: '', email: '', whatsapp: true, instagram: true, como_llegar: false }
              ]
            }
          ],
          pedidos: [
            {
              cliente: { nombre: 'Fernanda Soto', telefono: '+56 9 0000 1001' },
              items: [{ producto: 'degustacion', cantidad: 1 }],
              entrega: { tipo: 'despacho', zona: 'Providencia', direccion: 'Av. Ejemplo 1234, depto 56' }, fecha: entrega(hoy, 6, cerrados),
              despues: [{ estado: 'En preparación', pago: 'Pagado' }]
            },
            {
              cliente: { nombre: 'Martina Fuentes', telefono: '+56 9 0000 1002', instagram: 'martina.prueba' },
              items: [{ producto: 'pers', cantidad: 24, opciones: { 'Tamaño': 'Normal (7 cm)', 'Empaque': 'Bolsita individual' }, descripcion: 'Cumpleaños de 5 años de mi hija Emilia: globos y estrellas en rosado y menta, con su nombre en algunas.' }],
              contacto: 'instagram', referencias: ['galletera-ref-globos'],
              entrega: { tipo: 'retiro' }, fecha: entrega(hoy, 9, cerrados)
            },
            {
              cliente: { nombre: 'Ignacio Vera', telefono: '+56 9 0000 1003' },
              items: [packSV('Caja de 6', 2)],
              entrega: { tipo: 'despacho', zona: 'Las Condes', direccion: 'Calle Ejemplo 567' }, fecha: entrega(hoy, 12, cerrados)
            },
            {
              cliente: { nombre: 'Josefa Herrera', telefono: '+56 9 0000 1004' },
              items: [{ producto: 'pers', cantidad: 30, opciones: { 'Tamaño': 'Grande (10 cm)', 'Empaque': 'Caja de regalo' } }],
              contacto: 'whatsapp', referencias: ['galletera-ref-osito'],
              comentario: 'Es para un baby shower: ositos café y celeste como en la foto, con el nombre Tomás en algunas.',
              entrega: { tipo: 'despacho', zona: 'Ñuñoa', direccion: 'Pasaje Ejemplo 89' }, fecha: entrega(hoy, 16, cerrados),
              despues: [{ estado: 'Confirmado', total: 80000, notas: 'Acordamos 30 ositos grandes en caja de regalo, con precio especial por cantidad (despacho incluido).' }]
            },
            {
              cliente: { nombre: 'Catalina Ruiz', telefono: '+56 9 0000 1005', instagram: 'cata.prueba' },
              items: [packSV('Caja de 12', 1)],
              entrega: { tipo: 'retiro' }, fecha: haySV ? diaSV : entrega(hoy, 14, cerrados),
              despues: [{ estado: 'Confirmado', pago: 'Pagado' }]
            },
            {
              cliente: { nombre: 'Antonia Pizarro', telefono: '+56 9 0000 1006' },
              items: [{ producto: 'degustacion', cantidad: 2 }],
              entrega: { tipo: 'retiro' }, fecha: entrega(hoy, 20, cerrados),
              despues: [{ estado: 'Cancelado', notas: 'Se le cruzó un viaje; va a pedir para otra fecha.' }]
            }
          ]
        };
      }
    }
  ];

  // ---------- propuestas desde un archivo ----------
  /* Para clientes cuyo contenido (fotos, precios, textos) no debe quedar en este código, que es público: la propuesta
     viaja en un archivo .json que se elige en el Estudio y se lee en el navegador. Se arma con
     herramientas/empaquetar-propuesta.js. Es un kit como los de arriba, pero sin armar(hoy):
     { formato: 'gestia-propuesta', version: 1, titulo, para, resumen, color_principal, color_fondo, logo, portada,
       ajustes, categorias, productos, opciones, paginas, pedidos, imagenes: { 'nombre.jpg': 'data:image/jpeg;base64,…' } }
     logo, portada, productos[].fotos, pedidos[].referencias y las fotos de los bloques de paginas nombran imágenes de
     "imagenes". La fecha de un pedido puede ser 'AAAA-MM-DD' o '+N' (N días desde el día en que se carga, saltando
     los días cerrados). paginas es opcional: sin ella, la página se arma sola con las pestañas de las categorías
     (categorias[].pestana, la forma de antes) y las secciones de texto de ajustes. */
  var ARCHIVO = { formato: 'gestia-propuesta', version: 1, maxMB: 60, maxCategorias: 40, maxProductos: 300, maxImagenes: 1000, maxFotos: 6, maxReferencias: 4, maxPedidos: 30, maxPaginas: 8, maxBloques: 20 };
  var TIPOS_BLOQUE = ['texto', 'texto_foto', 'galeria', 'botones', 'productos', 'destacados', 'preguntas', 'resenas', 'contacto'];

  /** Nombres de las fotos que usan los bloques de unas páginas (texto con foto y galerías). */
  function fotosDePaginas(paginas) {
    var nombres = [];
    (Array.isArray(paginas) ? paginas : []).forEach(function (p) {
      ((p && Array.isArray(p.bloques)) ? p.bloques : []).forEach(function (b) {
        if (!b) return;
        if (b.tipo === 'texto_foto' && b.foto) nombres.push(b.foto);
        if (b.tipo === 'galeria') (Array.isArray(b.fotos) ? b.fotos : []).forEach(function (f) { nombres.push(f && f.foto); });
      });
    });
    return nombres;
  }
  var CAMPOS_PRODUCTO = ['ref', 'cat', 'nombre', 'descripcion', 'precio', 'unidad', 'stock', 'minimo', 'capacidad', 'personalizable', 'conversar',
    'variante_nombre', 'variantes', 'encargo_dias', 'fotos'];
  var FECHA = /^\d{4}-\d{2}-\d{2}$/, RELATIVA = /^\+\d{1,3}$/, COLOR = /^#[0-9a-fA-F]{6}$/;
  var IMAGEN = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/]+={0,2}$/;

  var esObjeto = function (x) { return !!x && typeof x === 'object' && !Array.isArray(x); };
  var hayTexto = function (x) { return typeof x === 'string' && x.trim() !== ''; };
  var tiene = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };

  /** Problemas de una propuesta leída de un archivo (lista vacía = se puede cargar). */
  function validarArchivo(k) {
    if (!esObjeto(k)) return ['El archivo no trae una propuesta.'];
    if (k.formato !== ARCHIVO.formato) return ['Este archivo no es una propuesta de Gestia Studio (le falta "formato": "gestia-propuesta").'];
    if (k.imagenes == null && (k.logo || k.portada || (Array.isArray(k.productos) && k.productos.some(function (p) { return p && Array.isArray(p.fotos) && p.fotos.length; })))) {
      return ['El archivo no trae sus fotos: parece el kit sin empaquetar. Ármalo con node herramientas/empaquetar-propuesta.js <kit.json> y elige el archivo -propuesta.json que queda.'];
    }
    var err = [];
    var lista = function (x) { return Array.isArray(x) ? x : []; };
    if (k.version !== ARCHIVO.version) err.push('La propuesta es de la versión ' + k.version + ' y el Estudio lee la versión ' + ARCHIVO.version + '.');
    if (!hayTexto(k.titulo)) err.push('Falta el título de la propuesta ("titulo").');
    if (!esObjeto(k.ajustes)) err.push('Faltan los ajustes de la tienda ("ajustes").');
    ['color_principal', 'color_fondo'].forEach(function (c) {
      if (k[c] != null && !COLOR.test(String(k[c]))) err.push('El color ' + c + ' debe ser como #2b2b2b.');
    });

    var imgs = esObjeto(k.imagenes) ? k.imagenes : {};
    var nombres = Object.keys(imgs);
    if (nombres.length > ARCHIVO.maxImagenes) err.push('Son demasiadas imágenes (máximo ' + ARCHIVO.maxImagenes + ').');
    nombres.forEach(function (nom) {
      if (typeof imgs[nom] !== 'string' || !IMAGEN.test(imgs[nom])) err.push('La imagen «' + nom + '» no es una foto JPG, PNG o WebP.');
    });
    var foto = function (nom, donde) {
      if (!hayTexto(nom) || !tiene(imgs, nom)) err.push(donde + ': no está la foto «' + nom + '» en el archivo.');
    };
    if (k.logo != null && k.logo !== '') foto(k.logo, 'Logo');
    if (k.portada != null && k.portada !== '') foto(k.portada, 'Portada');

    var cats = {};
    var categorias = lista(k.categorias);
    if (!categorias.length) err.push('La propuesta no trae categorías.');
    if (categorias.length > ARCHIVO.maxCategorias) err.push('Son demasiadas categorías (máximo ' + ARCHIVO.maxCategorias + ').');
    categorias.forEach(function (c, i) {
      var donde = 'Categoría ' + (i + 1);
      if (!esObjeto(c) || !hayTexto(c.nombre)) return err.push(donde + ': le falta el nombre.');
      if (!hayTexto(c.ref)) err.push('Categoría ' + c.nombre + ': le falta "ref" (el nombre corto con que la nombran los productos).');
      else if (tiene(cats, c.ref)) err.push('Hay dos categorías con ref «' + c.ref + '».');
      else cats[c.ref] = true;
      ['desde', 'hasta'].forEach(function (f) {
        if (c[f] && !FECHA.test(String(c[f]))) err.push('Categoría ' + c.nombre + ': «' + f + '» debe ser una fecha AAAA-MM-DD.');
      });
      if (c.descripcion != null && (typeof c.descripcion !== 'string' || c.descripcion.length > 2000)) err.push('Categoría ' + c.nombre + ': la descripción debe ser un texto de hasta 2000 letras.');
      if (c.pestana != null && (typeof c.pestana !== 'string' || c.pestana.length > 30)) err.push('Categoría ' + c.nombre + ': la pestaña debe ser un texto de hasta 30 letras.');
    });

    var prods = {};
    var productos = lista(k.productos);
    if (!productos.length) err.push('La propuesta no trae productos.');
    if (productos.length > ARCHIVO.maxProductos) err.push('Son demasiados productos (máximo ' + ARCHIVO.maxProductos + ').');
    productos.forEach(function (p, i) {
      if (!esObjeto(p) || !hayTexto(p.nombre)) return err.push('Producto ' + (i + 1) + ': le falta el nombre.');
      var donde = p.nombre, ref = p.ref || p.nombre;
      if (tiene(prods, ref)) err.push('Hay dos productos con ref «' + ref + '».');
      prods[ref] = true;
      if (!tiene(cats, p.cat)) err.push(donde + ': su categoría «' + p.cat + '» no está entre las categorías.');
      if (!hayTexto(p.variantes) && !(typeof p.precio === 'number' && p.precio >= 0)) err.push(donde + ': le falta el precio (o sus variantes).');
      if (p.fotos != null && !Array.isArray(p.fotos)) err.push(donde + ': "fotos" debe ser una lista.');
      var fotos = lista(p.fotos);
      if (fotos.length > ARCHIVO.maxFotos) err.push(donde + ': tiene ' + fotos.length + ' fotos (máximo ' + ARCHIVO.maxFotos + ').');
      fotos.forEach(function (f) { foto(f, donde); });
    });

    var campos = {};
    lista(k.opciones).forEach(function (o, i) {
      if (!esObjeto(o) || !hayTexto(o.campo) || !hayTexto(o.opciones)) return err.push('Opción ' + (i + 1) + ': le falta el campo o sus alternativas.');
      campos[o.campo] = true;
      if (!lista(o.productos).length) err.push('Opción ' + o.campo + ': no dice a qué productos se aplica.');
      lista(o.productos).forEach(function (r) { if (!tiene(prods, r)) err.push('Opción ' + o.campo + ': no hay un producto con ref «' + r + '».'); });
    });

    var pedidos = lista(k.pedidos);
    if (pedidos.length > ARCHIVO.maxPedidos) err.push('Son demasiados pedidos de prueba (máximo ' + ARCHIVO.maxPedidos + ').');
    pedidos.forEach(function (p, i) {
      var donde = 'Pedido de prueba ' + (i + 1);
      if (!esObjeto(p) || !esObjeto(p.cliente) || !hayTexto(p.cliente.nombre)) return err.push(donde + ': le falta el nombre del cliente.');
      if (!lista(p.items).length) err.push(donde + ': no tiene productos.');
      lista(p.items).forEach(function (it) {
        if (!esObjeto(it) || !tiene(prods, it.producto)) return err.push(donde + ': no hay un producto con ref «' + (it && it.producto) + '».');
        if (!(it.cantidad >= 1 && Math.floor(it.cantidad) === it.cantidad)) err.push(donde + ': la cantidad de ' + it.producto + ' debe ser un número entero.');
        Object.keys(esObjeto(it.opciones) ? it.opciones : {}).forEach(function (c) { if (!tiene(campos, c)) err.push(donde + ': no hay una opción «' + c + '».'); });
      });
      if (p.fecha && !FECHA.test(String(p.fecha)) && !RELATIVA.test(String(p.fecha))) err.push(donde + ': la fecha debe ser AAAA-MM-DD o +N (días desde hoy).');
      var refs = lista(p.referencias);
      if (refs.length > ARCHIVO.maxReferencias) err.push(donde + ': máximo ' + ARCHIVO.maxReferencias + ' fotos de referencia.');
      refs.forEach(function (f) { foto(f, donde); });
    });

    if (k.paginas != null && !Array.isArray(k.paginas)) err.push('"paginas" debe ser una lista.');
    var paginas = lista(k.paginas), titulos = {};
    if (paginas.length > ARCHIVO.maxPaginas) err.push('Son demasiadas páginas (máximo ' + ARCHIVO.maxPaginas + ').');
    var conProductos = 0;
    paginas.forEach(function (p, i) {
      if (!esObjeto(p) || !hayTexto(p.titulo)) return err.push('Página ' + (i + 1) + ': le falta el título (lo que se ve en el menú).');
      var donde = 'Página ' + p.titulo, t = p.titulo.trim().toLowerCase();
      if (tiene(titulos, t)) err.push('Hay dos páginas que se llaman «' + p.titulo + '».');
      titulos[t] = true;
      var bloques = lista(p.bloques);
      if (bloques.length > ARCHIVO.maxBloques) err.push(donde + ': tiene ' + bloques.length + ' bloques (máximo ' + ARCHIVO.maxBloques + ').');
      bloques.forEach(function (b, j) {
        if (!esObjeto(b) || TIPOS_BLOQUE.indexOf(b.tipo) < 0) return err.push(donde + ', bloque ' + (j + 1) + ': el tipo debe ser uno de ' + TIPOS_BLOQUE.join(', ') + '.');
        if (b.tipo === 'productos') {
          if (!p.oculta) conProductos++;
          lista(b.categorias).forEach(function (r) { if (!tiene(cats, r)) err.push(donde + ': no hay una categoría con ref «' + r + '».'); });
        }
        if (b.tipo === 'destacados') lista(b.productos).forEach(function (r) { if (!tiene(prods, r)) err.push(donde + ': no hay un producto con ref «' + r + '».'); });
      });
      fotosDePaginas([p]).forEach(function (f) { foto(f, donde); });
    });
    if (paginas.length && !conProductos) err.push('Ninguna página tiene un bloque de productos: ahí se hacen los pedidos.');
    return err;
  }

  /**
   * Convierte el texto (o el objeto ya leído) de un archivo de propuesta en una propuesta como las de PROPUESTAS, lista
   * para G.demos.llenarPropuesta. Si tiene problemas, lanza un Error que los lista (e.problemas).
   */
  function desdeArchivo(entrada) {
    var k = entrada;
    if (typeof entrada === 'string') {
      try { k = JSON.parse(entrada); } catch (e) { throw new Error('El archivo no es un JSON válido (' + e.message + ').'); }
    }
    var problemas = validarArchivo(k);
    if (problemas.length) {
      var vistos = problemas.slice(0, 12);
      var e = new Error('La propuesta tiene ' + (problemas.length === 1 ? 'un problema' : problemas.length + ' problemas') + ':\n• ' + vistos.join('\n• ') +
        (problemas.length > vistos.length ? '\n• … y ' + (problemas.length - vistos.length) + ' más.' : ''));
      e.problemas = problemas;
      throw e;
    }
    var imagenes = k.imagenes || {};
    var usadas = {};
    [k.logo, k.portada].forEach(function (f) { if (f) usadas[f] = true; });
    k.productos.forEach(function (p) { (p.fotos || []).forEach(function (f) { usadas[f] = true; }); });
    (k.pedidos || []).forEach(function (p) { (p.referencias || []).forEach(function (f) { usadas[f] = true; }); });
    fotosDePaginas(k.paginas).forEach(function (f) { usadas[f] = true; });
    return {
      clave: 'archivo', archivo: true,
      nombre: k.titulo, para: k.para || '', resumen: k.resumen || '',
      cuenta: { categorias: k.categorias.length, productos: k.productos.length, opciones: (k.opciones || []).length, paginas: (k.paginas || []).length, pedidos: (k.pedidos || []).length, fotos: Object.keys(usadas).length },
      armar: function (hoy) {
        // Copia sin las imágenes (son grandes y no cambian) y solo con lo que el kit usa.
        var c = JSON.parse(JSON.stringify(k, function (clave, v) { return clave === 'imagenes' ? undefined : v; }));
        var ajustes = {};
        Object.keys(c.ajustes).forEach(function (a) { if (!/_id$/.test(a)) ajustes[a] = c.ajustes[a]; });
        var cerrados = Array.isArray(ajustes.dias_cerrados) ? ajustes.dias_cerrados.filter(function (d) { return typeof d === 'number'; }) : [];
        return {
          color_principal: c.color_principal, color_fondo: c.color_fondo, logo: c.logo || '', portada: c.portada || '',
          ajustes: ajustes,
          categorias: c.categorias.map(function (x) { return { ref: x.ref, nombre: x.nombre, descripcion: x.descripcion || '', desde: x.desde || '', hasta: x.hasta || '', pestana: x.pestana || '' }; }),
          productos: c.productos.map(function (p) {
            var d = {};
            CAMPOS_PRODUCTO.forEach(function (x) { if (p[x] !== undefined && p[x] !== null) d[x] = p[x]; });
            return d;
          }),
          opciones: (c.opciones || []).map(function (o) { return { campo: o.campo, opciones: o.opciones, obligatorio: !!o.obligatorio, productos: o.productos }; }),
          paginas: c.paginas || null,
          pedidos: (c.pedidos || []).map(function (p) {
            if (RELATIVA.test(String(p.fecha || ''))) p.fecha = entrega(hoy, Number(String(p.fecha).slice(1)), cerrados);
            return p;
          }),
          imagenes: imagenes
        };
      }
    };
  }

  G.propuestas = {
    lista: PROPUESTAS, archivo: ARCHIVO, validarArchivo: validarArchivo, desdeArchivo: desdeArchivo, fotosDePaginas: fotosDePaginas,
    fechas: { sumarDias: sumarDias, diaSemana: diaSemana, temporada: temporada, diaDeLaMadre: diaDeLaMadre, entrega: entrega }
  };
})();
