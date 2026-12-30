/* Cliente del motor: Gestia.api('accion', datos, {n, token}) → Promise con la respuesta (o error con .codigo). */
(function () {
  var G = window.Gestia = window.Gestia || {};

  function error(mensaje, codigo, detalle, errores) {
    var e = new Error(mensaje);
    e.codigo = codigo || '';
    if (detalle) e.detalle = detalle;
    e.errores = errores || [];
    return e;
  }

  G.api = function (accion, datos, extra) {
    extra = extra || {};
    var url = window.GESTIA_API;
    if (!url) return Promise.reject(error('Falta configurar la dirección del motor (js/config.js).', 'config'));
    var pet = { accion: accion, datos: datos || {} };
    if (extra.n) pet.n = extra.n;
    if (extra.token) pet.token = extra.token;
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // sin consulta previa de CORS
      body: JSON.stringify(pet)
    }).catch(function () {
      throw error('No hay conexión. Revisa tu internet e intenta de nuevo.', 'red');
    }).then(function (r) {
      if (!r.ok) throw error('El servidor no respondió bien (' + r.status + '). Intenta de nuevo.', 'http');
      return r.json().catch(function () { throw error('Respuesta inesperada del servidor.', 'formato'); });
    }).then(function (j) {
      if (!j.ok) {
        if (j.detalle) console.warn('Detalle del error:', j.detalle);
        throw error(j.error || 'Algo falló.', j.codigo, j.detalle, j.errores);
      }
      return j;
    });
  };
})();
