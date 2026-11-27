/* Capa de acceso a datos: Database administra las tablas y Repository el CRUD de cada una. */
window.SIGTA = window.SIGTA || {};

SIGTA.Database = class Database {
  static KEY = 'sigta_db_v3';

  constructor() {
    this.data = this.load();
    this.tables = {};
  }

  load() {
    try {
      const raw = localStorage.getItem(Database.KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { /* almacenamiento no disponible: se usan los datos de prueba en memoria */ }
    return Database.fresh();
  }

  /**
   * Copia de los datos de prueba. Las citas "Programadas" se mueven a los próximos días hábiles
   * para que la demostración siempre tenga citas futuras, sin importar cuándo se abra el sistema.
   */
  static fresh() {
    const data = JSON.parse(JSON.stringify(SIGTA.SEED));
    const d = new Date();
    data.citas.filter((c) => c.estado === 'Programada').sort((a, b) => a.fecha_hora.localeCompare(b.fecha_hora)).forEach((c) => {
      do { d.setDate(d.getDate() + 1); } while (d.getDay() === 0);
      const f = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      c.fecha_hora = `${f} ${c.fecha_hora.slice(11, 16)}`;
    });
    return data;
  }

  save() {
    try { localStorage.setItem(Database.KEY, JSON.stringify(this.data)); } catch (e) { /* sin persistencia */ }
  }

  reset() {
    this.data = Database.fresh();
    this.save();
  }

  table(name) {
    if (!this.data[name]) this.data[name] = [];
    if (!this.tables[name]) this.tables[name] = new SIGTA.Repository(this, name);
    return this.tables[name];
  }
};

SIGTA.Repository = class Repository {
  constructor(db, name) {
    this.db = db;
    this.name = name;
  }

  get rows() { return this.db.data[this.name]; }
  all() { return [...this.rows]; }
  find(id) { return this.rows.find((r) => r.id === Number(id)) || null; }
  where(fn) { return this.rows.filter(fn); }
  first(fn) { return this.rows.find(fn) || null; }
  count(fn) { return fn ? this.rows.filter(fn).length : this.rows.length; }
  nextId() { return this.rows.reduce((m, r) => Math.max(m, r.id || 0), 0) + 1; }

  insert(obj) {
    const row = { ...obj, id: obj.id ?? this.nextId() };
    this.rows.push(row);
    this.db.save();
    return row;
  }

  update(id, patch) {
    const row = this.find(id);
    if (!row) throw new Error(`Registro ${id} no encontrado en ${this.name}.`);
    Object.assign(row, patch);
    this.db.save();
    return row;
  }

  remove(id) {
    const i = this.rows.findIndex((r) => r.id === Number(id));
    if (i >= 0) { this.rows.splice(i, 1); this.db.save(); }
  }

  removeWhere(fn) {
    this.db.data[this.name] = this.rows.filter((r) => !fn(r));
    this.db.save();
  }
};
