/* Tiendas de ejemplo para mostrar en reuniones. El Estudio las crea con el motor real (como cualquier negocio, marcadas
   como "demo") y las llena desde aquí: ajustes, categorías, productos, fotos y su página con bloques. Los dibujos están
   en web/demo/ (se generan con herramientas/dibujos-demo.js) y se convierten a JPG en el navegador antes de subirlos.
   Las propuestas que vienen en un archivo traen fotos en vez de dibujos (kit.imagenes): se achican igual que en el panel.

   kit.paginas = las páginas del menú, como las arma el dueño en «Tu página»: [{titulo, bloques: [{tipo, ...}]}]. Los
   bloques nombran categorías y productos por su ref (productos.categorias, destacados.productos) y fotos por su nombre
   (texto_foto.foto, galeria.fotos[].foto); al llenar pasan a los ids reales. Sin paginas, la tienda queda con las
   páginas automáticas (su catálogo y sus secciones de texto). */
(function () {
  var G = window.Gestia = window.Gestia || {};

  var DEMOS = [
    {
      slug: 'ejemplo-huerta', nombre: 'Huerta Clara', rubro: 'Frutas y verduras',
      resumen: 'Estilo clásico · despacho por comuna · entregas miércoles y sábados · pedido mínimo',
      color_principal: '#2f6b3a', color_fondo: '#f5f8f0',
      logo: 'huerta-logo', portada: 'huerta-portada',
      ajustes: {
        estilo: 'clasico', letra: 'sistema',
        bienvenida: 'Frutas y verduras de temporada, directo de pequeños productores de la zona central. Armamos tu pedido el día antes y lo llevamos fresco a tu casa 🥑',
        prefijo_pedido: 'HUE', pedido_minimo: 15000,
        retiro_activo: true, retiro_texto: 'Retiro los sábados en nuestro puesto de la feria (te enviamos la ubicación).',
        despacho_activo: true, despacho_texto: 'Despacho miércoles y sábados, de 10:00 a 14:00.',
        zonas: [{ nombre: 'Ñuñoa', costo: 2500 }, { nombre: 'Providencia', costo: 2500 }, { nombre: 'La Reina', costo: 3000 }, { nombre: 'Macul', costo: 3000 }, { nombre: 'Las Condes', costo: 3500 }],
        pide_fecha: true, anticipacion_dias: 1, horizonte_dias: 21, dias_cerrados: [0, 1, 2, 4, 5],
        banco_texto: 'Tienda de ejemplo: aquí van los datos para transferir.\nBanco de Ejemplo · Cuenta Vista 000-000-000',
        cliente_telefono: 'obligatorio', cliente_instagram: 'no'
      },
      categorias: [
        { ref: 'cajas', nombre: 'Cajas de temporada', descripcion: 'Una caja surtida con lo mejor de la semana.' },
        { ref: 'frescos', nombre: 'Frutas y verduras' },
        { ref: 'despensa', nombre: 'Despensa' }
      ],
      productos: [
        { cat: 'cajas', nombre: 'Caja de la semana', descripcion: 'Frutas y verduras de temporada elegidas por nosotros: paltas, cítricos, tomates, lechuga, fruta de estación y algo de sorpresa.', variante_nombre: 'Tamaño', variantes: 'Mediana (5 kg): 15990, Familiar (8 kg): 22990', fotos: ['huerta-caja'] },
        { cat: 'frescos', nombre: 'Paltas Hass', unidad: 'kg', precio: 5490, descripcion: 'Listas para comer en 2 o 3 días. Si las quieres para el mismo día, avísanos en el comentario.', fotos: ['huerta-paltas'] },
        { cat: 'frescos', nombre: 'Limones', unidad: 'kg', precio: 1990, descripcion: 'Limones de Pica y de la zona central, con harto jugo.', fotos: ['huerta-limones'] },
        { cat: 'frescos', nombre: 'Tomates cherry', unidad: 'bandeja de 500 g', precio: 2490, fotos: ['huerta-tomates'] },
        { cat: 'despensa', nombre: 'Huevos de campo', unidad: 'docena', precio: 4990, stock: 30, descripcion: 'De gallinas libres. Tamaños mezclados.', fotos: ['huerta-huevos'] }
      ],
      opciones: [],
      paginas: [
        { titulo: 'Tienda', bloques: [{ tipo: 'productos', titulo: '', categorias: [], resto: true }] },
        {
          titulo: 'Cómo comprar', bloques: [
            { tipo: 'texto', titulo: 'Cómo comprar', texto: 'Elige tus productos, tu comuna y el día de entrega. Te confirmamos por WhatsApp y pagas por transferencia.\n\nRepartimos los miércoles y sábados entre 10:00 y 14:00.' },
            {
              tipo: 'preguntas', titulo: 'Preguntas frecuentes', items: [
                { pregunta: '¿Hasta cuándo puedo pedir?', respuesta: 'Hasta el día antes de la entrega. Armamos los pedidos en la tarde para llevarlos frescos.' },
                { pregunta: '¿Qué pasa si algo no está bueno ese día?', respuesta: 'Te avisamos antes de salir y lo cambiamos por algo parecido o te lo descontamos del total.' },
                { pregunta: '¿Hay pedido mínimo?', respuesta: 'Sí, de $15.000, para que el despacho valga la pena para todos.' }
              ]
            },
            { tipo: 'contacto', titulo: 'Contacto', horario: 'Despachos miércoles y sábados, de 10:00 a 14:00.\nRetiro los sábados en la feria.', direccion: '', telefono: '', email: '', whatsapp: true, instagram: true, como_llegar: false }
          ]
        },
        {
          titulo: 'Nosotros', bloques: [
            { tipo: 'texto_foto', titulo: 'Nosotros', texto: 'Somos una familia que trabaja hace años con agricultores de Pirque y Paine. Compramos lo justo para cada semana: nada de cámaras de frío ni bodegas.', foto: 'huerta-caja', lado: 'izquierda' },
            {
              tipo: 'galeria', titulo: 'Lo de esta semana', forma: 'grilla', fotos: [
                { foto: 'huerta-paltas', pie: 'Paltas Hass de Pirque' }, { foto: 'huerta-limones', pie: 'Limones con harto jugo' },
                { foto: 'huerta-tomates', pie: 'Tomates cherry' }, { foto: 'huerta-huevos', pie: 'Huevos de gallinas libres' }
              ]
            },
            {
              tipo: 'resenas', titulo: 'Lo que dicen', items: [
                { nombre: 'Carolina', texto: 'Las paltas llegan perfectas y la caja de la semana siempre trae algo rico para probar.', detalle: 'Reseña de ejemplo' },
                { nombre: 'Pablo', texto: 'Puntuales y todo muy fresco. Ya no voy a la feria.', detalle: 'Reseña de ejemplo' }
              ]
            }
          ]
        }
      ]
    },
    {
      slug: 'ejemplo-galletas', nombre: 'Dulce Horno', rubro: 'Galletas decoradas',
      resumen: 'Estilo clásico, letra amigable · cupo de galletas por día · productos personalizados · opción de sabor',
      color_principal: '#c2416b', color_fondo: '#fff7f9',
      logo: 'galletas-logo', portada: 'galletas-portada',
      ajustes: {
        estilo: 'clasico', letra: 'redonda',
        bienvenida: 'Galletas de mantequilla decoradas a mano 🍪 Elige una caja lista o cuéntanos tu idea y la hacemos con tu diseño.',
        prefijo_pedido: 'DUL', pedido_minimo: 0,
        retiro_activo: true, retiro_texto: 'Retiro en Ñuñoa, de lunes a sábado entre 11:00 y 19:00 (te enviamos la dirección).',
        despacho_activo: true, despacho_texto: 'Despachamos en la tarde del día elegido.',
        zonas: [{ nombre: 'Ñuñoa', costo: 3000 }, { nombre: 'Providencia', costo: 3500 }, { nombre: 'Santiago centro', costo: 4000 }, { nombre: 'Las Condes', costo: 4500 }],
        pide_fecha: true, anticipacion_dias: 3, horizonte_dias: 45, dias_cerrados: [0], cupo_diario: 80, cupo_unidad: 'galletas',
        banco_texto: 'Tienda de ejemplo: aquí van los datos para transferir.\nBanco de Ejemplo · Cuenta Vista 000-000-000',
        cliente_telefono: 'obligatorio', cliente_instagram: 'opcional'
      },
      categorias: [
        { ref: 'cajas', nombre: 'Cajas listas' },
        { ref: 'pers', nombre: 'Personalizadas', descripcion: 'Con tu diseño, colores o logo.' }
      ],
      productos: [
        { ref: 'x6', cat: 'cajas', nombre: 'Caja surtida x6', unidad: 'caja de 6', precio: 9900, capacidad: 6, descripcion: 'Seis galletas con diseños surtidos de temporada.', fotos: ['galletas-caja6'] },
        { ref: 'x12', cat: 'cajas', nombre: 'Caja regalo x12', unidad: 'caja de 12', precio: 17900, capacidad: 12, descripcion: 'Doce galletas en caja kraft con cinta. Ideal para regalar.', fotos: ['galletas-caja12', 'galletas-caja6'] },
        { ref: 'pers', cat: 'pers', nombre: 'Galletas con tu diseño', unidad: 'por galleta', precio: 1800, minimo: 12, capacidad: 1, personalizable: true, descripcion: 'Cuéntanos la temática, los colores o el texto. Te enviamos un boceto antes de hornear.', fotos: ['galletas-personalizadas'] },
        { ref: 'evento', cat: 'pers', nombre: 'Pack para eventos', variante_nombre: 'Cantidad', variantes: '24 galletas: 38000, 48 galletas: 72000', capacidad: 24, encargo_dias: 7, stock: 0, descripcion: 'Para cumpleaños, baby shower o matrimonios, con diseños a juego con tu evento. Se hacen a pedido.', fotos: ['galletas-eventos', 'galletas-personalizadas'] }
      ],
      opciones: [
        { campo: 'Sabor de la masa', opciones: 'Vainilla, Chocolate, Limón, Jengibre:500', obligatorio: true, productos: ['x6', 'x12', 'pers', 'evento'] }
      ],
      paginas: [
        { titulo: 'Tienda', bloques: [{ tipo: 'productos', titulo: '', categorias: [], resto: true }] },
        {
          titulo: 'Trabajos', bloques: [
            {
              tipo: 'galeria', titulo: 'Algunos de nuestros trabajos', forma: 'grilla', fotos: [
                { foto: 'galletas-personalizadas', pie: 'Cumpleaños con tu diseño' }, { foto: 'galletas-eventos', pie: 'Mesa para un baby shower' },
                { foto: 'galletas-caja12', pie: 'Caja regalo x12' }, { foto: 'galletas-caja6', pie: 'Caja surtida x6' }
              ]
            },
            {
              tipo: 'resenas', titulo: 'Lo que dicen', items: [
                { nombre: 'Javiera', texto: 'Pedí galletas para el cumpleaños de mi hija y quedaron igual al boceto. ¡Y riquísimas!', detalle: 'Reseña de ejemplo' },
                { nombre: 'Rodrigo', texto: 'La caja regalo llegó impecable, con su cinta y todo. Fue un éxito en la oficina.', detalle: 'Reseña de ejemplo' },
                { nombre: 'Valentina', texto: 'Súper atentos por WhatsApp para ajustar los colores del baby shower.', detalle: 'Reseña de ejemplo' }
              ]
            }
          ]
        },
        {
          titulo: 'Cómo pedir', bloques: [
            { tipo: 'texto', titulo: 'Cómo pedir', texto: 'Pide con al menos 3 días de anticipación. Las galletas personalizadas son desde 12 unidades: cuéntanos el diseño en el pedido y te mandamos un boceto por WhatsApp antes de hornear.' },
            {
              tipo: 'preguntas', titulo: 'Preguntas frecuentes', items: [
                { pregunta: '¿Cuánto duran las galletas?', respuesta: 'Guárdalas en un lugar fresco y seco, lejos del sol. En su bolsa sellada duran hasta 3 semanas.' },
                { pregunta: '¿Pueden llevar el logo de mi empresa?', respuesta: 'Sí. Súbelo o descríbelo en el pedido y te mandamos un boceto antes de hornear.' },
                { pregunta: '¿Tienen opciones sin gluten?', respuesta: 'Por ahora no: en el taller usamos harina de trigo en todo.' }
              ]
            },
            { tipo: 'contacto', titulo: 'Contacto', horario: 'De lunes a sábado, de 11:00 a 19:00.', direccion: '', telefono: '', email: '', whatsapp: true, instagram: true, como_llegar: false }
          ]
        }
      ]
    },
    {
      slug: 'ejemplo-joyas', nombre: 'Taller Brisa', rubro: 'Joyería de autor',
      resumen: 'Estilo editorial, letra elegante · varias fotos · precio por metal o largo · piezas a pedido · envío a todo Chile',
      color_principal: '#6b5b45', color_fondo: '#f7f3ec',
      logo: 'joyas-logo', portada: 'joyas-portada',
      ajustes: {
        estilo: 'editorial', letra: 'serif',
        bienvenida: 'Joyas hechas a mano en plata 925, en un pequeño taller de Santiago.',
        prefijo_pedido: 'BRI', pedido_minimo: 0,
        retiro_activo: true, retiro_texto: 'Retiro en el taller (Providencia), con hora acordada.',
        despacho_activo: true, despacho_texto: 'Enviamos en 2 días hábiles; las piezas a pedido, cuando estén listas.',
        zonas: [{ nombre: 'Santiago (moto)', costo: 3500 }, { nombre: 'Regiones (courier)', costo: 4500 }],
        pide_fecha: false,
        banco_texto: 'Tienda de ejemplo: aquí van los datos para transferir.\nBanco de Ejemplo · Cuenta Vista 000-000-000',
        cliente_telefono: 'obligatorio', cliente_instagram: 'opcional'
      },
      categorias: [
        { ref: 'anillos', nombre: 'Anillos' },
        { ref: 'aros', nombre: 'Aros' },
        { ref: 'collares', nombre: 'Collares y pulseras' }
      ],
      productos: [
        { cat: 'anillos', nombre: 'Anillo Ola', variante_nombre: 'Metal', variantes: 'Plata 925: 38000, Baño de oro: 46000', stock: 3, encargo_dias: 14, descripcion: 'Aro de 4 mm con una ola grabada a mano. Elige tu talla en el comentario del pedido.', fotos: ['joyas-anillo-ola-plata', 'joyas-anillo-ola-oro'] },
        { cat: 'anillos', nombre: 'Anillo Raíz con perla', precio: 52000, stock: 0, encargo_dias: 21, descripcion: 'Baño de oro con textura de raíz y una perla de río. Se hace a tu talla.', fotos: ['joyas-anillo-raiz'] },
        { cat: 'aros', nombre: 'Aros Gota', unidad: 'par', precio: 34000, stock: 5, descripcion: 'Plata 925 pulida, 3 cm de largo. Livianos para todo el día.', fotos: ['joyas-aros-gota'] },
        { cat: 'aros', nombre: 'Aros Luna', unidad: 'par', precio: 36000, stock: 2, encargo_dias: 14, descripcion: 'Medialunas con baño de oro de 18 k.', fotos: ['joyas-aros-luna'] },
        { cat: 'collares', nombre: 'Collar Marea', variante_nombre: 'Largo', variantes: '40 cm, 45 cm, 50 cm: 44000', precio: 42000, stock: 4, descripcion: 'Medalla de plata con olas grabadas, en cadena fina.', fotos: ['joyas-collar-marea'] },
        { cat: 'collares', nombre: 'Pulsera Arena', precio: 29000, stock: 6, descripcion: 'Bolitas de plata con detalles en baño de oro. Elástica, talla única.', fotos: ['joyas-pulsera-arena'] }
      ],
      opciones: [],
      paginas: [
        { titulo: 'Tienda', bloques: [{ tipo: 'productos', titulo: '', categorias: [], resto: true }] },
        {
          titulo: 'Nosotros', bloques: [
            { tipo: 'texto_foto', titulo: 'Nosotros', texto: 'Cada pieza se funde, se lima y se pule a mano, así que ninguna es exactamente igual a otra. Trabajamos con plata 925 y baño de oro de 18 k.', foto: 'joyas-anillo-raiz', lado: 'derecha' },
            {
              tipo: 'galeria', titulo: 'Del taller', forma: 'carrusel', fotos: [
                { foto: 'joyas-anillo-ola-plata', pie: 'Anillo Ola en plata' }, { foto: 'joyas-anillo-ola-oro', pie: 'Anillo Ola con baño de oro' },
                { foto: 'joyas-aros-luna', pie: 'Aros Luna' }, { foto: 'joyas-collar-marea', pie: 'Collar Marea' }, { foto: 'joyas-pulsera-arena', pie: 'Pulsera Arena' }
              ]
            },
            {
              tipo: 'resenas', titulo: 'Lo que dicen', items: [
                { nombre: 'Isidora', texto: 'El anillo Ola es precioso y se nota que está hecho a mano. Lo uso todos los días.', detalle: 'Reseña de ejemplo' },
                { nombre: 'Tomás', texto: 'Lo compré para regalar y llegó en una cajita linda, con una nota escrita a mano.', detalle: 'Reseña de ejemplo' }
              ]
            }
          ]
        },
        {
          titulo: 'Plazos y despacho', bloques: [
            { tipo: 'texto', titulo: 'Plazos y despacho', texto: 'Las piezas con stock salen en 2 días hábiles. Las piezas a pedido demoran lo que dice cada una y te avisamos cuando estén listas.\n\nEnviamos a todo Chile por courier.' },
            {
              tipo: 'preguntas', titulo: 'Preguntas frecuentes', items: [
                { pregunta: '¿Cómo sé mi talla de anillo?', respuesta: 'Mide por dentro un anillo que te quede bien y escríbenos los milímetros en el comentario del pedido. Si tienes dudas, te ayudamos por WhatsApp.' },
                { pregunta: '¿Puedo cambiar una pieza?', respuesta: 'Sí, dentro de 10 días si está sin uso. Las piezas hechas a tu talla no tienen cambio.' },
                { pregunta: '¿La plata se oscurece?', respuesta: 'Con el tiempo un poco: es normal. Un paño suave la deja como nueva.' }
              ]
            }
          ]
        },
        { titulo: 'Cuidados', bloques: [{ tipo: 'texto', titulo: 'Cuidados', texto: 'Guarda tus joyas por separado en su bolsita. Evita el perfume, el cloro y el agua de mar. Para limpiarlas, un paño suave basta.' }] }
      ]
    }
  ];

  /** Convierte un dibujo de web/demo a JPG (base64) del tamaño pedido. */
  function dibujoAJpg(nombre, ancho, alto) {
    return new Promise(function (ok, mal) {
      var img = new Image();
      img.onload = function () {
        var c = document.createElement('canvas');
        c.width = ancho; c.height = alto;
        var x = c.getContext('2d');
        x.fillStyle = '#fff';
        x.fillRect(0, 0, ancho, alto);
        x.drawImage(img, 0, 0, ancho, alto);
        ok({ nombre: nombre + '.jpg', tipo: 'image/jpeg', base64: c.toDataURL('image/jpeg', 0.88).split(',')[1] });
      };
      img.onerror = function () { mal(new Error('No encontré el dibujo ' + nombre + '.')); };
      img.src = 'demo/' + nombre + '.svg';
    });
  }

  /**
   * Una foto que viene dentro de un archivo de propuesta (data URL), achicada como las que sube el dueño en su panel:
   * el lado mayor queda en max px como mucho, sin deformarla ni agrandarla. Los PNG siguen siendo PNG (por si el logo
   * tiene fondo transparente); lo demás queda en JPG.
   */
  function fotoAJpg(nombre, datos, max) {
    return new Promise(function (ok, mal) {
      var img = new Image();
      img.onload = function () {
        var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
        var esc = Math.min(1, max / Math.max(w, h));
        var c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(w * esc));
        c.height = Math.max(1, Math.round(h * esc));
        var x = c.getContext('2d');
        var png = /^data:image\/png/.test(datos);
        if (!png) { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); }
        x.drawImage(img, 0, 0, c.width, c.height);
        var tipo = png ? 'image/png' : 'image/jpeg';
        ok({ nombre: nombre.replace(/\.[^.]+$/, '') + (png ? '.png' : '.jpg'), tipo: tipo, base64: c.toDataURL(tipo, 0.88).split(',')[1] });
      };
      img.onerror = function () { mal(new Error('No pude leer la foto ' + nombre + ' del archivo.')); };
      img.src = datos;
    });
  }

  /**
   * Imagen de un kit: si el kit la trae (propuesta desde un archivo) es una foto y se achica a max px; si no, es un
   * dibujo de web/demo y se dibuja de ancho × alto.
   */
  function imagenDe(kit, nombre, ancho, alto, max) {
    var datos = kit.imagenes && Object.prototype.hasOwnProperty.call(kit.imagenes, nombre) ? kit.imagenes[nombre] : '';
    return datos ? fotoAJpg(nombre, datos, max) : dibujoAJpg(nombre, ancho, alto);
  }

  var cadena = function (lista, fn) { return lista.reduce(function (p, x, i) { return p.then(function () { return fn(x, i); }); }, Promise.resolve()); };

  /**
   * Llena una tienda con un kit: ajustes, logo y portada, categorías, productos con fotos, opciones y su página.
   * panel(accion, datos) llama al motor con la sesión del panel de esa tienda. opc.conLogo === false no toca el logo.
   * Devuelve los ids creados: { categorias: {ref: id}, productos: {ref: id}, opciones: {campo: id} }.
   */
  function llenar(kit, panel, avance, opc) {
    opc = opc || {};
    var ids = { categorias: {}, productos: {}, opciones: {} };
    avance('Ajustes y textos…');
    var a = {};
    Object.keys(kit.ajustes).forEach(function (k) { a[k] = kit.ajustes[k]; });
    a.color_fondo = kit.color_fondo;
    a.color_principal = kit.color_principal;
    return panel('panel.guardarAjustes', a).then(function () {
      avance('Logo y portada…');
      if (opc.conLogo === false || !kit.logo) return null;
      return imagenDe(kit, kit.logo, 600, 600, 600).then(function (img) { return panel('panel.subirLogo', { archivo: img }); });
    }).then(function () {
      if (!kit.portada) return null;
      return imagenDe(kit, kit.portada, 1600, 900, 1800).then(function (img) { return panel('panel.subirPortada', { archivo: img }); });
    }).then(function () {
      return cadena(kit.categorias, function (c, i) {
        avance('Categoría: ' + c.nombre);
        return panel('panel.guardarCatalogo', {
          tipo: 'categoria', datos: { nombre: c.nombre, descripcion: c.descripcion || '', desde: c.desde || '', hasta: c.hasta || '', pestana: c.pestana || '', activa: true, orden: i + 1 }
        }).then(function (r) { ids.categorias[c.ref] = r.id; });
      });
    }).then(function () {
      return cadena(kit.productos, function (p, i) {
        avance('Producto ' + (i + 1) + ' de ' + kit.productos.length + ': ' + p.nombre);
        var d = {};
        Object.keys(p).forEach(function (k) { if (['cat', 'ref', 'fotos'].indexOf(k) < 0) d[k] = p[k]; });
        d.categoria_id = ids.categorias[p.cat] || '';
        d.activo = true;
        d.orden = i + 1;
        if (d.stock == null) d.stock = '';
        return panel('panel.guardarCatalogo', { tipo: 'producto', datos: d }).then(function (r) {
          ids.productos[p.ref || p.nombre] = r.id;
          return cadena(p.fotos || [], function (f, j) {
            avance('Producto ' + (i + 1) + ' de ' + kit.productos.length + ': ' + p.nombre + (p.fotos.length > 1 ? ' (foto ' + (j + 1) + ' de ' + p.fotos.length + ')' : ''));
            return imagenDe(kit, f, 1200, 1200, 1400).then(function (img) { return panel('panel.subirFoto', { id: r.id, agregar: j > 0, archivo: img }); });
          });
        });
      });
    }).then(function () {
      return cadena(kit.opciones, function (o, i) {
        avance('Opción: ' + o.campo);
        return panel('panel.guardarCatalogo', {
          tipo: 'opcion',
          datos: { campo: o.campo, opciones: o.opciones, obligatorio: o.obligatorio, activo: true, orden: i + 1, productos: o.productos.map(function (r) { return ids.productos[r]; }).join(',') }
        }).then(function (r) { ids.opciones[o.campo] = r.id; });
      });
    }).then(function () {
      return publicarPagina(kit, ids, panel, avance);
    }).then(function () { return ids; });
  }

  /** Nombres de las fotos que usan los bloques de unas páginas de kit (texto con foto y galerías), sin repetir. */
  function fotosDePaginas(paginas) {
    var nombres = [];
    (paginas || []).forEach(function (p) {
      ((p && p.bloques) || []).forEach(function (b) {
        if (b.tipo === 'texto_foto' && b.foto) nombres.push(b.foto);
        if (b.tipo === 'galeria') (b.fotos || []).forEach(function (f) { if (f && f.foto) nombres.push(f.foto); });
      });
    });
    return nombres.filter(function (x, i, a) { return a.indexOf(x) === i; });
  }

  /**
   * Publica la página de un kit (kit.paginas) como si el dueño la armara en «Tu página»: sube las fotos de sus bloques,
   * cambia refs y nombres de fotos por los ids reales y publica. Sin kit.paginas no hace nada (páginas automáticas).
   */
  function publicarPagina(kit, ids, panel, avance) {
    if (!kit.paginas || !kit.paginas.length) return Promise.resolve(null);
    var fotos = {}, lista = fotosDePaginas(kit.paginas);
    return cadena(lista, function (nombre, i) {
      avance('Fotos de la página (' + (i + 1) + ' de ' + lista.length + ')…');
      return imagenDe(kit, nombre, 1200, 1200, 1600).then(function (img) { return panel('panel.subirImagenPagina', { archivo: img }); })
        .then(function (r) { fotos[nombre] = r.id; });
    }).then(function () {
      avance('Páginas y bloques…');
      return panel('panel.pagina');
    }).then(function (r) {
      var doc = r.pagina, nb = 0;
      doc.paginas = kit.paginas.map(function (p, i) {
        return {
          id: 'p' + (i + 1), titulo: p.titulo, oculta: !!p.oculta,
          bloques: (p.bloques || []).map(function (b) {
            var o = {};
            Object.keys(b).forEach(function (k) { o[k] = b[k]; });
            o.id = 'b' + (++nb);
            if (b.tipo === 'productos') o.categorias = (b.categorias || []).map(function (ref) { return ids.categorias[ref]; }).filter(Boolean);
            if (b.tipo === 'destacados') o.productos = (b.productos || []).map(function (ref) { return ids.productos[ref]; }).filter(Boolean);
            if (b.tipo === 'texto_foto') o.foto = fotos[b.foto] || '';
            if (b.tipo === 'galeria') o.fotos = (b.fotos || []).map(function (f) { return { id: fotos[f.foto] || '', pie: f.pie || '' }; });
            return o;
          })
        };
      });
      return panel('panel.publicar', { pagina: doc });
    });
  }

  /**
   * Crea y llena una tienda de ejemplo.
   * op = { llamar(accion, datos) → Promise (con la sesión del Estudio), clave, avance(texto) }
   */
  function crear(demo, op) {
    var avance = op.avance || function () { };
    var slug = demo.slug, token = '', vence = '';
    var panel = function (accion, datos) { return G.api(accion, datos, { n: slug, token: token }); };

    avance('Creando la planilla…');
    return op.llamar('estudio.crear', {
      nombre: demo.nombre, slug: slug, plantilla: 'catalogo', clave: op.clave, demo: true,
      dueno_nombre: 'Tienda de ejemplo', color_principal: demo.color_principal, armado: 0, mensualidad: 0,
      notas: 'Tienda de ejemplo (' + demo.rubro + ') creada desde el Estudio para mostrar en reuniones.'
    }).then(function () {
      return op.llamar('estudio.abrirPanel', { slug: slug });
    }).then(function (r) {
      token = r.token;
      vence = r.vence;
      return llenar(demo, panel, avance);
    }).then(function () {
      // Que el panel de la tienda de ejemplo no muestre los "Primeros pasos" como pendientes.
      return panel('panel.guardarAjustes', { enlace_compartido: true });
    }).then(function () {
      avance('Lista ✓');
      return { slug: slug, token: token, vence: vence };
    });
  }

  /**
   * Hace los pedidos de prueba de un kit como los haría un cliente desde la página (con sus fotos de referencia) y
   * después les cambia el estado desde el panel. Si uno no resulta, sigue con los demás y lo cuenta en avisos.
   * Cada pedido: { cliente, items: [{producto (ref), cantidad, variante, opciones: {campo: valor}, descripcion}],
   *   entrega: {tipo, zona, direccion}, fecha, contacto, comentario, referencias: [dibujo], despues: [cambios] }
   */
  function pedidosDePrueba(kit, ids, slug, panel, avance) {
    var hechos = [], avisos = [], lista = kit.pedidos || [];
    return cadena(lista, function (p, i) {
      avance('Pedido de prueba ' + (i + 1) + ' de ' + lista.length + ': ' + p.cliente.nombre);
      var id = '';
      return Promise.all((p.referencias || []).map(function (f) { return imagenDe(kit, f, 1000, 1000, 1600); })).then(function (refs) {
        return G.api('publico.pedir', {
          items: p.items.map(function (it) {
            var op = {};
            Object.keys(it.opciones || {}).forEach(function (campo) { op[ids.opciones[campo]] = it.opciones[campo]; });
            return { producto: ids.productos[it.producto], cantidad: it.cantidad, variante: it.variante || '', opciones: op, descripcion: it.descripcion || '' };
          }),
          entrega: p.entrega, fecha: p.fecha, comentario: p.comentario || '', contacto: p.contacto || '',
          cliente: { nombre: p.cliente.nombre, telefono: p.cliente.telefono || '', instagram: p.cliente.instagram || '' },
          archivos: { referencias: refs }
        }, { n: slug });
      }).then(function (r) {
        id = r.pedido.id;
        hechos.push(id);
        return cadena(p.despues || [], function (cambios) { return panel('panel.guardarPedido', { id: id, cambios: cambios }); });
      }).catch(function (e) {
        avisos.push((id ? 'Pedido de prueba ' + id + ' (' + p.cliente.nombre + '), al cambiarle el estado: ' : 'No pude hacer el pedido de prueba de ' + p.cliente.nombre + ': ') + e.message);
      });
    }).then(function () { return { pedidos: hechos, avisos: avisos }; });
  }

  /**
   * "Llenar con una propuesta" del Estudio: carga un kit de propuestas.js (o una propuesta leída de un archivo con
   * G.propuestas.desdeArchivo) en una tienda en propuesta que todavía no tiene productos ni pedidos, y le hace sus
   * pedidos de prueba. n = la tienda (como la lista el Estudio).
   * op = { llamar(accion, datos) → Promise (con la sesión del Estudio), avance(texto) }.
   * La tienda mantiene su nombre, WhatsApp e Instagram; el logo solo se pone si todavía no tiene uno.
   */
  function llenarPropuesta(prop, n, op) {
    var avance = op.avance || function () { };
    var slug = n.slug, token = '', vence = '', kit, hoy = '', empezo = false;
    var panel = function (accion, datos) { return G.api(accion, datos || {}, { n: slug, token: token }); };
    if (n.etapa !== 'propuesta') return Promise.reject(new Error(n.nombre + ' no está en propuesta: los pedidos de prueba solo van en tiendas en propuesta.'));
    avance('Revisando la tienda…');
    return op.llamar('estudio.abrirPanel', { slug: slug }).then(function (r) {
      token = r.token;
      vence = r.vence;
      return panel('panel.inicio');
    }).then(function (r) {
      if (r.negocio.plantilla !== 'catalogo') throw new Error('Las propuestas son para tiendas con la plantilla Catálogo.');
      if (r.catalogo.productos.length || r.catalogo.categorias.length || r.pedidos.length) {
        throw new Error(n.nombre + ' ya tiene productos o pedidos. La propuesta solo se carga en una tienda vacía.');
      }
      hoy = r.hoy;
      kit = prop.armar(hoy);
      empezo = true;
      return llenar(kit, panel, avance, { conLogo: !r.ajustes.logo });
    }).then(function (ids) {
      return pedidosDePrueba(kit, ids, slug, panel, avance);
    }).then(function (r) {
      avance('Lista ✓');
      var programadas = kit.categorias.filter(function (c) { return c.desde && c.desde > hoy; }).length;
      return { productos: kit.productos.length, categorias: kit.categorias.length, programadas: programadas, pedidos: r.pedidos, avisos: r.avisos, token: token, vence: vence };
    }).catch(function (e) {
      if (empezo) e.message += ' Lo que alcancé a cargar quedó en la tienda: revísalo en su panel antes de intentar de nuevo.';
      throw e;
    });
  }

  G.demos = { lista: DEMOS, crear: crear, llenar: llenar, pedidosDePrueba: pedidosDePrueba, llenarPropuesta: llenarPropuesta, dibujoAJpg: dibujoAJpg, fotoAJpg: fotoAJpg, fotosDePaginas: fotosDePaginas };
})();
