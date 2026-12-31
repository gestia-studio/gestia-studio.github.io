/* Propuestas: contenido de muestra para la primera reunión con un cliente nuevo. El Estudio lo carga en su tienda
   (en propuesta y todavía vacía) con "Llenar con una propuesta": estilo, textos, productos con dibujos en su paleta y
   pedidos de prueba. Después, con el cliente, se cambian textos, precios y fotos por los reales. Se carga con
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
      resumen: 'Café y crema, letra redonda · personalizadas que se conversan por chat antes de pagar · San Valentín, Día de la Madre y Navidad programadas · 6 pedidos de prueba',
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
            secciones: [
              { titulo: 'Cómo pedir', texto: 'Pide con al menos 5 días de anticipación.\n\nPara galletas personalizadas (desde 12) cuéntanos tu idea o sube fotos de lo que te gustaría. Te escribimos por Instagram o WhatsApp, vemos juntas si se puede hacer y te mandamos la propuesta con el precio final. Pagas recién cuando estés de acuerdo.' },
              { titulo: 'Temporadas', texto: 'San Valentín, Día de la Madre y Navidad tienen packs especiales que aparecen aquí unas semanas antes. Síguenos en Instagram para no perdértelos.' },
              { titulo: 'Cuidados', texto: 'Guárdalas en un lugar fresco y seco, lejos del sol. En su bolsita sellada se mantienen ricas hasta 3 semanas.' }
            ],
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

  G.propuestas = { lista: PROPUESTAS, fechas: { sumarDias: sumarDias, diaSemana: diaSemana, temporada: temporada, diaDeLaMadre: diaDeLaMadre, entrega: entrega } };
})();
