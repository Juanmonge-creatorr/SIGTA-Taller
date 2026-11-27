/* Controlador de Citas: agenda, programación, cancelación y apertura de orden. */
window.SIGTA = window.SIGTA || {};

SIGTA.CitaController = class CitaController extends SIGTA.Controller {
  index() {
    this.setTitle('Citas');
    const V = this.V, e = V.esc;
    const filtros = `<select id="f-estado" aria-label="Filtrar por estado"><option value="">Todos los estados</option><option selected>Programada</option><option>Atendida</option><option>Cancelada</option></select>`;
    this.el.innerHTML = V.toolbar({ placeholder: 'Buscar por placa, cliente o motivo', button: '+ Programar cita', filters: filtros }) + '<div class="card" id="list"></div>';
    document.getElementById('btn-nuevo').onclick = () => this.form();
    const list = document.getElementById('list'), fe = document.getElementById('f-estado'), q = document.getElementById('q');
    const draw = () => {
      const rows = this.db.table('citas').all().filter((c) => !fe.value || c.estado === fe.value)
        .map((c) => ({ c, v: SIGTA.Vehiculo.load(this.db, c.id_vehiculo) })).filter(({ v }) => v)
        .map(({ c, v }) => ({ c, v, cli: this.clienteNombre(v.id_cliente) }))
        .filter(({ c, v, cli }) => this.match(`${v.placa} ${cli} ${c.motivo}`, q.value))
        .sort((a, b) => (fe.value === 'Programada' ? a.c.fecha_hora.localeCompare(b.c.fecha_hora) : b.c.fecha_hora.localeCompare(a.c.fecha_hora)))
        .map(({ c, v, cli }) => [SIGTA.Utils.fmtDate(c.fecha_hora), `<b>${e(v.placa)}</b> ${e(v.marca)} ${e(v.modelo)}`, e(cli), e(c.motivo), V.badge(c.estado),
          c.estado === 'Programada' ? `<div class="actions"><button class="link" data-action="orden" data-id="${c.id}">Abrir orden</button><button class="link danger" data-action="cancelar" data-id="${c.id}">Cancelar</button></div>` : '']);
      list.innerHTML = V.table(['Fecha y hora', 'Vehículo', 'Cliente', 'Motivo', 'Estado', ''], rows, 'No hay citas con ese filtro.');
    };
    fe.onchange = draw; q.oninput = draw; draw();
    this.bindActions(list, {
      orden: (id) => this.app.controllers.ordenes.abrir(id),
      cancelar: (id) => {
        const c = SIGTA.Cita.load(this.db, id);
        V.confirm('¿Cancelar esta cita?', () => { c.cancelar(this.db); V.toast('Cita cancelada.'); this.refresh(); }, 'Cancelar cita');
      },
    });
  }

  form() {
    const V = this.V;
    const vehiculos = SIGTA.Vehiculo.all(this.db).map((v) => [v.id, `${v.placa} · ${v.marca} ${v.modelo} — ${this.clienteNombre(v.id_cliente)}`]);
    V.modal({
      title: 'Programar cita',
      body: `${V.field({ name: 'id_vehiculo', label: 'Vehículo', required: true, options: [['', '— Seleccione —'], ...vehiculos] })}
        ${V.field({ name: 'fecha_hora', label: 'Fecha y hora', type: 'datetime-local', required: true, hint: 'Lunes a sábado, 7:00 a. m. a 4:00 p. m. Máximo 3 citas por hora.' })}
        ${V.field({ name: 'motivo', label: 'Motivo de la visita', type: 'textarea', required: true, attrs: 'maxlength="200"' })}
        <p class="muted small">¿El cliente o el vehículo no están registrados? Regístrelos primero en Clientes y Vehículos.</p>`,
      onSubmit: (data) => {
        const cita = new SIGTA.Cita(data);
        const errors = cita.validate(this.db);
        if (Object.keys(errors).length) return errors;
        cita.save(this.db);
        V.toast('Cita programada correctamente.');
        this.refresh();
      },
    });
  }
};
