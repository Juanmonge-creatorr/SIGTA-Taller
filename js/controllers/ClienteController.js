/* Controladores de Clientes y Vehículos (CRUD con validación). */
window.SIGTA = window.SIGTA || {};

SIGTA.ClienteController = class ClienteController extends SIGTA.Controller {
  index() {
    this.setTitle('Clientes');
    const V = this.V, e = V.esc;
    this.el.innerHTML = V.toolbar({ placeholder: 'Buscar por nombre, DUI o teléfono', button: '+ Nuevo cliente' }) + '<div class="card" id="list"></div>';
    document.getElementById('btn-nuevo').onclick = () => this.form();
    const list = document.getElementById('list');
    this.bindSearch((q) => {
      const rows = SIGTA.Cliente.all(this.db).filter((c) => this.match(`${c.nombreCompleto} ${c.dui} ${c.telefono}`, q))
        .sort((a, b) => a.nombreCompleto.localeCompare(b.nombreCompleto))
        .map((c) => [e(c.nombreCompleto), e(c.dui), e(c.telefono), e(c.direccion), `<span class="pill">${c.vehiculos(this.db).length}</span>`,
          `<div class="actions"><button class="link" data-action="ver" data-id="${c.id}">Ver</button><button class="link" data-action="editar" data-id="${c.id}">Editar</button><button class="link danger" data-action="eliminar" data-id="${c.id}">Eliminar</button></div>`]);
      list.innerHTML = V.table(['Nombre', 'DUI', 'Teléfono', 'Dirección', 'Vehículos', ''], rows, 'No se encontraron clientes.');
    });
    this.bindActions(list, { ver: (id) => this.ver(id), editar: (id) => this.form(id), eliminar: (id) => this.eliminar(id) });
  }

  form(id = null) {
    const c = id ? SIGTA.Cliente.load(this.db, id) : new SIGTA.Cliente();
    this.V.modal({
      title: id ? 'Editar cliente' : 'Registrar cliente', body: SIGTA.ClienteView.form(c),
      onOpen: (form) => SIGTA.ClienteView.bindMasks(form),
      onSubmit: (data) => {
        const nuevo = new SIGTA.Cliente({ ...c, ...data, id: c.id });
        const errors = nuevo.validate(this.db);
        if (Object.keys(errors).length) return errors;
        nuevo.save(this.db);
        this.V.toast(id ? 'Cliente actualizado correctamente.' : 'Cliente registrado correctamente.');
        this.refresh();
      },
    });
  }

  ver(id) {
    const c = SIGTA.Cliente.load(this.db, id), V = this.V, e = V.esc;
    const vs = c.vehiculos(this.db);
    V.modal({ title: e(c.nombreCompleto), size: 'wide', body: `<div class="info">
      <div><small>DUI</small><b>${e(c.dui)}</b></div><div><small>Teléfono</small><b>${e(c.telefono)}</b></div>
      <div><small>Correo</small><b>${e(c.correo || '—')}</b></div><div><small>Cliente desde</small><b>${SIGTA.Utils.fmtDate(c.fecha_registro)}</b></div></div>
      <h4>Vehículos</h4>${V.table(['Placa', 'Vehículo', 'Órdenes'], vs.map((v) => [`<b>${e(v.placa)}</b>`, `${e(v.marca)} ${e(v.modelo)} ${v.anio}`, this.db.table('ordenes').count((o) => o.id_vehiculo === v.id)]), 'El cliente no tiene vehículos registrados.')}` });
  }

  eliminar(id) {
    const c = SIGTA.Cliente.load(this.db, id);
    if (!c.canDelete(this.db)) return this.V.toast('No se puede eliminar: el cliente tiene vehículos registrados.', 'error');
    this.V.confirm(`¿Eliminar al cliente <b>${this.V.esc(c.nombreCompleto)}</b>? Esta acción no se puede deshacer.`, () => {
      c.delete(this.db); this.V.toast('Cliente eliminado.'); this.refresh();
    }, 'Eliminar');
  }
};

