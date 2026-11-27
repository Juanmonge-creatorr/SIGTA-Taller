/* Modelo Cliente: especialización de Persona (generalización Persona -> Cliente / Empleado). */
window.SIGTA = window.SIGTA || {};

SIGTA.Persona = class Persona {
  constructor({ id = null, nombres = '', apellidos = '', dui = '', telefono = '', correo = '' } = {}) {
    Object.assign(this, { id, nombres, apellidos, dui, telefono, correo });
  }

  get nombreCompleto() { return `${this.nombres} ${this.apellidos}`.trim(); }

  static schema = {
    nombres: ['required', 'text'],
    apellidos: ['required', 'text'],
    dui: ['required', 'dui'],
    telefono: ['required', 'telefono'],
    correo: ['email', SIGTA.Validator.maxLen(80)],
  };

  validate(db) {
    const errors = SIGTA.Validator.validate(this, Persona.schema);
    if (!errors.dui && db.table('personas').first((p) => p.dui === this.dui && p.id !== this.id)) {
      errors.dui = 'Ya existe una persona registrada con este DUI.';
    }
    return errors;
  }
};

SIGTA.Cliente = class Cliente extends SIGTA.Persona {
  constructor(data = {}) {
    super(data);
    this.direccion = data.direccion || '';
    this.fecha_registro = data.fecha_registro || SIGTA.Utils.today();
  }

  /** Construye un cliente uniendo las tablas Persona y Cliente. */
  static load(db, id) {
    const p = db.table('personas').find(id);
    const c = db.table('clientes').find(id);
    return p && c ? new Cliente({ ...p, ...c }) : null;
  }

  static all(db) {
    return db.table('clientes').all().map((c) => Cliente.load(db, c.id)).filter(Boolean);
  }

  validate(db) {
    const errors = super.validate(db);
    const more = SIGTA.Validator.validate(this, { direccion: ['required', SIGTA.Validator.maxLen(150)] });
    return { ...errors, ...more };
  }

  vehiculos(db) { return db.table('vehiculos').where((v) => v.id_cliente === this.id); }

  save(db) {
    const persona = { nombres: this.nombres, apellidos: this.apellidos, dui: this.dui, telefono: this.telefono, correo: this.correo };
    if (this.id) {
      db.table('personas').update(this.id, persona);
      db.table('clientes').update(this.id, { direccion: this.direccion });
    } else {
      const p = db.table('personas').insert(persona);
      this.id = p.id;
      db.table('clientes').insert({ id: p.id, direccion: this.direccion, fecha_registro: this.fecha_registro });
    }
    return this;
  }

  canDelete(db) {
    return this.vehiculos(db).length === 0;
  }

  delete(db) {
    db.table('clientes').remove(this.id);
    db.table('personas').remove(this.id);
  }
};
