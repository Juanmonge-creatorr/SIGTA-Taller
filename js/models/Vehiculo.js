/* Modelo Vehículo */
window.SIGTA = window.SIGTA || {};

SIGTA.Vehiculo = class Vehiculo {
  constructor({ id = null, id_cliente = null, placa = '', marca = '', modelo = '', anio = '', color = '', vin = '' } = {}) {
    Object.assign(this, { id, id_cliente: id_cliente ? Number(id_cliente) : null, placa: String(placa).toUpperCase(), marca, modelo, anio, color, vin: String(vin).toUpperCase() });
  }

  static schema = {
    id_cliente: ['required'],
    placa: ['required', 'placa'],
    marca: ['required', SIGTA.Validator.maxLen(30)],
    modelo: ['required', SIGTA.Validator.maxLen(30)],
    anio: ['required', 'anio'],
    color: [SIGTA.Validator.maxLen(20)],
    vin: ['vin'],
  };

  get descripcion() { return `${this.marca} ${this.modelo} ${this.anio}`; }

  static load(db, id) { const r = db.table('vehiculos').find(id); return r ? new Vehiculo(r) : null; }
  static all(db) { return db.table('vehiculos').all().map((r) => new Vehiculo(r)); }

  validate(db) {
    const errors = SIGTA.Validator.validate(this, Vehiculo.schema);
    if (!errors.placa && db.table('vehiculos').first((v) => v.placa.toUpperCase() === this.placa && v.id !== this.id)) {
      errors.placa = 'Ya existe un vehículo con esta placa.';
    }
    if (!errors.vin && this.vin && db.table('vehiculos').first((v) => (v.vin || '').toUpperCase() === this.vin && v.id !== this.id)) {
      errors.vin = 'Ya existe un vehículo con este VIN.';
    }
    return errors;
  }

  save(db) {
    const row = { id_cliente: this.id_cliente, placa: this.placa, marca: this.marca, modelo: this.modelo, anio: Number(this.anio), color: this.color, vin: this.vin };
    if (this.id) db.table('vehiculos').update(this.id, row);
    else this.id = db.table('vehiculos').insert(row).id;
    return this;
  }

  ordenes(db) { return db.table('ordenes').where((o) => o.id_vehiculo === this.id); }
  tieneOrdenAbierta(db) { return this.ordenes(db).some((o) => o.estado !== 'Finalizada'); }
  canDelete(db) { return this.ordenes(db).length === 0 && db.table('citas').count((c) => c.id_vehiculo === this.id) === 0; }
  delete(db) { db.table('vehiculos').remove(this.id); }
};
