/* Controladores de Órdenes de servicio y Facturación. */
window.SIGTA = window.SIGTA || {};

SIGTA.OrdenController = class OrdenController extends SIGTA.Controller {
  get esMecanico() { return this.auth.rol === 'Mecánico'; }

  index() {
    this.setTitle(this.esMecanico ? 'Mis órdenes de servicio' : 'Órdenes de servicio');
    const V = this.V, e = V.esc;
    const filtros = `<select id="f-estado" aria-label="Filtrar por estado"><option value="">Todos los estados</option>${SIGTA.OrdenServicio.ESTADOS.map((s) => `<option>${s}</option>`).join('')}</select>`;
    this.el.innerHTML = V.toolbar({ placeholder: 'Buscar por placa, cliente o mecánico', button: this.esMecanico ? '' : '+ Nueva orden', filters: filtros }) + '<div class="card" id="list"></div>';
    if (!this.esMecanico) document.getElementById('btn-nuevo').onclick = () => this.abrir();
    const list = document.getElementById('list'), fe = document.getElementById('f-estado'), q = document.getElementById('q');
    const draw = () => {
      const rows = this.db.table('ordenes').all()
        .filter((o) => !this.esMecanico || o.id_mecanico === this.auth.user.id_empleado)
        .filter((o) => !fe.value || o.estado === fe.value)
        .map((o) => ({ o, v: SIGTA.Vehiculo.load(this.db, o.id_vehiculo) }))
        .map(({ o, v }) => ({ o, v, cli: this.clienteNombre(v.id_cliente), mec: this.empleadoNombre(o.id_mecanico) }))
        .filter(({ v, cli, mec }) => this.match(`${v.placa} ${cli} ${mec}`, q.value))
        .sort((a, b) => b.o.id - a.o.id)
        .map(({ o, v, cli, mec }) => [`#${o.id}`, SIGTA.Utils.fmtDate(o.fecha_apertura), `<b>${e(v.placa)}</b> ${e(v.marca)} ${e(v.modelo)}`, e(cli), e(mec), V.badge(o.estado), `<a class="link" href="#/ordenes/${o.id}">Ver detalle</a>`]);
      list.innerHTML = V.table(['N.º', 'Apertura', 'Vehículo', 'Cliente', 'Mecánico', 'Estado', ''], rows, 'No hay órdenes con ese filtro.');
    };
    fe.onchange = draw; q.oninput = draw; draw();
  }

  /** Abre una orden nueva, opcionalmente desde una cita programada. */
  abrir(idCita = null) {
    const V = this.V;
    const cita = idCita ? SIGTA.Cita.load(this.db, idCita) : null;
    const vehiculos = SIGTA.Vehiculo.all(this.db).map((v) => [v.id, `${v.placa} · ${v.marca} ${v.modelo} — ${this.clienteNombre(v.id_cliente)}`]);
    const mecanicos = SIGTA.Empleado.mecanicos(this.db).map((m) => [m.id, `${m.nombreCompleto} — ${m.especialidad} (${this.db.table('ordenes').count((o) => o.id_mecanico === m.id && o.estado !== 'Finalizada')} pendientes)`]);
    V.modal({
      title: cita ? `Abrir orden desde la cita del ${SIGTA.Utils.fmtDate(cita.fecha_hora)}` : 'Abrir orden de servicio',
      body: `${V.field({ name: 'id_vehiculo', label: 'Vehículo', required: true, value: cita ? cita.id_vehiculo : '', options: [['', '— Seleccione —'], ...vehiculos], attrs: cita ? 'disabled' : '' })}
        ${cita ? `<input type="hidden" name="id_vehiculo" value="${cita.id_vehiculo}"><p class="muted small">Motivo: ${V.esc(cita.motivo)}</p>` : ''}
        <div class="grid2">${V.field({ name: 'kilometraje', label: 'Kilometraje', type: 'number', required: true, attrs: 'min="0" step="1"' })}
        ${V.field({ name: 'id_mecanico', label: 'Asignar mecánico', required: true, options: [['', '— Seleccione —'], ...mecanicos] })}</div>`,
      submitText: 'Abrir orden',
      onSubmit: (data) => {
        const orden = new SIGTA.OrdenServicio({ ...data, id_cita: cita ? cita.id : null });
        const errors = orden.validateApertura(this.db);
        if (Object.keys(errors).length) return errors;
        orden.save(this.db);
        if (cita) cita.marcarAtendida(this.db);
        V.toast(`Orden #${orden.id} abierta y asignada.`);
        location.hash = `#/ordenes/${orden.id}`;
      },
    });
  }

  detalle(id) {
    const V = this.V;
    const orden = SIGTA.OrdenServicio.load(this.db, id);
    if (!orden || (this.esMecanico && orden.id_mecanico !== this.auth.user.id_empleado)) {
      this.setTitle('Orden no disponible');
      this.el.innerHTML = '<div class="card empty">La orden no existe o no está asignada a usted. <a href="#/ordenes">Volver</a></div>';
      return;
    }
    this.setTitle(`Orden #${orden.id}`);
    const vehiculo = SIGTA.Vehiculo.load(this.db, orden.id_vehiculo);
    const editable = !orden.finalizada && this.auth.rol !== 'Recepcionista';
    const factura = orden.factura(this.db);
    this.el.innerHTML = SIGTA.OrdenView.detalle({
      orden, vehiculo, editable, factura,
      cliente: SIGTA.Cliente.load(this.db, vehiculo.id_cliente),
      mecanico: SIGTA.Empleado.load(this.db, orden.id_mecanico),
      servicios: orden.servicios(this.db).map((d) => ({ ...d, nombre: this.db.table('servicios').find(d.id_servicio).nombre })),
      repuestos: orden.repuestos(this.db).map((d) => ({ ...d, ...this.db.table('repuestos').find(d.id_repuesto), id: d.id })),
      catalogo: this.db.table('servicios').all(),
      inventario: this.db.table('repuestos').all().filter((r) => r.existencia > 0),
      totales: orden.totales(this.db),
      puedeFacturar: orden.finalizada && !factura && this.auth.rol !== 'Mecánico',
    });
    const run = (fn, ok) => { try { fn(); if (ok) V.toast(ok); this.detalle(id); } catch (err) { V.toast(err.message, 'error'); } };
    const diag = document.getElementById('diag-form');
    if (diag) diag.onsubmit = (e) => {
      e.preventDefault();
      const data = V.formData(diag);
      orden.diagnostico = data.diagnostico;
      orden.codigos_falla = data.codigos_falla.toUpperCase();
      if (!V.showErrors(diag, orden.validateDiagnostico())) return;
      run(() => { orden.save(this.db); orden.marcarEnProceso(this.db); }, 'Diagnóstico guardado.');
    };
    const serv = document.getElementById('serv-form');
    if (serv) serv.onsubmit = (e) => { e.preventDefault(); const d = V.formData(serv); if (!V.showErrors(serv, d.id_servicio ? {} : { id_servicio: 'Seleccione un servicio.' })) return; run(() => orden.agregarServicio(this.db, d.id_servicio), 'Servicio agregado.'); };
    const rep = document.getElementById('rep-form');
    if (rep) rep.onsubmit = (e) => {
      e.preventDefault(); const d = V.formData(rep);
      const errs = SIGTA.Validator.validate(d, { id_repuesto: [(v) => (!v ? 'Seleccione un repuesto.' : null)], cantidad: ['required', 'entero', 'positivo'] });
      if (!V.showErrors(rep, errs)) return;
      try { orden.agregarRepuesto(this.db, d.id_repuesto, d.cantidad); V.toast('Repuesto agregado y descontado del inventario.'); this.detalle(id); }
      catch (err) { V.showErrors(rep, { cantidad: err.message }); }
    };
    this.bindActions(this.el, {
      'quitar-serv': (did) => run(() => orden.quitarServicio(this.db, did), 'Servicio quitado.'),
      'quitar-rep': (did) => run(() => orden.quitarRepuesto(this.db, did), 'Repuesto quitado y devuelto al inventario.'),
    });
    const cerrar = document.getElementById('btn-cerrar');
    if (cerrar) cerrar.onclick = () => V.confirm('¿Confirmar que el trabajo está terminado? La orden ya no podrá modificarse.', () => run(() => orden.cerrar(this.db), `Orden #${id} cerrada. Lista para facturar.`), 'Cerrar orden');
    const fac = document.getElementById('btn-facturar');
    if (fac) fac.onclick = () => this.app.controllers.facturas.generar(id);
    const ver = document.getElementById('btn-ver-factura');
    if (ver) ver.onclick = () => this.app.controllers.facturas.ver(factura.id);
  }
};