SIGTA.VehiculoController = class VehiculoController extends SIGTA.Controller {
  index() {
    this.setTitle('Vehículos');
    const V = this.V, e = V.esc;
    this.el.innerHTML = V.toolbar({ placeholder: 'Buscar por placa, marca, modelo o propietario', button: '+ Nuevo vehículo' }) + '<div class="card" id="list"></div>';
    document.getElementById('btn-nuevo').onclick = () => this.form();
    const list = document.getElementById('list');
    this.bindSearch((q) => {
      const rows = SIGTA.Vehiculo.all(this.db).map((v) => ({ v, dueño: this.clienteNombre(v.id_cliente) }))
        .filter(({ v, dueño }) => this.match(`${v.placa} ${v.marca} ${v.modelo} ${dueño}`, q))
        .map(({ v, dueño }) => [`<b>${e(v.placa)}</b>`, `${e(v.marca)} ${e(v.modelo)}`, v.anio, e(v.color || '—'), e(dueño),
          `<div class="actions"><button class="link" data-action="historial" data-id="${v.id}">Historial</button><button class="link" data-action="editar" data-id="${v.id}">Editar</button><button class="link danger" data-action="eliminar" data-id="${v.id}">Eliminar</button></div>`]);
      list.innerHTML = V.table(['Placa', 'Vehículo', 'Año', 'Color', 'Propietario', ''], rows, 'No se encontraron vehículos.');
    });
    this.bindActions(list, { historial: (id) => this.historial(id), editar: (id) => this.form(id), eliminar: (id) => this.eliminar(id) });
  }

  form(id = null) {
    const v = id ? SIGTA.Vehiculo.load(this.db, id) : new SIGTA.Vehiculo();
    const clientes = SIGTA.Cliente.all(this.db).sort((a, b) => a.nombreCompleto.localeCompare(b.nombreCompleto));
    this.V.modal({
      title: id ? 'Editar vehículo' : 'Registrar vehículo', body: SIGTA.ClienteView.vehiculoForm(v, clientes),
      onSubmit: (data) => {
        const nuevo = new SIGTA.Vehiculo({ ...v, ...data, id: v.id });
        const errors = nuevo.validate(this.db);
        if (Object.keys(errors).length) return errors;
        nuevo.save(this.db);
        this.V.toast(id ? 'Vehículo actualizado.' : 'Vehículo registrado correctamente.');
        this.refresh();
      },
    });
  }

  historial(id) {
    const v = SIGTA.Vehiculo.load(this.db, id), V = this.V, e = V.esc;
    const os = v.ordenes(this.db).sort((a, b) => b.id - a.id);
    V.modal({ title: `Historial · ${e(v.placa)}`, size: 'wide', body: `<p class="muted">${e(v.descripcion)} · Propietario: ${e(this.clienteNombre(v.id_cliente))}</p>
      ${V.table(['Orden', 'Fecha', 'Km', 'Diagnóstico', 'Estado'], os.map((o) => [`#${o.id}`, SIGTA.Utils.fmtDate(o.fecha_apertura), Number(o.kilometraje).toLocaleString(), e(o.diagnostico || 'Pendiente'), V.badge(o.estado)]), 'El vehículo no tiene órdenes registradas.')}` });
  }

  eliminar(id) {
    const v = SIGTA.Vehiculo.load(this.db, id);
    if (!v.canDelete(this.db)) return this.V.toast('No se puede eliminar: el vehículo tiene citas u órdenes registradas.', 'error');
    this.V.confirm(`¿Eliminar el vehículo <b>${this.V.esc(v.placa)}</b>?`, () => { v.delete(this.db); this.V.toast('Vehículo eliminado.'); this.refresh(); }, 'Eliminar');
  }
};
