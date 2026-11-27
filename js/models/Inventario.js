/* Modelos de catálogo e inventario: Repuesto y Servicio. */
window.SIGTA = window.SIGTA || {};

SIGTA.Repuesto = class Repuesto {
  constructor({ id = null, codigo = '', descripcion = '', precio_venta = '', existencia = '', stock_minimo = 5 } = {}) {
    Object.assign(this, { id, codigo: String(codigo).toUpperCase(), descripcion, precio_venta, existencia, stock_minimo });
  }

  static load(db, id) { const r = db.table('repuestos').find(id); return r ? new Repuesto(r) : null; }
  get bajoMinimo() { return Number(this.existencia) <= Number(this.stock_minimo); }

  validate(db) {
    const errors = SIGTA.Validator.validate(this, {
      codigo: ['required', (v) => (v && !/^[A-Z0-9-]{3,20}$/.test(v) ? 'Use de 3 a 20 letras, números o guiones.' : null)],
      descripcion: ['required', SIGTA.Validator.maxLen(100)],
      precio_venta: ['required', 'decimal', 'positivo'],
      existencia: ['required', 'entero'],
      stock_minimo: ['required', 'entero'],
    });
    if (!errors.codigo && db.table('repuestos').first((r) => r.codigo === this.codigo && r.id !== this.id)) errors.codigo = 'Ya existe un repuesto con este código.';
    return errors;
  }

  save(db) {
    const row = { codigo: this.codigo, descripcion: this.descripcion, precio_venta: Number(this.precio_venta), existencia: Number(this.existencia), stock_minimo: Number(this.stock_minimo) };
    if (this.id) db.table('repuestos').update(this.id, row);
    else this.id = db.table('repuestos').insert(row).id;
    return this;
  }

  ajustarExistencia(db, delta) {
    const nueva = Number(this.existencia) + Number(delta);
    if (nueva < 0) throw new Error('La existencia no puede quedar negativa.');
    this.existencia = nueva;
    db.table('repuestos').update(this.id, { existencia: nueva });
  }
};

SIGTA.Servicio = class Servicio {
  constructor({ id = null, nombre = '', precio = '' } = {}) { Object.assign(this, { id, nombre, precio }); }

  validate(db) {
    const errors = SIGTA.Validator.validate(this, { nombre: ['required', SIGTA.Validator.maxLen(80)], precio: ['required', 'decimal', 'positivo'] });
    if (!errors.nombre && db.table('servicios').first((s) => SIGTA.Utils.normalize(s.nombre) === SIGTA.Utils.normalize(this.nombre) && s.id !== this.id)) errors.nombre = 'Ya existe un servicio con este nombre.';
    return errors;
  }

  save(db) {
    const row = { nombre: this.nombre, precio: Number(this.precio) };
    if (this.id) db.table('servicios').update(this.id, row);
    else this.id = db.table('servicios').insert(row).id;
    return this;
  }
};
