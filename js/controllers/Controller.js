/* Controlador base: todos los controladores reciben la base de datos, el servicio de sesión y la app. */
window.SIGTA = window.SIGTA || {};

SIGTA.Controller = class Controller {
  constructor(app) {
    this.app = app;
    this.db = app.db;
    this.auth = app.auth;
    this.V = SIGTA.View;
  }

  get el() { return document.getElementById('view'); }
  setTitle(t) { document.getElementById('page-title').textContent = t; document.title = `${t} · SIGTA`; }
  refresh() { this.app.route(); }

  /** Conecta el buscador para filtrar con cada tecla. */
  bindSearch(draw) {
    const q = document.getElementById('q');
    if (q) q.addEventListener('input', () => draw(q.value));
    draw('');
  }

  /** Ejecuta acciones de los botones de una tabla mediante data-action. */
  bindActions(container, handlers) {
    container.onclick = (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const fn = handlers[btn.dataset.action];
      if (fn) fn(Number(btn.dataset.id), btn);
    };
  }

  match(text, q) { return SIGTA.Utils.normalize(text).includes(SIGTA.Utils.normalize(q)); }

  clienteNombre(idCliente) { const c = SIGTA.Cliente.load(this.db, idCliente); return c ? c.nombreCompleto : '—'; }
  vehiculoTexto(id) { const v = SIGTA.Vehiculo.load(this.db, id); return v ? `<b>${this.V.esc(v.placa)}</b> · ${this.V.esc(v.marca)} ${this.V.esc(v.modelo)}` : '—'; }
  empleadoNombre(id) { const e = SIGTA.Empleado.load(this.db, id); return e ? e.nombreCompleto : '—'; }
};
