/* Modelos Empleado y Usuario (seguridad y roles). */
window.SIGTA = window.SIGTA || {};

SIGTA.Empleado = class Empleado extends SIGTA.Persona {
  static CARGOS = ['Administrador', 'Recepcionista', 'Mecánico'];

  constructor(data = {}) {
    super(data);
    this.cargo = data.cargo || '';
    this.especialidad = data.especialidad || '';
    this.fecha_ingreso = data.fecha_ingreso || SIGTA.Utils.today();
  }

  static load(db, id) {
    const p = db.table('personas').find(id), e = db.table('empleados').find(id);
    return p && e ? new Empleado({ ...p, ...e }) : null;
  }

  static mecanicos(db) {
    return db.table('empleados').where((e) => e.cargo === 'Mecánico').map((e) => Empleado.load(db, e.id));
  }

  validate(db) {
    return { ...super.validate(db), ...SIGTA.Validator.validate(this, { cargo: ['required'], especialidad: [SIGTA.Validator.maxLen(50)] }) };
  }

  save(db) {
    const persona = { nombres: this.nombres, apellidos: this.apellidos, dui: this.dui, telefono: this.telefono, correo: this.correo };
    const emp = { cargo: this.cargo, especialidad: this.especialidad, fecha_ingreso: this.fecha_ingreso };
    if (this.id) { db.table('personas').update(this.id, persona); db.table('empleados').update(this.id, emp); }
    else { this.id = db.table('personas').insert(persona).id; db.table('empleados').insert({ id: this.id, ...emp }); }
    return this;
  }
};

SIGTA.Usuario = class Usuario {
  static MAX_INTENTOS = 3;
  static BLOQUEO_MS = 60 * 1000;

  constructor(data = {}) { Object.assign(this, data); }

  static load(db, id) { const r = db.table('usuarios').find(id); return r ? new Usuario(r) : null; }
  static porNombre(db, usuario) { const r = db.table('usuarios').first((u) => u.usuario === usuario); return r ? new Usuario(r) : null; }
  static hash(clave) { return SIGTA.Utils.sha256(clave); }

  empleado(db) { return SIGTA.Empleado.load(db, this.id_empleado); }
  get bloqueado() { return (this.bloqueado_hasta || 0) > Date.now(); }

  verificarClave(clave) { return Usuario.hash(clave) === this.clave_hash; }

  registrarIntentoFallido(db) {
    this.intentos = (this.intentos || 0) + 1;
    const patch = { intentos: this.intentos };
    if (this.intentos >= Usuario.MAX_INTENTOS) { patch.bloqueado_hasta = Date.now() + Usuario.BLOQUEO_MS; patch.intentos = 0; }
    db.table('usuarios').update(this.id, patch);
    return patch.bloqueado_hasta ? 0 : Usuario.MAX_INTENTOS - this.intentos;
  }

  limpiarIntentos(db) { db.table('usuarios').update(this.id, { intentos: 0, bloqueado_hasta: 0 }); }

  cambiarClave(db, nueva) {
    const err = SIGTA.Validator.validate({ clave: nueva }, { clave: ['required', 'clave'] });
    if (err.clave) throw new Error(err.clave);
    this.clave_hash = Usuario.hash(nueva);
    db.table('usuarios').update(this.id, { clave_hash: this.clave_hash });
  }
};