SIGTA.FacturaController = class FacturaController extends SIGTA.Controller {
  index() {
    this.setTitle('Facturación');
    const V = this.V, e = V.esc;
    const pendientes = this.db.table('ordenes').where((o) => o.estado === 'Finalizada' && !this.db.table('facturas').first((f) => f.id_orden === o.id));
    this.el.innerHTML = `<div class="card"><h3>Órdenes finalizadas pendientes de facturar (${pendientes.length})</h3>
      ${V.table(['Orden', 'Vehículo', 'Cliente', 'Cerrada', 'Total', ''], pendientes.map((o) => { const ord = new SIGTA.OrdenServicio(o); const v = SIGTA.Vehiculo.load(this.db, o.id_vehiculo);
        return [`#${o.id}`, `<b>${e(v.placa)}</b>`, e(this.clienteNombre(v.id_cliente)), SIGTA.Utils.fmtDate(o.fecha_cierre), V.money(ord.totales(this.db).total), `<button class="btn primary sm" data-action="generar" data-id="${o.id}">Generar factura</button>`]; }), 'No hay órdenes pendientes de facturar.')}</div>
      ${V.toolbar({ placeholder: 'Buscar factura por número o cliente' })}<div class="card" id="list"></div>`;
    this.bindActions(this.el, { generar: (id) => this.generar(id), ver: (id) => this.ver(id) });
    const list = document.getElementById('list');
    this.bindSearch((q) => {
      const rows = this.db.table('facturas').all().reverse().map((f) => { const o = this.db.table('ordenes').find(f.id_orden); const v = SIGTA.Vehiculo.load(this.db, o.id_vehiculo); return { f, cli: this.clienteNombre(v.id_cliente) }; })
        .filter(({ f, cli }) => this.match(`${f.numero} ${cli}`, q))
        .map(({ f, cli }) => [`<b>${e(f.numero)}</b>`, SIGTA.Utils.fmtDate(f.fecha), e(cli), e(f.forma_pago), V.money(f.subtotal), V.money(f.iva), `<b>${V.money(f.total)}</b>`, `<button class="link" data-action="ver" data-id="${f.id}">Ver</button>`]);
      list.innerHTML = V.table(['Número', 'Fecha', 'Cliente', 'Pago', 'Subtotal', 'IVA', 'Total', ''], rows, 'No se encontraron facturas.');
    });
  }

  datos(orden) {
    const vehiculo = SIGTA.Vehiculo.load(this.db, orden.id_vehiculo);
    return {
      orden, vehiculo, cliente: SIGTA.Cliente.load(this.db, vehiculo.id_cliente),
      servicios: orden.servicios(this.db).map((d) => ({ ...d, nombre: this.db.table('servicios').find(d.id_servicio).nombre })),
      repuestos: orden.repuestos(this.db).map((d) => ({ ...d, descripcion: this.db.table('repuestos').find(d.id_repuesto).descripcion })),
    };
  }

  generar(idOrden) {
    const V = this.V;
    const orden = SIGTA.OrdenServicio.load(this.db, idOrden);
    const t = orden.totales(this.db), d = this.datos(orden);
    const preview = SIGTA.OrdenView.factura({ factura: { numero: 'Borrador', fecha: SIGTA.Utils.now(), forma_pago: '—', ...t }, ...d }).replace('<button type="button" class="btn" id="btn-print">🖨 Imprimir</button>', '');
    V.modal({
      title: `Generar factura · Orden #${orden.id}`, size: 'wide', submitText: 'Emitir factura',
      body: preview + V.field({ name: 'forma_pago', label: 'Forma de pago', required: true, options: [['', '— Seleccione —'], ...SIGTA.Factura.FORMAS_PAGO.map((f) => [f, f])] }),
      onSubmit: (data) => {
        if (!data.forma_pago) return { forma_pago: 'Seleccione la forma de pago.' };
        const f = SIGTA.Factura.emitir(this.db, idOrden, data.forma_pago);
        V.toast(`Factura ${f.numero} emitida.`);
        this.app.navigate('#/facturas', () => this.ver(f.id));
      },
    });
  }

  ver(id) {
    const f = SIGTA.Factura.load(this.db, id);
    const orden = SIGTA.OrdenServicio.load(this.db, f.id_orden);
    this.V.modal({ title: `Factura ${this.V.esc(f.numero)}`, size: 'wide', body: SIGTA.OrdenView.factura({ factura: f, ...this.datos(orden) }), onOpen: (form) => { form.querySelector('#btn-print').onclick = () => window.print(); } });
  }
};
