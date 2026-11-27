/* Servicio de autenticación y control de acceso por rol. */
window.SIGTA = window.SIGTA || {};

SIGTA.AuthService = class AuthService {
  static SESSION_KEY = 'sigta_session';

  /** Permisos: qué módulos puede abrir cada rol. */
  static PERMISOS = {
    Administrador: ['inicio', 'clientes', 'vehiculos', 'citas', 'ordenes', 'facturas', 'repuestos', 'servicios', 'usuarios', 'reportes', 'perfil'],
    Recepcionista: ['inicio', 'clientes', 'vehiculos', 'citas', 'ordenes', 'facturas', 'perfil'],
    'Mecánico': ['inicio', 'ordenes', 'repuestos', 'perfil'],
  };

  constructor(db) {
    this.db = db;
    this.user = null;
    try {
      const id = sessionStorage.getItem(AuthService.SESSION_KEY);
      if (id) {
        const u = SIGTA.Usuario.load(db, Number(id));
        if (u && u.activo) this.user = u;
      }
    } catch (e) { /* sin sesión persistente */ }
  }

  /** Devuelve { ok, error } según el resultado del inicio de sesión. */
  login(usuario, clave) {
    const errors = SIGTA.Validator.validate({ usuario, clave }, { usuario: ['required'], clave: ['required'] });
    if (Object.keys(errors).length) return { ok: false, error: 'Ingrese su usuario y contraseña.', errors };
    const u = SIGTA.Usuario.porNombre(this.db, usuario.trim().toLowerCase());
    if (!u) return { ok: false, error: 'Usuario o contraseña incorrectos.' };
    if (!u.activo) return { ok: false, error: 'La cuenta está desactivada. Contacte al administrador.' };
    if (u.bloqueado) return { ok: false, error: 'Cuenta bloqueada por intentos fallidos. Intente de nuevo en 1 minuto.' };
    if (!u.verificarClave(clave)) {
      const restantes = u.registrarIntentoFallido(this.db);
      return { ok: false, error: restantes > 0 ? `Usuario o contraseña incorrectos. Le quedan ${restantes} intento(s).` : 'Cuenta bloqueada por 1 minuto después de 3 intentos fallidos.' };
    }
    u.limpiarIntentos(this.db);
    this.user = SIGTA.Usuario.load(this.db, u.id);
    try { sessionStorage.setItem(AuthService.SESSION_KEY, String(u.id)); } catch (e) { /* ignorar */ }
    return { ok: true };
  }

  logout() {
    this.user = null;
    try { sessionStorage.removeItem(AuthService.SESSION_KEY); } catch (e) { /* ignorar */ }
  }

  get rol() { return this.user ? this.user.rol : null; }
  can(modulo) { return !!this.user && AuthService.PERMISOS[this.user.rol].includes(modulo); }
};
