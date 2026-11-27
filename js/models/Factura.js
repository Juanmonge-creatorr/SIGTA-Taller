/* Modelo Factura: se genera a partir de una orden finalizada. */
window.SIGTA = window.SIGTA || {};

SIGTA.Factura = class Factura {
  static IVA = 0.13;
  static FORMAS_PAGO = ['Efectivo', 'Tarjeta', 'Transferencia'];

  constructor(data = {}) { Object.assign(this, data); }

  static load(db, id) { const r = db.table('facturas').find(id); return r ? new Factura(r) : null; }

  /** Emite la factura de una orden finalizada calculando subtotal, IVA y total. */
  static emitir(db, idOrden, formaPago) {
    const orden = SIGTA.OrdenServicio.load(db, idOrden);
    if (!orden) throw new Error('La orden no existe.');
    if (!orden.finalizada) throw new Error('Solo se pueden facturar órdenes finalizadas.');
    if (orden.factura(db)) throw new Error('Esta orden ya fue facturada.');
    if (!Factura.FORMAS_PAGO.includes(formaPago)) throw new Error('Seleccione una forma de pago válida.');
    const t = orden.totales(db);
    if (t.total <= 0) throw new Error('La orden no tiene servicios ni repuestos que facturar.');
    const id = db.table('facturas').nextId();
    const row = db.table('facturas').insert({ id, id_orden: orden.id, numero: `F-${new Date().getFullYear()}-${String(id).padStart(4, '0')}`, fecha: SIGTA.Utils.now(), ...t, forma_pago: formaPago });
    return new Factura(row);
  }
};
