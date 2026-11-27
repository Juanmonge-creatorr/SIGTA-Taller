/* Punto de entrada: la clase App crea la base de datos, la sesión, los controladores y el enrutador. */
window.SIGTA = window.SIGTA || {};

SIGTA.App = class App {
  constructor() {
    this.db = new SIGTA.Database();
    this.auth = new SIGTA.AuthService(this.db);
    this.controllers = {
      inicio: new SIGTA.DashboardController(this),
      clientes: new SIGTA.ClienteController(this),
      vehiculos: new SIGTA.VehiculoController(this),
      citas: new SIGTA.CitaController(this),
      ordenes: new SIGTA.OrdenController(this),
      facturas: new SIGTA.FacturaController(this),
      repuestos: new SIGTA.RepuestoController(this),
      servicios: new SIGTA.ServicioController(this),
      usuarios: new SIGTA.UsuarioController(this),
      reportes: new SIGTA.ReporteController(this),
      perfil: new SIGTA.PerfilController(this),
    };
    this.afterRoute = null;
    window.addEventListener('hashchange', () => this.route());
  }

  get root() { return document.getElementById('app'); }

  /** Navega a una ruta y ejecuta una acción después de dibujarla. */
  navigate(hash, after = null) {
    this.afterRoute = after;
    if (location.hash === hash) this.route(); else location.hash = hash;
  }

  /** Enrutador: #/modulo o #/modulo/id. Verifica sesión y permisos antes de mostrar cada vista. */
  route() {
    document.getElementById('modal-root').innerHTML = '';
    if (!this.auth.user) return this.showLogin();
    const [modulo = 'inicio', id] = location.hash.replace(/^#\/?/, '').split('/');
    if (!this.controllers[modulo]) { location.hash = '#/inicio'; return; }
    if (!this.auth.can(modulo)) {
      SIGTA.View.toast('No tiene permisos para acceder a esa opción.', 'error');
      location.hash = '#/inicio';
      return;
    }
    this.root.innerHTML = SIGTA.LayoutView.shell(this.auth, this.db, modulo);
    this.bindShell();
    try {
      if (id && modulo === 'ordenes') this.controllers.ordenes.detalle(Number(id));
      else this.controllers[modulo].index();
    } catch (err) {
      console.error(err);
      document.getElementById('view').innerHTML = `<div class="card alert error">Ocurrió un error inesperado: ${SIGTA.Utils.esc(err.message)}</div>`;
    }
    window.scrollTo(0, 0);
    if (this.afterRoute) { const fn = this.afterRoute; this.afterRoute = null; fn(); }
  }

  bindShell() {
    const sb = document.getElementById('sidebar'), bd = document.getElementById('backdrop');
    const toggle = (open) => { sb.classList.toggle('open', open); bd.classList.toggle('show', open); };
    document.getElementById('menu-btn').onclick = () => toggle(!sb.classList.contains('open'));
    bd.onclick = () => toggle(false);
    sb.querySelectorAll('nav a').forEach((a) => a.addEventListener('click', () => toggle(false)));
    document.getElementById('logout').onclick = (e) => { e.preventDefault(); this.auth.logout(); location.hash = ''; this.showLogin(); };
  }

  showLogin(error = '') {
    document.title = 'Iniciar sesión · SIGTA';
    this.root.innerHTML = SIGTA.LayoutView.login(error);
    const form = document.getElementById('login-form');
    form.onsubmit = (e) => {
      e.preventDefault();
      const { usuario, clave } = SIGTA.View.formData(form);
      const res = this.auth.login(usuario, clave);
      if (!res.ok) {
        this.showLogin(res.error);
        document.getElementById('f_usuario').value = usuario;
        if (res.errors) SIGTA.View.showErrors(document.getElementById('login-form'), res.errors);
        return;
      }
      if (location.hash && location.hash !== '#/inicio') this.route(); else this.navigate('#/inicio');
    };
  }
};

document.addEventListener('DOMContentLoaded', () => { window.app = new SIGTA.App(); window.app.route(); });
