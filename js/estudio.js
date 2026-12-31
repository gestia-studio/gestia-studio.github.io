/* Estudio: la consola de Gestia Studio para crear y administrar negocios. */
(function () {
  var G = window.Gestia, $ = G.$, esc = G.esc;
  var CLAVE = 'estudio';
  var D = { negocios: [], plantillas: {}, resumen: {} };
  var COLORES = ['#b4532a', '#c2410c', '#be123c', '#a21caf', '#6d28d9', '#1d4ed8', '#0f766e', '#15803d', '#4d7c0f', '#1f2937'];
  var PALABRAS = ['galleta', 'palta', 'limon', 'canela', 'menta', 'cereza', 'mango', 'vainilla', 'nuez', 'miel', 'cacao',
    'frutilla', 'durazno', 'almendra', 'coco', 'pera', 'kiwi', 'maqui'];

  function token() { return G.sesion.leer(CLAVE); }
  function llamar(accion, datos) { return G.api(accion, datos, { token: token() }); }

  function vista(cual) {
    ['cargando', 'vistaConfigurar', 'vistaAcceso', 'vistaEstudio', 'errorGeneral'].forEach(function (id) { G.mostrar(id, id === cual); });
  }

  function manejar(e) {
    if (e.codigo === 'sesion') { G.sesion.borrar(CLAVE); G.modal.cerrar(); return arrancar(); }
    G.toast(e.message, 'error');
  }

  function slugDe(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '');
  }

  function claveNueva() {
    var n = new Uint32Array(2);
    crypto.getRandomValues(n);
    return PALABRAS[n[0] % PALABRAS.length] + '-' + String(1000 + (n[1] % 9000));
  }

  function mensajeDueno(n, clave) {
    var hola = n.dueno_nombre ? '¡Hola ' + n.dueno_nombre.split(' ')[0] + '!' : '¡Hola!';
    var lineas = [hola + ' Tu página de ' + n.nombre + ' ya está lista 🎉', '',
      '👉 Página para tus clientes: ' + G.urlPublica(n.slug),
      '🔐 Tu panel: ' + G.urlPanel(n.slug)];
    if (clave) lineas.push('Tu clave: ' + clave);
    lineas.push('', 'Guarda este mensaje. Cualquier duda, me escribes.', '— Gestia Studio');
    return lineas.join('\n');
  }

  // ---------- arranque ----------
  function arrancar() {
    vista('cargando');
    if (token()) return cargar();
    G.api('estudio.estado').then(function (r) {
      vista(r.configurado ? 'vistaAcceso' : 'vistaConfigurar');
      (r.configurado ? $('accClave') : $('cfgCodigo')).focus();
    }).catch(function (e) { $('errorTexto').textContent = e.message; vista('errorGeneral'); });
  }

  $('formConfigurar').onsubmit = function (ev) {
    ev.preventDefault();
    G.mostrar('cfgError', false);
    if ($('cfgClave').value !== $('cfgClave2').value) {
      $('cfgError').textContent = 'Las claves no coinciden.';
      return G.mostrar('cfgError', true);
    }
    var listo = G.ocupado($('btnConfigurar'), 'Creando…');
    G.api('estudio.configurar', { codigo: $('cfgCodigo').value, clave: $('cfgClave').value }).then(function (r) {
      listo();
      G.sesion.guardar(CLAVE, r.token, r.vence);
      G.toast('Clave creada ✓');
      cargar();
    }).catch(function (e) {
      listo();
      $('cfgError').textContent = e.message;
      G.mostrar('cfgError', true);
    });
  };

  $('formAcceso').onsubmit = function (ev) {
    ev.preventDefault();
    G.mostrar('accError', false);
    var listo = G.ocupado($('btnEntrar'), 'Entrando…');
    G.api('estudio.entrar', { clave: $('accClave').value }).then(function (r) {
      listo();
      $('accClave').value = '';
      G.sesion.guardar(CLAVE, r.token, r.vence);
      cargar();
    }).catch(function (e) {
      listo();
      $('accError').textContent = e.message;
      G.mostrar('accError', true);
    });
  };

  $('btnSalir').onclick = function () {
    var t = token();
    G.sesion.borrar(CLAVE);
    if (t) G.api('estudio.salir', {}, { token: t }).catch(function () { });
    arrancar();
  };

  // ---------- lista ----------
  function cargar() {
    vista('cargando');
    llamar('estudio.negocios').then(function (r) {
      D = r;
      pintar();
      vista('vistaEstudio');
    }).catch(manejar);
  }

  function recargar() {
    return llamar('estudio.negocios').then(function (r) { D = r; pintar(); }).catch(manejar);
  }

  function pintar() {
    var r = D.resumen;
    $('kpis').innerHTML = [
      { n: r.activos, t: 'Negocios activos' },
      { n: r.pausados, t: 'Pausados' },
      { n: G.clp(r.mensual), t: 'Mensualidades activas' }
    ].concat(r.propuestas ? [{ n: r.propuestas, t: 'En propuesta' }] : []).concat(r.ejemplos ? [{ n: r.ejemplos, t: r.ejemplos === 1 ? 'Tienda de ejemplo' : 'Tiendas de ejemplo' }] : []).map(function (k) { return '<div class="kpi"><b>' + esc(k.n) + '</b><span>' + esc(k.t) + '</span></div>'; }).join('');
    pintarLista();
  }

  function pintarLista() {
    var q = slugDe($('buscar').value).replace(/-/g, ' ');
    var est = $('filtroEstado').value;
    var lista = D.negocios.filter(function (n) {
      if (est === 'pausado' ? n.estado !== 'pausado' : est && n.etapa !== est) return false;
      if (!q) return true;
      return slugDe([n.nombre, n.slug, n.dueno_nombre, n.dueno_email].join(' ')).replace(/-/g, ' ').indexOf(q) >= 0;
    });
    if (!D.negocios.length) {
      $('lista').innerHTML = '<div class="vacio card"><h2>Aún no tienes negocios</h2><p>Crea el primero con <b>+ Nuevo negocio</b>.</p></div>';
      return;
    }
    $('lista').innerHTML = lista.length ? lista.map(function (n) {
      return '<button class="negocio-fila" data-slug="' + esc(n.slug) + '">' +
        '<div><div class="nf-titulo">' + esc(n.nombre) + ' ' + chipEstado(n.estado) + ' <span class="chip marca">' + esc(n.plantilla_nombre) + '</span>' + chipEtapa(n, false) + '</div>' +
        '<div class="nf-meta">/' + esc(n.slug) + (n.dueno_nombre ? ' · ' + esc(n.dueno_nombre) : '') + '</div></div>' +
        '<div class="nf-der">' + (n.etapa === 'ejemplo' ? '<b>Para mostrar</b>' : n.etapa === 'propuesta' ? '<b>En propuesta</b>' : '<b>' + G.clp(n.mensualidad) + '</b>/mes') + '<br>' +
        (n.ultimo_ingreso ? 'Entró ' + esc(G.fechaCorta(n.ultimo_ingreso)) : 'Aún no entra al panel') + '</div>' +
        '</button>';
    }).join('') : '<div class="vacio">Nada coincide con la búsqueda.</div>';
  }

  /** Ejemplo y Propuesta siempre; Oficial solo en la ficha (en la lista es lo normal). */
  function chipEtapa(n, conOficial) {
    if (n.etapa === 'ejemplo') return ' <span class="chip azul">Ejemplo</span>';
    if (n.etapa === 'propuesta') return ' <span class="chip propuesta">Propuesta</span>';
    return conOficial ? ' <span class="chip ok">Oficial</span>' : '';
  }

  function chipEstado(e) {
    return e === 'activo' ? '<span class="chip ok">Activo</span>' : '<span class="chip aviso">Pausado</span>';
  }

  $('buscar').oninput = pintarLista;
  $('filtroEstado').onchange = pintarLista;
  $('lista').onclick = function (e) {
    var b = e.target.closest('[data-slug]');
    if (b) abrirDetalle(b.getAttribute('data-slug'));
  };

  // ---------- tiendas de ejemplo ----------
  /** Crea las tiendas de ejemplo de demos.js (con el motor real) para mostrarlas en reuniones. */
  $('btnDemos').onclick = function () {
    var lista = G.demos.lista;
    G.modal.abrir(
      '<h2>Tiendas de ejemplo</h2>' +
      '<p class="muted">Tiendas inventadas, llenas de productos y textos, para mostrar en reuniones cómo puede quedar cada negocio. No cuentan como clientes y después de cada reunión puedes borrar sus pedidos de prueba (Restablecer demo).</p>' +
      '<div class="demos-lista">' + lista.map(function (d) {
        var ya = buscarNegocio(d.slug);
        return '<label class="demo-op' + (ya ? ' ya' : '') + '">' +
          '<input type="checkbox" value="' + esc(d.slug) + '"' + (ya ? ' disabled' : ' checked') + '>' +
          '<img src="demo/' + esc(d.portada) + '.svg" alt="">' +
          '<span><b>' + esc(d.nombre) + '</b> <small class="muted">' + esc(d.rubro) + '</small><small>' + esc(d.resumen) + '</small>' +
          (ya ? '<small class="ok-txt">Ya está creada · <a href="' + esc(G.urlPublica(d.slug)) + '" target="_blank" rel="noopener">ver página ↗</a></small>' : '') +
          '<small class="demo-avance" id="av-' + esc(d.slug) + '"></small></span></label>';
      }).join('') + '</div>' +
      '<p class="muted chico">Cada tienda tarda alrededor de un minuto: crea su planilla y sube sus dibujos.</p>' +
      '<div id="demosError" class="alerta error oculto"></div>' +
      '<div class="acciones"><button class="btn" id="btnCrearDemos">Crear las marcadas</button></div>'
    );
    var boton = $('btnCrearDemos');
    if (!lista.some(function (d) { return !buscarNegocio(d.slug); })) boton.disabled = true;
    boton.onclick = function () {
      var elegidas = Array.prototype.slice.call(document.querySelectorAll('.demo-op input:checked')).map(function (i) { return i.value; });
      if (!elegidas.length) return G.toast('Marca al menos una', 'error');
      var clave = claveNueva(), hechas = [];
      var listo = G.ocupado(boton, 'Creando…');
      document.querySelectorAll('.demo-op input').forEach(function (i) { i.disabled = true; });
      G.mostrar('demosError', false);
      elegidas.reduce(function (p, slug) {
        return p.then(function () {
          var d = lista.filter(function (x) { return x.slug === slug; })[0];
          var av = $('av-' + slug);
          return G.demos.crear(d, { llamar: llamar, clave: clave, avance: function (t) { av.textContent = t; } }).then(function (r) {
            G.sesion.guardar('panel:' + slug, r.token, r.vence);
            hechas.push(d);
          });
        });
      }, Promise.resolve()).then(function () {
        listo();
        recargar();
        mostrarDemosCreadas(hechas, clave);
      }).catch(function (e) {
        listo();
        recargar();
        if (e.codigo === 'sesion') return manejar(e);
        $('demosError').innerHTML = esc(e.message) + (hechas.length ? '<br>Alcancé a crear: ' + esc(hechas.map(function (d) { return d.nombre; }).join(', ')) + '. Clave de sus paneles: <b>' + esc(clave) + '</b>' : '') +
          '<br><small>Si una quedó a medias, ábrela en la lista y bórrala desde su planilla, o créala de nuevo con otro nombre.</small>';
        G.mostrar('demosError', true);
      });
    };
  };

  function mostrarDemosCreadas(hechas, clave) {
    G.modal.abrir(
      '<div class="centro" style="font-size:2.2rem">✨</div><h2 class="centro">Tiendas de ejemplo listas</h2>' +
      '<p class="muted centro">La clave de sus paneles es <b>' + esc(clave) + '</b> (anótala: no se vuelve a mostrar; puedes cambiarla en el detalle de cada una).</p>' +
      '<div class="demos-lista">' + hechas.map(function (d) {
        return '<div class="demo-op"><img src="demo/' + esc(d.portada) + '.svg" alt=""><span><b>' + esc(d.nombre) + '</b><small>' + esc(d.rubro) + '</small>' +
          '<small><a href="' + esc(G.urlPublica(d.slug)) + '" target="_blank" rel="noopener">Ver página ↗</a> · <a href="' + esc(G.urlPanel(d.slug)) + '" target="_blank" rel="noopener">Abrir panel ↗</a></small></span></div>';
      }).join('') + '</div>' +
      '<div class="acciones"><button class="btn" id="btnCopiarClaveDemo">Copiar clave</button></div>'
    );
    $('btnCopiarClaveDemo').onclick = function () { G.copiar(clave, 'Clave copiada ✓'); };
  }

  // ---------- nuevo negocio ----------
  $('btnNuevo').onclick = function () { formNegocio(null); };

  /** Lo que se copia al duplicar (lo mismo que hace el motor: L_configParaCopiar y Copiar.gs). */
  function copiaInfoHtml(origen) {
    return '<div class="alerta info copia-info"><b>Se copia:</b> catálogo con sus fotos, portada, colores, estilo, letras, su página publicada (páginas y bloques, con sus fotos), entregas y mensajes.' +
      '<br><b>No se copia:</b> nombre, WhatsApp, Instagram, logo, pedidos, fechas bloqueadas ni cambios de su página sin publicar' +
      (origen.demo ? '.' : ', ni sus datos para transferir, sus enlaces ni el correo, teléfono y dirección de su contacto (son de otro cliente).') + '</div>';
  }

  /** Formulario de tienda nueva. Con origen, duplica esa tienda: su plantilla, sus colores y su contenido. */
  function formNegocio(origen) {
    var plantillas = Object.keys(D.plantillas).map(function (k) {
      var p = D.plantillas[k];
      return '<label class="plantilla-op' + (p.disponible ? '' : ' no') + '"><input type="radio" name="plantilla" value="' + k + '"' +
        (p.disponible ? (k === 'catalogo' ? ' checked' : '') : ' disabled') + '><span><b>' + esc(p.nombre) +
        (p.disponible ? '' : ' · pronto') + '</b><small>' + esc(p.descripcion) + '</small></span></label>';
    }).join('');
    var colores = COLORES.map(function (c, i) {
      return '<button type="button" class="muestra' + (i === 0 ? ' sel' : '') + '" data-c="' + c + '" style="background:' + c + '"></button>';
    }).join('') + '<input type="color" id="nColor" value="' + COLORES[0] + '">';

    G.modal.abrir(
      '<h2>' + (origen ? 'Duplicar ' + esc(origen.nombre) : 'Nuevo negocio') + '</h2>' + (origen ? copiaInfoHtml(origen) : '') + '<form id="formNuevo">' +
      '<label class="campo"><span>Nombre del negocio</span><input type="text" id="nNombre" maxlength="80" required placeholder="Ej: Uñas Carla"></label>' +
      '<label class="campo"><span>Dirección de su página</span><div class="con-prefijo"><span>…/?n=</span><input type="text" id="nSlug" maxlength="40" required></div><small id="nSlugAyuda">Se arma sola con el nombre. Letras sin tilde, números y guiones.</small></label>' +
      (origen ? '' : '<span class="etiqueta">Plantilla</span><div class="plantillas" style="margin-top:.4em">' + plantillas + '</div>') +
      '<hr class="separador"><h3>Dueño</h3>' +
      '<div class="dos"><label class="campo"><span>Nombre</span><input type="text" id="nDueno" maxlength="80"></label>' +
      '<label class="campo"><span>Teléfono</span><input type="tel" id="nTelefono" placeholder="+56 9 …"><small>Para mandarle sus accesos por WhatsApp.</small></label></div>' +
      '<label class="campo"><span>Correo (opcional)</span><input type="email" id="nEmail" placeholder="para compartirle su planilla"></label>' +
      '<label class="campo"><span>Clave de su panel</span><div class="enlace-caja"><input type="text" id="nClave" minlength="6" required autocomplete="off"><button type="button" class="btn sec chico" id="nOtraClave">Otra</button></div><small>Se la mandas junto con el enlace. Después solo se puede cambiar, no ver.</small></label>' +
      '<hr class="separador"><h3>Página</h3>' +
      '<div class="dos"><label class="campo"><span>WhatsApp del negocio</span><input type="tel" id="nWhatsapp" placeholder="+56 9 …"><small>Si es el mismo del dueño, déjalo igual.</small></label>' +
      '<label class="campo"><span>Instagram</span><input type="text" id="nInstagram" placeholder="@negocio" autocapitalize="none"></label></div>' +
      (origen ? '' : '<div class="campo"><span class="etiqueta">Color principal</span><div class="colores" id="nColores">' + colores + '</div></div>') +
      '<hr class="separador"><label class="interruptor" style="margin-bottom:1em"><input type="checkbox" id="nDemo"><span>Tienda de ejemplo<br><small class="muted">Para mostrar en reuniones: no cuenta como cliente y puedes borrar sus pedidos de prueba.</small></span></label>' +
      '<div id="nCobro"><h3>Cobro</h3>' +
      '<div class="dos"><label class="campo"><span>Armado (CLP)</span><input type="number" id="nArmado" min="0" step="1000" placeholder="90000"></label>' +
      '<label class="campo"><span>Mensualidad (CLP)</span><input type="number" id="nMensualidad" min="0" step="500" placeholder="12000"></label></div>' +
      '<p class="muted chico" style="margin-top:-.4em">Nace en <b>propuesta</b>: puedes llenarla y hacerle pedidos de prueba. Empieza a contar cuando la lances como oficial.</p></div>' +
      '<label class="campo"><span>Notas</span><textarea id="nNotas" rows="2" maxlength="1000" placeholder="Solo las ves tú"></textarea></label>' +
      '<div id="nError" class="alerta error oculto"></div>' +
      '<div class="acciones" style="justify-content:flex-end"><button type="button" class="btn sec" id="nCancelar">Cancelar</button><button class="btn" id="nCrear">' + (origen ? 'Crear la copia' : 'Crear negocio') + '</button></div>' +
      '</form>'
    );

    var slugTocado = false, color = COLORES[0];
    $('nDemo').onchange = function () { G.mostrar('nCobro', !this.checked); };
    $('nClave').value = claveNueva();
    $('nOtraClave').onclick = function () { $('nClave').value = claveNueva(); };
    $('nNombre').oninput = function () { if (!slugTocado) $('nSlug').value = slugDe(this.value); };
    $('nSlug').oninput = function () { slugTocado = true; };
    $('nSlug').onblur = function () { this.value = slugDe(this.value); };
    $('nTelefono').onchange = function () { if (!$('nWhatsapp').value) $('nWhatsapp').value = this.value; };
    $('nCancelar').onclick = G.modal.cerrar;
    if (!origen) {
      $('nColores').querySelectorAll('.muestra').forEach(function (b) {
        b.onclick = function () {
          color = b.getAttribute('data-c');
          $('nColor').value = color;
          $('nColores').querySelectorAll('.muestra').forEach(function (x) { x.classList.toggle('sel', x === b); });
        };
      });
      $('nColor').oninput = function () {
        color = this.value;
        $('nColores').querySelectorAll('.muestra').forEach(function (x) { x.classList.remove('sel'); });
      };
    }

    $('formNuevo').onsubmit = function (ev) {
      ev.preventDefault();
      G.mostrar('nError', false);
      var p = document.querySelector('input[name=plantilla]:checked');
      var datos = {
        nombre: $('nNombre').value, slug: slugDe($('nSlug').value), plantilla: origen ? origen.plantilla : p ? p.value : '',
        dueno_nombre: $('nDueno').value, dueno_telefono: $('nTelefono').value, dueno_email: $('nEmail').value,
        clave: $('nClave').value, whatsapp: $('nWhatsapp').value, instagram: $('nInstagram').value,
        color_principal: color, armado: $('nArmado').value, mensualidad: $('nMensualidad').value, notas: $('nNotas').value,
        demo: $('nDemo').checked
      };
      if (datos.demo) { datos.armado = 0; datos.mensualidad = 0; }
      if (origen) { datos.origen = origen.slug; delete datos.color_principal; }
      var listo = G.ocupado($('nCrear'), origen ? 'Copiando catálogo y fotos… (puede tardar un minuto)' : 'Creando… (unos segundos)');
      llamar(origen ? 'estudio.duplicar' : 'estudio.crear', datos).then(function (r) {
        listo();
        mostrarCreado(r.negocio, datos.clave, r.avisos, recargar());
      }).catch(function (e) {
        listo();
        if (e.codigo === 'sesion') return manejar(e);
        $('nError').textContent = e.message;
        G.mostrar('nError', true);
      });
    };
  }

  /** cargado: la recarga de la lista (Ver negocio espera a que la tienda nueva esté en ella). */
  function mostrarCreado(n, clave, avisos, cargado) {
    var msg = mensajeDueno(n, clave);
    G.modal.abrir(
      '<div class="centro" style="font-size:2.2rem">🎉</div><h2 class="centro">' + esc(n.nombre) + ' está listo</h2>' +
      (avisos && avisos.length ? '<div class="alerta aviso">' + avisos.map(esc).join('<br>') + '</div>' : '') +
      '<p class="muted centro">Mándale este mensaje al dueño. La clave no se vuelve a mostrar.</p>' +
      '<div class="mensaje-dueno" id="msgDueno">' + esc(msg) + '</div>' +
      '<div class="acciones" style="margin-top:12px">' +
      '<button class="btn" id="btnCopiarMsg">Copiar mensaje</button>' +
      (n.dueno_telefono ? '<a class="btn wa" target="_blank" rel="noopener" href="' + esc(G.waLink(n.dueno_telefono, msg)) + '">Enviar por WhatsApp</a>' : '') +
      '<button class="btn sec" id="btnVerDetalle">Ver negocio</button></div>'
    );
    $('btnCopiarMsg').onclick = function () { G.copiar(msg, 'Mensaje copiado ✓'); };
    $('btnVerDetalle').onclick = function () {
      var listo = G.ocupado($('btnVerDetalle'), 'Abriendo…');
      (cargado || Promise.resolve()).then(function () { listo(); abrirDetalle(n.slug); });
    };
  }

  /** Propuesta → oficial: confirma el cobro y, si quiere, borra antes los pedidos de prueba. No hay vuelta atrás. */
  function lanzar(n) {
    var cat = n.plantilla === 'catalogo';
    G.modal.abrir(
      '<h2>Lanzar ' + esc(n.nombre) + ' como oficial</h2>' +
      '<p>Desde ahora cuenta como cliente en tus mensualidades y <b>sus pedidos ya no se pueden borrar</b>. No hay vuelta atrás.</p>' +
      '<form id="formLanzar">' +
      (cat ? '<label class="interruptor" style="margin:.4em 0 1em"><input type="checkbox" id="lBorrar" checked><span>Borrar los pedidos de prueba antes de lanzar<br><small class="muted">Recomendado. La numeración de los pedidos vuelve a partir en 0001.</small></span></label>' : '') +
      '<div class="dos"><label class="campo"><span>Armado (CLP)</span><input type="number" id="lArmado" min="0" step="1000" value="' + esc(n.armado || '') + '"></label>' +
      '<label class="campo"><span>Mensualidad (CLP)</span><input type="number" id="lMensualidad" min="0" step="500" value="' + esc(n.mensualidad || '') + '"></label></div>' +
      '<div id="lError" class="alerta error oculto"></div>' +
      '<div class="acciones" style="justify-content:flex-end"><button type="button" class="btn sec" id="lVolver">Volver</button><button class="btn" id="lLanzar">Lanzar como oficial</button></div></form>', true);
    $('lVolver').onclick = function () { abrirDetalle(n.slug); };
    $('formLanzar').onsubmit = function (ev) {
      ev.preventDefault();
      G.mostrar('lError', false);
      var listo = G.ocupado($('lLanzar'), 'Lanzando…');
      llamar('estudio.lanzar', {
        slug: n.slug, borrar_pruebas: cat && $('lBorrar').checked,
        cambios: { armado: $('lArmado').value, mensualidad: $('lMensualidad').value }
      }).then(function (r) {
        listo();
        G.toast(n.nombre + ' ya es oficial ✓' + (r.borrados ? ' (' + r.borrados + (r.borrados === 1 ? ' pedido de prueba borrado)' : ' pedidos de prueba borrados)') : ''));
        return recargar().then(function () { abrirDetalle(n.slug); });
      }).catch(function (e) {
        listo();
        if (e.codigo === 'sesion') return manejar(e);
        $('lError').textContent = e.message;
        G.mostrar('lError', true);
      });
    };
  }

  /** Copia el catálogo, fotos, estilo y página de otra tienda a n, que debe estar vacía (recién creada). */
  function copiarDe(n) {
    var otras = D.negocios.filter(function (x) { return x.slug !== n.slug && x.plantilla === n.plantilla; });
    if (!otras.length) return G.toast('No hay otra tienda con la plantilla ' + n.plantilla_nombre + ' para copiar.', 'error');
    G.modal.abrir(
      '<h2>Copiar contenido a ' + esc(n.nombre) + '</h2>' +
      '<p class="muted">Sirve para armar una propuesta partiendo de una tienda de ejemplo. Solo funciona si ' + esc(n.nombre) + ' todavía no tiene productos ni pedidos.</p>' +
      '<form id="formCopiar"><span class="etiqueta">Copiar desde</span><div class="demos-lista copiar-lista">' + otras.map(function (x, i) {
        return '<label class="copiar-op"><input type="radio" name="origen" value="' + esc(x.slug) + '"' + (i === 0 ? ' checked' : '') + '><span><b>' + esc(x.nombre) + '</b>' +
          chipEtapa(x, false) + '<small class="muted">…/?n=' + esc(x.slug) + '</small></span></label>';
      }).join('') + '</div>' +
      '<div id="cInfo"></div>' +
      '<p class="muted chico">' + esc(n.nombre) + ' mantiene su nombre, WhatsApp, Instagram y logo. La portada se reemplaza por la copiada.</p>' +
      '<div id="cError" class="alerta error oculto"></div>' +
      '<div class="acciones" style="justify-content:flex-end"><button type="button" class="btn sec" id="cVolver">Volver</button><button class="btn" id="cCopiar">Copiar</button></div></form>', true);
    var elegida = function () { var r = document.querySelector('input[name=origen]:checked'); return buscarNegocio(r ? r.value : ''); };
    var pintarInfo = function () { var o = elegida(); $('cInfo').innerHTML = o ? copiaInfoHtml(o) : ''; };
    document.querySelectorAll('input[name=origen]').forEach(function (r) { r.onchange = pintarInfo; });
    pintarInfo();
    $('cVolver').onclick = function () { abrirDetalle(n.slug); };
    $('formCopiar').onsubmit = function (ev) {
      ev.preventDefault();
      var o = elegida();
      if (!o) return;
      G.mostrar('cError', false);
      var listo = G.ocupado($('cCopiar'), 'Copiando catálogo y fotos… (puede tardar un minuto)');
      llamar('estudio.copiarContenido', { origen: o.slug, destino: n.slug }).then(function (r) {
        listo();
        var c = r.copia;
        G.modal.abrir('<div class="centro" style="font-size:2.2rem">✓</div><h2 class="centro">Listo</h2>' +
          '<p class="centro">' + esc(n.nombre) + ' ahora tiene ' + c.productos + (c.productos === 1 ? ' producto' : ' productos') + ', ' + c.categorias + (c.categorias === 1 ? ' categoría' : ' categorías') + (c.paginas ? ', ' + c.paginas + (c.paginas === 1 ? ' página' : ' páginas') : '') + ' y ' + c.fotos + (c.fotos === 1 ? ' foto' : ' fotos') + ' copiadas de ' + esc(o.nombre) + '.</p>' +
          (r.avisos.length ? '<div class="alerta aviso">' + r.avisos.map(esc).join('<br>') + '</div>' : '') +
          '<p class="muted centro">Ahora entra a su panel para cambiar textos, precios y fotos.</p>' +
          '<div class="acciones" style="justify-content:center"><a class="btn sec" target="_blank" rel="noopener" href="' + esc(G.urlPublica(n.slug)) + '">Ver página ↗</a><button class="btn" id="cFicha">Volver a la ficha</button></div>', true);
        $('cFicha').onclick = function () { abrirDetalle(n.slug); };
      }).catch(function (e) {
        listo();
        if (e.codigo === 'sesion') return manejar(e);
        $('cError').textContent = e.message;
        G.mostrar('cError', true);
      });
    };
  }

  /**
   * Carga una propuesta (estilo, textos, productos y pedidos de prueba) en una tienda en propuesta vacía: una de
   * propuestas.js o una que viene en un archivo del computador (para clientes cuyo contenido no va en el código).
   */
  function llenarConPropuesta(n) {
    var lista = G.propuestas.lista;
    var deArchivo = null;
    G.modal.abrir(
      '<h2>Llenar ' + esc(n.nombre) + ' con una propuesta</h2>' +
      '<p class="muted">Para la primera reunión: la tienda queda armada con contenido de muestra y algunos pedidos de prueba, y después la ajustan juntos con sus fotos, textos y precios. Solo funciona si ' + esc(n.nombre) + ' todavía no tiene productos ni pedidos.</p>' +
      '<form id="formPropuesta"><div class="demos-lista copiar-lista">' + lista.map(function (p, i) {
        return '<label class="copiar-op"><input type="radio" name="propuesta" value="' + esc(p.clave) + '"' + (i === 0 ? ' checked' : '') + '><span><b>' + esc(p.nombre) + '</b>' +
          (p.para ? '<small class="muted">Pensada para ' + esc(p.para) + '</small>' : '') + '<small class="muted">' + esc(p.resumen) + '</small></span></label>';
      }).join('') +
      '<label class="copiar-op"><input type="radio" name="propuesta" value="archivo"><span><b>Desde un archivo de mi computador…</b>' +
      '<small class="muted">Para un cliente cuyas fotos, precios y textos no deben quedar en el código de Gestia, que es público. El archivo (.json) se arma con herramientas/empaquetar-propuesta.js y se lee aquí, en tu navegador.</small></span></label>' +
      '</div>' +
      '<div id="pArchivoCaja" class="oculto"><label class="campo"><span>Archivo de la propuesta (.json)</span><input type="file" id="pArchivo" accept=".json,application/json"></label>' +
      '<p id="pArchivoInfo" class="muted chico"></p></div>' +
      '<p class="muted chico">' + esc(n.nombre) + ' mantiene su nombre, WhatsApp e Instagram (y su logo, si ya tiene uno). Cambian el estilo, los colores, los textos y la portada. Los pedidos de prueba se borran con «Borrar pedidos de prueba» o al lanzarla como oficial.</p>' +
      '<p id="pAvance" class="muted centro oculto"></p>' +
      '<div id="pError" class="alerta error oculto" style="white-space:pre-line"></div>' +
      '<div class="acciones" style="justify-content:flex-end"><button type="button" class="btn sec" id="pVolver">Volver</button><button class="btn" id="pLlenar">Llenar</button></div></form>', true);
    $('pVolver').onclick = function () { abrirDetalle(n.slug); };
    var error = function (texto) { $('pError').textContent = texto; G.mostrar('pError', true); };
    Array.prototype.forEach.call(document.querySelectorAll('input[name=propuesta]'), function (r) {
      r.onchange = function () { G.mostrar('pArchivoCaja', r.value === 'archivo' && r.checked); G.mostrar('pError', false); };
    });
    $('pArchivo').onchange = function () {
      var f = this.files && this.files[0], max = G.propuestas.archivo.maxMB;
      deArchivo = null;
      G.mostrar('pError', false);
      $('pArchivoInfo').textContent = '';
      if (!f) return;
      if (f.size > max * 1024 * 1024) return error('El archivo pesa ' + Math.round(f.size / 1048576) + ' MB y el máximo es ' + max + ' MB.');
      $('pArchivoInfo').textContent = 'Leyendo ' + f.name + '…';
      var fr = new FileReader();
      fr.onload = function () {
        try { deArchivo = G.propuestas.desdeArchivo(String(fr.result)); } catch (e) { $('pArchivoInfo').textContent = ''; return error(e.message); }
        var c = deArchivo.cuenta;
        $('pArchivoInfo').innerHTML = '✓ <b>' + esc(deArchivo.nombre) + '</b>' + (deArchivo.para ? ' · pensada para ' + esc(deArchivo.para) : '') + '<br>' +
          c.productos + ' productos en ' + c.categorias + ' categorías · ' + c.fotos + ' fotos · ' + c.pedidos + (c.pedidos === 1 ? ' pedido de prueba' : ' pedidos de prueba') +
          (deArchivo.resumen ? '<br>' + esc(deArchivo.resumen) : '');
      };
      fr.onerror = function () { $('pArchivoInfo').textContent = ''; error('No pude leer el archivo.'); };
      fr.readAsText(f);
    };
    $('formPropuesta').onsubmit = function (ev) {
      ev.preventDefault();
      var r = document.querySelector('input[name=propuesta]:checked');
      var prop = r && r.value === 'archivo' ? deArchivo : lista.filter(function (p) { return r && p.clave === r.value; })[0];
      if (!prop) return r && r.value === 'archivo' ? error('Elige el archivo de la propuesta.') : null;
      G.mostrar('pError', false);
      G.mostrar('pAvance', true);
      $('pVolver').disabled = true;
      var listo = G.ocupado($('pLlenar'), 'Llenando… (puede tardar un par de minutos)');
      G.demos.llenarPropuesta(prop, n, { llamar: llamar, avance: function (t) { $('pAvance').textContent = t; } }).then(function (res) {
        listo();
        G.sesion.guardar('panel:' + n.slug, res.token, res.vence);
        G.modal.abrir('<div class="centro" style="font-size:2.2rem">✓</div><h2 class="centro">Propuesta lista</h2>' +
          '<p class="centro">' + esc(n.nombre) + ' ahora tiene ' + res.productos + ' productos en ' + res.categorias + ' categorías y ' + res.pedidos.length + (res.pedidos.length === 1 ? ' pedido de prueba.' : ' pedidos de prueba.') + '</p>' +
          (res.avisos.length ? '<div class="alerta aviso">' + res.avisos.map(esc).join('<br>') + '</div>' : '') +
          (res.programadas ? '<p class="muted centro">Las temporadas que todavía no empiezan quedan programadas: se ven en su panel y aparecen solas en la página.</p>' : '') +
          '<div class="acciones" style="justify-content:center"><a class="btn sec" target="_blank" rel="noopener" href="' + esc(G.urlPublica(n.slug)) + '">Ver página ↗</a>' +
          '<a class="btn sec" target="_blank" rel="noopener" href="' + esc(G.urlPanel(n.slug)) + '">Ver su panel ↗</a><button class="btn" id="pFicha">Volver a la ficha</button></div>', true);
        $('pFicha').onclick = function () { abrirDetalle(n.slug); };
      }).catch(function (e) {
        listo();
        $('pVolver').disabled = false;
        G.mostrar('pAvance', false);
        if (e.codigo === 'sesion') return manejar(e);
        error(e.message);
      });
    };
  }

  // ---------- detalle de un negocio ----------
  /** Trae catálogo, pedidos y ajustes desde la planilla del sistema de las galletas (solo la lee). */
  function importar(n, urlAntes) {
    G.modal.abrir('<h2>Importar desde el sistema de las galletas</h2>' +
      '<p class="muted">Trae a <b>' + esc(n.nombre) + '</b> los ajustes, temporadas, productos (con sus fotos), opciones y pedidos de la planilla "Galletera – Pedidos". La planilla de origen no se cambia.</p>' +
      '<ol class="pasos-lista"><li>En Drive, comparte la planilla y la carpeta de fotos con la <b>cuenta de Gestia Studio</b> (la del motor) como <b>lector</b>.</li>' +
      '<li>Pega aquí el enlace de la planilla y presiona Revisar: verás lo que se traería, sin guardar nada.</li>' +
      '<li>Si está bien, importa. Puedes repetirlo más adelante (por ejemplo, el día del cambio) mientras no entren pedidos por la página nueva.</li></ol>' +
      '<form id="formImportar"><label class="campo"><span>Enlace de la planilla</span><input type="url" id="iUrl" placeholder="https://docs.google.com/spreadsheets/d/…" required value="' + esc(urlAntes || '') + '"></label>' +
      '<div id="iError" class="alerta error oculto"></div>' +
      '<div class="acciones" style="justify-content:flex-end"><button type="button" class="btn sec" id="iVolver">Volver</button><button class="btn" id="iRevisar">Revisar</button></div></form>');
    $('iVolver').onclick = function () { abrirDetalle(n.slug); };
    $('formImportar').onsubmit = function (ev) {
      ev.preventDefault();
      G.mostrar('iError', false);
      var url = $('iUrl').value;
      var listo = G.ocupado($('iRevisar'), 'Revisando…');
      llamar('estudio.importar', { slug: n.slug, url: url, probar: true }).then(function (r) {
        listo();
        revisarImportacion(n, url, r);
      }).catch(function (e) {
        listo();
        if (e.codigo === 'sesion') return manejar(e);
        $('iError').textContent = e.message;
        G.mostrar('iError', true);
      });
    };
  }

  function revisarImportacion(n, url, r) {
    var s = r.resumen, x = r.muestra, dest = r.destino;
    var lista = x.productos.slice(0, 8).join(', ') + (x.productos.length > 8 ? ' y ' + (x.productos.length - 8) + ' más' : '');
    var pedidos = s.pedidos + (s.pedidos === 1 ? ' pedido' : ' pedidos') +
      (s.pedidos ? ' (' + x.por_atender + ' por atender' + (x.primer_pedido ? '; del ' + G.fechaLarga(x.primer_pedido) + ' al ' + G.fechaLarga(x.ultimo_pedido) : '') + ')' : '');
    var accion = '';
    if (!dest.con_datos) accion = '<button class="btn" id="iImportar">Importar</button>';
    else if (dest.reemplazable) accion = '<button class="btn peligro" id="iImportar">Reemplazar e importar</button>';
    G.modal.abrir('<h2>Revisar antes de importar</h2>' +
      '<p>De la planilla <b>' + esc(x.planilla) + '</b> se traerá a <b>' + esc(n.nombre) + '</b>:</p>' +
      '<dl class="datos-lista"><dt>Productos</dt><dd><b>' + s.productos + '</b>' + (lista ? ': ' + esc(lista) : '') + '</dd>' +
      '<dt>Fotos</dt><dd>' + s.fotos + ' de ' + x.fotos_total + ' se pueden copiar</dd>' +
      '<dt>Categorías</dt><dd>' + s.categorias + ' (las temporadas)</dd>' +
      '<dt>Opciones</dt><dd>' + s.opciones + '</dd>' +
      '<dt>Pedidos</dt><dd>' + esc(pedidos) + '</dd></dl>' +
      (r.avisos.length ? '<div class="alerta aviso"><ul>' + r.avisos.map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ul></div>' : '') +
      (dest.con_datos && dest.reemplazable ? '<div class="alerta aviso">Este negocio ya tiene una importación anterior. Se borra (catálogo, pedidos y ajustes que venían de la planilla) y se trae todo de nuevo. Lo que hayas cambiado en Gestia después se pierde.</div>' : '') +
      (dest.con_datos && !dest.reemplazable ? '<div class="alerta error">' + esc(dest.motivo) + '</div>' : '') +
      '<div id="iError" class="alerta error oculto"></div>' +
      '<div class="acciones" style="justify-content:flex-end"><button type="button" class="btn sec" id="iVolver">Volver</button>' + accion + '</div>');
    $('iVolver').onclick = function () { importar(n, url); };
    if (!$('iImportar')) return;
    $('iImportar').onclick = function () {
      if (dest.con_datos && !confirm('¿Borrar la importación anterior de ' + n.nombre + ' y traer todo de nuevo desde la planilla?')) return;
      G.mostrar('iError', false);
      var listo = G.ocupado($('iImportar'), 'Importando… (puede tardar un minuto)');
      llamar('estudio.importar', { slug: n.slug, url: url, reemplazar: dest.con_datos }).then(function (res) {
        listo();
        var t = res.resumen;
        G.modal.abrir('<h2>Listo ✓</h2><p>Se importaron <b>' + t.productos + '</b> productos, <b>' + t.categorias + '</b> categorías, <b>' + t.opciones +
          '</b> opciones y <b>' + t.pedidos + '</b> pedidos (' + t.fotos + ' fotos copiadas)' + (res.reemplazo ? ', en lugar de la importación anterior' : '') + '.</p>' +
          (res.avisos.length ? '<div class="alerta aviso"><ul>' + res.avisos.map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ul></div>' : '') +
          '<p class="muted">Revisa el catálogo y los ajustes desde "Entrar a su panel". Los comprobantes antiguos quedan como enlaces a su Drive original.</p>' +
          '<div class="acciones" style="justify-content:flex-end"><button class="btn" id="iFin">Volver al negocio</button></div>');
        $('iFin').onclick = function () { recargar().then(function () { abrirDetalle(n.slug); }); };
      }).catch(function (e) {
        listo();
        if (e.codigo === 'sesion') return manejar(e);
        $('iError').textContent = e.message;
        G.mostrar('iError', true);
      });
    };
  }

  function buscarNegocio(slug) { return D.negocios.filter(function (x) { return x.slug === slug; })[0]; }

  function abrirDetalle(slug) {
    var n = buscarNegocio(slug);
    if (!n) return G.toast('No encontré ese negocio', 'error');
    var url = G.urlPublica(n.slug), panel = G.urlPanel(n.slug);
    var qr = G.qr(url, 5);
    G.modal.abrir(
      '<h2 style="display:flex;gap:.5em;align-items:center;flex-wrap:wrap;padding-right:40px">' + esc(n.nombre) + ' ' + chipEstado(n.estado) + ' <span class="chip marca">' + esc(n.plantilla_nombre) + '</span>' + chipEtapa(n, true) + '</h2>' +
      (n.etapa === 'ejemplo' && n.plantilla === 'catalogo' ? '<div class="alerta aviso etapa-caja"><span>Tienda de ejemplo. Después de cada reunión puedes borrar los pedidos de prueba.</span><button class="btn chico" id="dRestablecer">Restablecer demo</button></div>' : '') +
      (n.etapa === 'propuesta' ? '<div class="alerta info etapa-caja"><span><b>En propuesta.</b> Sus pedidos son de prueba y puedes borrarlos. Cuando esté lista, lánzala como oficial: desde ahí cuenta como cliente y sus pedidos ya no se borran.</span>' +
        '<span class="acciones">' + (n.plantilla === 'catalogo' ? '<button class="btn sec chico" id="dRestablecer">Borrar pedidos de prueba</button>' : '') + '<button class="btn chico" id="dLanzar">Lanzar como oficial</button></span></div>' : '') +
      '<p class="muted">Creado ' + esc(G.fechaCorta(n.creado)) + ' · ' + (n.ultimo_ingreso ? 'último ingreso del dueño ' + esc(G.fechaCorta(n.ultimo_ingreso)) : 'el dueño aún no entra al panel') + '</p>' +
      '<div class="detalle-enlaces"><div>' +
      '<span class="etiqueta">Página para sus clientes</span><div class="enlace-caja" style="margin:.35em 0 .8em"><input type="text" readonly value="' + esc(url) + '"><button class="btn chico" data-copiar="' + esc(url) + '">Copiar</button></div>' +
      '<span class="etiqueta">Panel del dueño</span><div class="enlace-caja" style="margin:.35em 0 .8em"><input type="text" readonly value="' + esc(panel) + '"><button class="btn chico" data-copiar="' + esc(panel) + '">Copiar</button></div>' +
      '</div><div class="qr-caja"><img class="qr" src="' + qr + '" alt="QR"><div class="centro"><a class="chico" href="' + qr + '" download="qr-' + esc(n.slug) + '.gif">Descargar QR</a></div></div></div>' +
      '<div class="acciones" style="margin-bottom:6px">' +
      '<a class="btn sec chico" href="' + esc(url) + '" target="_blank" rel="noopener">Ver página ↗</a>' +
      '<button class="btn sec chico" id="dSoporte">Entrar a su panel ↗</button>' +
      '<a class="btn sec chico" href="' + esc(n.planilla) + '" target="_blank" rel="noopener">Planilla ↗</a>' +
      '<a class="btn sec chico" href="' + esc(n.carpeta) + '" target="_blank" rel="noopener">Carpeta ↗</a>' +
      '</div>' +
      '<div class="acciones">' +
      '<button class="btn sec chico" id="dClave">Cambiar clave del dueño</button>' +
      '<button class="btn sec chico" id="dMensaje">Mensaje con accesos</button>' +
      (n.dueno_email ? '<button class="btn sec chico" id="dCompartir">Compartir planilla (lectura)</button>' : '') +
      (n.plantilla === 'catalogo' && !n.demo ? '<button class="btn sec chico" id="dImportar">Importar desde galletas</button>' : '') +
      '<button class="btn sec chico" id="dDuplicar">Duplicar como tienda nueva</button>' +
      '<button class="btn sec chico" id="dCopiarDe">Copiar contenido de otra tienda</button>' +
      (n.etapa === 'propuesta' && n.plantilla === 'catalogo' ? '<button class="btn sec chico" id="dPropuesta">Llenar con una propuesta</button>' : '') +
      (n.estado === 'activo' ? '<button class="btn peligro chico" id="dPausar">Pausar</button>' : '<button class="btn chico" id="dPausar">Reactivar</button>') +
      '</div>' +
      '<hr class="separador"><h3>Dueño y cobro</h3><form id="formEditar">' +
      '<div class="dos"><label class="campo"><span>Dueño</span><input type="text" id="eDueno" maxlength="80" value="' + esc(n.dueno_nombre) + '"></label>' +
      '<label class="campo"><span>Teléfono</span><input type="tel" id="eTelefono" value="' + esc(n.dueno_telefono ? '+' + n.dueno_telefono : '') + '"></label></div>' +
      '<label class="campo"><span>Correo</span><input type="email" id="eEmail" value="' + esc(n.dueno_email) + '"></label>' +
      '<div class="dos"><label class="campo"><span>Armado (CLP)</span><input type="number" id="eArmado" min="0" step="1000" value="' + esc(n.armado || '') + '"></label>' +
      '<label class="campo"><span>Mensualidad (CLP)</span><input type="number" id="eMensualidad" min="0" step="500" value="' + esc(n.mensualidad || '') + '"></label></div>' +
      '<label class="campo"><span>Notas</span><textarea id="eNotas" rows="2" maxlength="1000">' + esc(n.notas) + '</textarea></label>' +
      '<div id="eError" class="alerta error oculto"></div>' +
      '<div class="acciones" style="justify-content:flex-end"><button class="btn" id="eGuardar">Guardar</button></div></form>'
    );

    document.querySelectorAll('#modalCuerpo [data-copiar]').forEach(function (b) {
      b.onclick = function () { G.copiar(b.getAttribute('data-copiar'), 'Enlace copiado ✓'); };
    });

    $('dSoporte').onclick = function () {
      var ventana = window.open('about:blank', '_blank'); // se abre ya, para que el navegador no la bloquee
      llamar('estudio.abrirPanel', { slug: n.slug }).then(function (r) {
        G.sesion.guardar('panel:' + n.slug, r.token, r.vence);
        if (ventana) ventana.location = panel; else location.href = panel;
      }).catch(function (e) { if (ventana) ventana.close(); manejar(e); });
    };

    $('dClave').onclick = function () { cambiarClaveDueno(n); };
    $('dMensaje').onclick = function () {
      var msg = mensajeDueno(n, '');
      G.modal.abrir('<h2>Mensaje con accesos</h2><p class="muted">Sin la clave (no se puede ver). Si la perdió, usa "Cambiar clave del dueño".</p><div class="mensaje-dueno">' + esc(msg) + '</div>' +
        '<div class="acciones" style="margin-top:12px"><button class="btn" id="btnCopiarMsg">Copiar</button>' +
        (n.dueno_telefono ? '<a class="btn wa" target="_blank" rel="noopener" href="' + esc(G.waLink(n.dueno_telefono, msg)) + '">Enviar por WhatsApp</a>' : '') +
        '<button class="btn sec" id="btnVolver">Volver</button></div>');
      $('btnCopiarMsg').onclick = function () { G.copiar(msg, 'Mensaje copiado ✓'); };
      $('btnVolver').onclick = function () { abrirDetalle(n.slug); };
    };

    if ($('dCompartir')) {
      $('dCompartir').onclick = function () {
        if (!confirm('¿Dar acceso de solo lectura a la planilla de ' + n.nombre + ' a ' + n.dueno_email + '?')) return;
        var listo = G.ocupado(this, 'Compartiendo…');
        llamar('estudio.compartir', { slug: n.slug }).then(function (r) {
          listo();
          G.toast('Planilla compartida con ' + r.email);
        }).catch(function (e) { listo(); manejar(e); });
      };
    }

    if ($('dImportar')) $('dImportar').onclick = function () { importar(n); };
    $('dDuplicar').onclick = function () { formNegocio(n); };
    $('dCopiarDe').onclick = function () { copiarDe(n); };
    if ($('dPropuesta')) $('dPropuesta').onclick = function () { llenarConPropuesta(n); };

    if ($('dLanzar')) $('dLanzar').onclick = function () { lanzar(n); };
    if ($('dRestablecer')) $('dRestablecer').onclick = function () {
      if (!confirm('¿Borrar todos los pedidos de prueba de ' + n.nombre + '? El catálogo y los ajustes quedan igual y el stock vuelve a como estaba' + (n.etapa === 'ejemplo' ? '; la página queda abierta.' : '.'))) return;
      var listo = G.ocupado(this, 'Borrando…');
      llamar('estudio.restablecerDemo', { slug: n.slug }).then(function (r) {
        listo();
        G.toast(r.borrados ? 'Listo ✓ ' + r.borrados + (r.borrados === 1 ? ' pedido de prueba borrado' : ' pedidos de prueba borrados') : 'No había pedidos de prueba');
      }).catch(function (e) { listo(); manejar(e); });
    };

    $('dPausar').onclick = function () {
      var pausar = n.estado === 'activo';
      if (pausar && !confirm('¿Pausar ' + n.nombre + '? Su página dirá "no disponible" y el dueño no podrá entrar al panel hasta que lo reactives.')) return;
      var listo = G.ocupado(this, pausar ? 'Pausando…' : 'Reactivando…');
      llamar('estudio.actualizar', { slug: n.slug, cambios: { estado: pausar ? 'pausado' : 'activo' } }).then(function () {
        listo();
        G.toast(pausar ? 'Negocio pausado' : 'Negocio reactivado ✓');
        return recargar();
      }).then(function () { abrirDetalle(n.slug); }).catch(function (e) { listo(); manejar(e); });
    };

    $('formEditar').onsubmit = function (ev) {
      ev.preventDefault();
      G.mostrar('eError', false);
      var cambios = {
        dueno_nombre: $('eDueno').value, dueno_telefono: $('eTelefono').value, dueno_email: $('eEmail').value,
        armado: $('eArmado').value, mensualidad: $('eMensualidad').value, notas: $('eNotas').value
      };
      var listo = G.ocupado($('eGuardar'), 'Guardando…');
      llamar('estudio.actualizar', { slug: n.slug, cambios: cambios }).then(function () {
        listo();
        G.toast('Guardado ✓');
        return recargar();
      }).then(function () { abrirDetalle(n.slug); }).catch(function (e) {
        listo();
        if (e.codigo === 'validacion') { $('eError').textContent = e.message; G.mostrar('eError', true); }
        else manejar(e);
      });
    };
  }

  function cambiarClaveDueno(n) {
    var clave = claveNueva();
    G.modal.abrir(
      '<h2>Nueva clave para ' + esc(n.nombre) + '</h2>' +
      '<p class="muted">Se cierran las sesiones abiertas del dueño; tendrá que entrar con la nueva.</p>' +
      '<label class="campo"><span>Clave nueva</span><div class="enlace-caja"><input type="text" id="cNueva" value="' + esc(clave) + '" minlength="6" autocomplete="off"><button type="button" class="btn sec chico" id="cOtra">Otra</button></div></label>' +
      '<div id="cError" class="alerta error oculto"></div>' +
      '<div class="acciones" style="justify-content:flex-end"><button class="btn sec" id="cVolver">Volver</button><button class="btn" id="cGuardar">Cambiar clave</button></div>'
    );
    $('cOtra').onclick = function () { $('cNueva').value = claveNueva(); };
    $('cVolver').onclick = function () { abrirDetalle(n.slug); };
    $('cGuardar').onclick = function () {
      var nueva = $('cNueva').value;
      var listo = G.ocupado(this, 'Cambiando…');
      llamar('estudio.cambiarClave', { slug: n.slug, clave: nueva }).then(function () {
        listo();
        var msg = mensajeDueno(n, nueva);
        G.modal.abrir('<h2>Clave cambiada ✓</h2><p class="muted">Mándale sus accesos nuevos.</p><div class="mensaje-dueno">' + esc(msg) + '</div>' +
          '<div class="acciones" style="margin-top:12px"><button class="btn" id="btnCopiarMsg">Copiar mensaje</button>' +
          (n.dueno_telefono ? '<a class="btn wa" target="_blank" rel="noopener" href="' + esc(G.waLink(n.dueno_telefono, msg)) + '">Enviar por WhatsApp</a>' : '') +
          '<button class="btn sec" id="btnVolver">Volver</button></div>');
        $('btnCopiarMsg').onclick = function () { G.copiar(msg, 'Mensaje copiado ✓'); };
        $('btnVolver').onclick = function () { abrirDetalle(n.slug); };
      }).catch(function (e) {
        listo();
        if (e.codigo === 'validacion') { $('cError').textContent = e.message; G.mostrar('cError', true); }
        else manejar(e);
      });
    };
  }

  // ---------- mi clave ----------
  $('btnMiClave').onclick = function () {
    G.modal.abrir(
      '<h2>Cambiar mi clave del Estudio</h2><form id="formMiClave">' +
      '<label class="campo"><span>Clave actual</span><input type="password" id="mActual" autocomplete="current-password" required></label>' +
      '<label class="campo"><span>Clave nueva</span><input type="password" id="mNueva" autocomplete="new-password" minlength="6" required></label>' +
      '<label class="campo"><span>Repite la nueva</span><input type="password" id="mNueva2" autocomplete="new-password" required></label>' +
      '<div id="mError" class="alerta error oculto"></div>' +
      '<div class="acciones" style="justify-content:flex-end"><button class="btn" id="mGuardar">Cambiar</button></div></form>'
    );
    $('formMiClave').onsubmit = function (ev) {
      ev.preventDefault();
      G.mostrar('mError', false);
      if ($('mNueva').value !== $('mNueva2').value) { $('mError').textContent = 'Las claves nuevas no coinciden.'; return G.mostrar('mError', true); }
      var listo = G.ocupado($('mGuardar'), 'Cambiando…');
      llamar('estudio.miClave', { actual: $('mActual').value, nueva: $('mNueva').value }).then(function (r) {
        listo();
        G.sesion.guardar(CLAVE, r.token, r.vence);
        G.modal.cerrar();
        G.toast('Clave cambiada ✓');
      }).catch(function (e) {
        listo();
        if (e.codigo === 'sesion') return manejar(e);
        $('mError').textContent = e.message;
        G.mostrar('mError', true);
      });
    };
  };

  arrancar();
})();
