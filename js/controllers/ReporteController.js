/* Controladores del Dashboard (inicio) y de Reportes gerenciales. */
window.SIGTA = window.SIGTA || {};

SIGTA.DashboardController = class DashboardController extends SIGTA.Controller {
  index() {
    this.setTitle('Inicio');
    const V = this.V, e = V.esc, db = this.db, rol = this.auth.rol, me = this.auth.user.id_empleado;
    const programadas = db.table('citas').where((c) => c.estado === 'Programada').sort((a, b) => a.fecha_hora.localeCompare(b.fecha_hora));
    const abiertas = db.table('ordenes').where((o) => o.estado !== 'Finalizada' && (rol !== 'Mecánico' || o.id_mecanico === me));
    const pendFact = db.table('ordenes').count((o) => o.estado === 'Finalizada' && !db.table('facturas').first((f) => f.id_orden === o.id));
    const bajos = db.table('repuestos').count((r) => r.existencia <= r.stock_minimo);
    const ventas = db.table('facturas').all().reduce((s, f) => s + f.total, 0);
    const kpis = rol === 'Mecánico'
      ? [['Mis órdenes pendientes', abiertas.length, '#/ordenes'], ['Finalizadas por mí', db.table('ordenes').count((o) => o.id_mecanico === me && o.estado === 'Finalizada'), '#/ordenes'], ['Repuestos bajo mínimo', bajos, '#/repuestos', 'warn']]
      : [['Citas programadas', programadas.length, '#/citas'], ['Órdenes abiertas', abiertas.length, '#/ordenes'], ['Pendientes de facturar', pendFact, '#/facturas'],
        rol === 'Administrador' ? ['Total facturado', V.money(ventas), '#/reportes'] : ['Facturas emitidas', db.table('facturas').count(), '#/facturas']];
    const lista = rol === 'Mecánico'
      ? `<h3>Mis órdenes asignadas</h3>${V.table(['Orden', 'Vehículo', 'Estado', ''], abiertas.map((o) => [`#${o.id}`, this.vehiculoTexto(o.id_vehiculo), V.badge(o.estado), `<a class="link" href="#/ordenes/${o.id}">Abrir</a>`]), 'No tiene órdenes pendientes. ¡Buen trabajo!')}`
      : `<h3>Próximas citas</h3>${V.table(['Fecha', 'Vehículo', 'Motivo'], programadas.slice(0, 6).map((c) => [SIGTA.Utils.fmtDate(c.fecha_hora), this.vehiculoTexto(c.id_vehiculo), e(c.motivo)]), 'No hay citas programadas.')}`;
    this.el.innerHTML = `<p class="welcome">Hola, <b>${e(this.auth.user.empleado(db).nombres)}</b>. Este es el resumen del taller.</p>
      <div class="kpis">${kpis.map(([t, v, href, cls]) => `<a class="kpi ${cls || ''}" href="${href}"><small>${t}</small><b>${v}</b></a>`).join('')}</div>
      <div class="grid-detail"><div class="card">${lista}</div><div class="card"><h3>Ventas por mes</h3>${SIGTA.ReporteController.barrasMes(db)}</div></div>`;
  }
};

SIGTA.ReporteController = class ReporteController extends SIGTA.Controller {
  static barrasMes(db) {
    const meses = {};
    db.table('facturas').all().forEach((f) => { const m = f.fecha.slice(0, 7); meses[m] = (meses[m] || 0) + f.total; });
    const keys = Object.keys(meses).sort().slice(-6);
    if (!keys.length) return '<div class="empty">Aún no hay ventas.</div>';
    const max = Math.max(...keys.map((k) => meses[k]));
    const nombres = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    return `<div class="bars">${keys.map((k) => `<div class="bar-col"><span class="bar-val">${SIGTA.Utils.money(meses[k])}</span><div class="bar" style="height:${Math.max(6, (meses[k] / max) * 150)}px"></div><small>${nombres[+k.slice(5) - 1]} ${k.slice(2, 4)}</small></div>`).join('')}</div>`;
  }

  index() {
    this.setTitle('Reportes');
    const V = this.V, e = V.esc, db = this.db;
    const mec = SIGTA.Empleado.mecanicos(db).map((m) => { const os = db.table('ordenes').where((o) => o.id_mecanico === m.id); return [e(m.nombreCompleto), e(m.especialidad), os.length, os.filter((o) => o.estado === 'Finalizada').length]; });
    const pago = {}; db.table('facturas').all().forEach((f) => { pago[f.forma_pago] = (pago[f.forma_pago] || 0) + f.total; });
    const serv = db.table('servicios').all().map((s) => [s.nombre, db.table('det_serv').count((d) => d.id_servicio === s.id)]).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const maxS = Math.max(1, ...serv.map((s) => s[1]));
    const bajos = db.table('repuestos').where((r) => r.existencia <= r.stock_minimo);
    this.el.innerHTML = `<div class="grid-detail">
      <div class="card"><h3>Productividad por mecánico</h3>${V.table(['Mecánico', 'Especialidad', 'Órdenes', 'Finalizadas'], mec)}</div>
      <div class="card"><h3>Ventas por forma de pago</h3>${V.table(['Forma de pago', 'Total'], Object.entries(pago).map(([k, v]) => [e(k), V.money(v)]))}</div>
      <div class="card"><h3>Servicios más solicitados</h3>${serv.map(([n, c]) => `<div class="hbar"><span>${e(n)}</span><div><i style="width:${(c / maxS) * 100}%"></i></div><b>${c}</b></div>`).join('')}</div>
      <div class="card"><h3>Repuestos por reabastecer (${bajos.length})</h3>${V.table(['Código', 'Repuesto', 'Existencia'], bajos.map((r) => [e(r.codigo), e(r.descripcion), r.existencia]), 'Todo el inventario está sobre el mínimo.')}</div>
      <div class="card span2"><h3>Ventas por mes</h3>${ReporteController.barrasMes(db)}
        <p class="muted small">Datos de prueba. Para volver al estado inicial del sistema: <button class="link danger" id="btn-reset">Restablecer datos de prueba</button></p></div></div>`;
    document.getElementById('btn-reset').onclick = () => V.confirm('¿Restablecer todos los datos a los de prueba? Se perderán los cambios realizados.', () => { db.reset(); V.toast('Datos restablecidos.'); this.refresh(); }, 'Restablecer');
  }
};
