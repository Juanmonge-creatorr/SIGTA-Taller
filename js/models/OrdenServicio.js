/* Modelo Orden de servicio: núcleo del taller (diagnóstico, servicios, repuestos y cierre). */
window.SIGTA = window.SIGTA || {};

SIGTA.OrdenServicio = class OrdenServicio {
  static ESTADOS = ['Abierta', 'En proceso', 'Finalizada'];

  constructor({ id = null, id_vehiculo = null, id_cita = null, id_mecanico = null, fecha_apertura = '', fecha_cierre = null,
    kilometraje = '', diagnostico = '', codigos_falla = '', estado = 'Abierta' } = {}) {
    Object.assign(this, {
      id, id_vehiculo: id_vehiculo ? Number(id_vehiculo) : null, id_cita: id_cita ? Number(id_cita) : null,
      id_mecanico: id_mecanico ? Number(id_mecanico) : null, fecha_apertura: fecha_apertura || SIGTA.Utils.now(), fecha_cierre,
      kilometraje, diagnostico, codigos_falla: String(codigos_falla || '').toUpperCase(), estado,
    });
  }

  static load(db, id) { const r = db.table('ordenes').find(id); return r ? new OrdenServicio(r) : null; }

  get finalizada() { return this.estado === 'Finalizada'; }

  validateApertura(db) {
    const errors = SIGTA.Validator.validate(this, {
      id_vehiculo: ['required'],
      id_mecanico: ['required'],
      kilometraje: ['required', 'entero', SIGTA.Validator.min(0)],
    });
    if (!errors.id_vehiculo) {
      const v = SIGTA.Vehiculo.load(db, this.id_vehiculo);
      if (v && v.tieneOrdenAbierta(db)) errors.id_vehiculo = 'Este vehículo ya tiene una orden de servicio abierta.';
      const ultima = db.table('ordenes').where((o) => o.id_vehiculo === this.id_vehiculo).sort((a, b) => b.kilometraje - a.kilometraje)[0];
      if (!errors.kilometraje && ultima && Number(this.kilometraje) < ultima.kilometraje) {
        errors.kilometraje = `El kilometraje no puede ser menor al último registrado (${ultima.kilometraje.toLocaleString()} km).`;
      }
    }
    return errors;
  }

  validateDiagnostico() {
    return SIGTA.Validator.validate(this, {
      diagnostico: ['required', SIGTA.Validator.maxLen(500)],
      codigos_falla: [(v) => (v && !/^([PBCU]\d{4})(\s*,\s*[PBCU]\d{4})*$/.test(v) ? 'Códigos OBD-II separados por coma. Ej.: P0420, P0135' : null)],
    });
  }

  save(db) {
    const row = { ...this };
    delete row.id;
    row.kilometraje = Number(row.kilometraje);
    if (this.id) db.table('ordenes').update(this.id, row);
    else this.id = db.table('ordenes').insert(row).id;
    return this;
  }

  servicios(db) { return db.table('det_serv').where((d) => d.id_orden === this.id); }
  repuestos(db) { return db.table('det_rep').where((d) => d.id_orden === this.id); }

  agregarServicio(db, idServicio) {
    const s = db.table('servicios').find(idServicio);
    if (!s) throw new Error('Seleccione un servicio válido.');
    if (this.servicios(db).some((d) => d.id_servicio === s.id)) throw new Error('Ese servicio ya está en la orden.');
    db.table('det_serv').insert({ id_orden: this.id, id_servicio: s.id, precio_aplicado: s.precio });
    this.marcarEnProceso(db);
  }

  quitarServicio(db, idDetalle) { db.table('det_serv').remove(idDetalle); }

  /** Agrega un repuesto y descuenta el inventario (equivalente al trigger TR_DetalleRepuesto_Descontar). */
  agregarRepuesto(db, idRepuesto, cantidad) {
    const r = SIGTA.Repuesto.load(db, idRepuesto);
    const cant = Number(cantidad);
    if (!r) throw new Error('Seleccione un repuesto válido.');
    if (!Number.isInteger(cant) || cant <= 0) throw new Error('La cantidad debe ser un número entero mayor que cero.');
    if (cant > r.existencia) throw new Error(`Existencia insuficiente: solo hay ${r.existencia} unidad(es) de "${r.descripcion}".`);
    const existente = this.repuestos(db).find((d) => d.id_repuesto === r.id);
    if (existente) db.table('det_rep').update(existente.id, { cantidad: existente.cantidad + cant });
    else db.table('det_rep').insert({ id_orden: this.id, id_repuesto: r.id, cantidad: cant, precio_unitario: r.precio_venta });
    r.ajustarExistencia(db, -cant);
    this.marcarEnProceso(db);
  }

  /** Quita un repuesto de la orden y lo devuelve al inventario. */
  quitarRepuesto(db, idDetalle) {
    const d = db.table('det_rep').find(idDetalle);
    if (!d) return;
    SIGTA.Repuesto.load(db, d.id_repuesto).ajustarExistencia(db, d.cantidad);
    db.table('det_rep').remove(idDetalle);
  }

  marcarEnProceso(db) {
    if (this.estado === 'Abierta') { this.estado = 'En proceso'; this.save(db); }
  }

  totales(db) {
    const sub = this.servicios(db).reduce((s, d) => s + d.precio_aplicado, 0) + this.repuestos(db).reduce((s, d) => s + d.cantidad * d.precio_unitario, 0);
    const subtotal = SIGTA.Utils.round2(sub);
    const iva = SIGTA.Utils.round2(subtotal * SIGTA.Factura.IVA);
    return { subtotal, iva, total: SIGTA.Utils.round2(subtotal + iva) };
  }

  cerrar(db) {
    if (!this.diagnostico) throw new Error('Registre el diagnóstico antes de cerrar la orden.');
    if (this.servicios(db).length === 0) throw new Error('Agregue al menos un servicio antes de cerrar la orden.');
    this.estado = 'Finalizada';
    this.fecha_cierre = SIGTA.Utils.now();
    this.save(db);
  }

  factura(db) { return db.table('facturas').first((f) => f.id_orden === this.id); }
};
