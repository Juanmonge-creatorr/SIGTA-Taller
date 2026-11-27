/* Controladores de Inventario de repuestos y Catálogo de servicios. */
window.SIGTA = window.SIGTA || {};

SIGTA.RepuestoController = class RepuestoController extends SIGTA.Controller {
  get admin() { return this.auth.rol === 'Administrador'; }

  index() {
    this.setTitle('Inventario de repuestos');
    const V = this.V, e = V.esc;
    const filtros = '<label class="check"><input type="checkbox" id="f-bajo"> Solo bajo mínimo</label>';
    this.el.innerHTML = V.toolbar({ placeholder: 'Buscar por código o descripción', button: this.admin ? '+ Nuevo repuesto' : '', filters: filtros }) + '<div class="card" id="list"></div>';
    if (this.admin) document.getElementById('btn-nuevo').onclick = () => this.form();
    const list = document.getElementById('list'), fb = document.getElementById('f-bajo'), q = document.getElementById('q');
    const draw = () => {
      const rows = this.db.table('repuestos').all().map((r) => new SIGTA.Repuesto(r))
        .filter((r) => (!fb.checked || r.bajoMinimo) && this.match(`${r.codigo} ${r.descripcion}`, q.value))
        .sort((a, b) => a.descripcion.localeCompare(b.descripcion))
        .map((r) => [e(r.codigo), e(r.descripcion), V.money(r.precio_venta), `<b>${r.existencia}</b>`, r.stock_minimo, V.badge(r.bajoMinimo ? 'Reabastecer' : 'Disponible'),
          this.admin ? `<div class="actions"><button class="link" data-action="entrada" data-id="${r.id}">Entrada</button><button class="link" data-action="editar" data-id="${r.id}">Editar</button></div>` : '']);
      list.innerHTML = V.table(['Código', 'Descripción', 'Precio', 'Existencia', 'Mínimo', 'Estado', ''], rows, 'No se encontraron repuestos.');
    };
    fb.onchange = draw; q.oninput = draw; draw();
    this.bindActions(list, { entrada: (id) => this.entrada(id), editar: (id) => this.form(id) });
  }

  form(id = null) {
    const r = id ? SIGTA.Repuesto.load(this.db, id) : new SIGTA.Repuesto();
    const V = this.V;
    V.modal({
      title: id ? 'Editar repuesto' : 'Nuevo repuesto',
      body: `<div class="grid2">${V.field({ name: 'codigo', label: 'Código', value: r.codigo, required: true, attrs: 'maxlength="20" style="text-transform:uppercase"' })}
        ${V.field({ name: 'precio_venta', label: 'Precio de venta ($)', value: r.precio_venta, required: true, type: 'number', attrs: 'min="0.01" step="0.01"' })}
        ${V.field({ name: 'descripcion', label: 'Descripción', value: r.descripcion, required: true, full: true, attrs: 'maxlength="100"' })}
        ${V.field({ name: 'existencia', label: 'Existencia', value: r.existencia, required: true, type: 'number', attrs: `min="0" step="1" ${id ? 'readonly' : ''}`, hint: id ? 'Use "Entrada" para aumentar la existencia.' : '' })}
        ${V.field({ name: 'stock_minimo', label: 'Stock mínimo', value: r.stock_minimo, required: true, type: 'number', attrs: 'min="0" step="1"' })}</div>`,
      onSubmit: (data) => {
        const nuevo = new SIGTA.Repuesto({ ...r, ...data, id: r.id });
        const errors = nuevo.validate(this.db);
        if (Object.keys(errors).length) return errors;
        nuevo.save(this.db);
        V.toast(id ? 'Repuesto actualizado.' : 'Repuesto registrado.');
        this.refresh();
      },
    });
  }

  entrada(id) {
    const r = SIGTA.Repuesto.load(this.db, id), V = this.V;
    V.modal({
      title: `Entrada de inventario · ${V.esc(r.descripcion)}`,
      body: `<p>Existencia actual: <b>${r.existencia}</b></p>${V.field({ name: 'cantidad', label: 'Cantidad que ingresa', required: true, type: 'number', attrs: 'min="1" step="1"' })}`,
      onSubmit: (data) => {
        const errors = SIGTA.Validator.validate(data, { cantidad: ['required', 'entero', 'positivo'] });
        if (Object.keys(errors).length) return errors;
        r.ajustarExistencia(this.db, Number(data.cantidad));
        V.toast(`Inventario actualizado: ${r.existencia} unidades.`);
        this.refresh();
      },
    });
  }
};

SIGTA.ServicioController = class ServicioController extends SIGTA.Controller {
  index() {
    this.setTitle('Catálogo de servicios');
    const V = this.V, e = V.esc;
    this.el.innerHTML = V.toolbar({ placeholder: 'Buscar servicio', button: '+ Nuevo servicio' }) + '<div class="card" id="list"></div>';
    document.getElementById('btn-nuevo').onclick = () => this.form();
    const list = document.getElementById('list');
    this.bindSearch((q) => {
      const rows = this.db.table('servicios').all().filter((s) => this.match(s.nombre, q))
        .map((s) => [e(s.nombre), V.money(s.precio), this.db.table('det_serv').count((d) => d.id_servicio === s.id), `<button class="link" data-action="editar" data-id="${s.id}">Editar</button>`]);
      list.innerHTML = V.table(['Servicio', 'Precio', 'Veces realizado', ''], rows, 'No se encontraron servicios.');
    });
    this.bindActions(list, { editar: (id) => this.form(id) });
  }

  form(id = null) {
    const s = new SIGTA.Servicio(id ? this.db.table('servicios').find(id) : {}), V = this.V;
    V.modal({
      title: id ? 'Editar servicio' : 'Nuevo servicio',
      body: `${V.field({ name: 'nombre', label: 'Nombre del servicio', value: s.nombre, required: true, attrs: 'maxlength="80"' })}${V.field({ name: 'precio', label: 'Precio ($)', value: s.precio, required: true, type: 'number', attrs: 'min="0.01" step="0.01"' })}`,
      onSubmit: (data) => {
        const nuevo = new SIGTA.Servicio({ ...data, id: s.id });
        const errors = nuevo.validate(this.db);
        if (Object.keys(errors).length) return errors;
        nuevo.save(this.db);
        V.toast('Servicio guardado.');
        this.refresh();
      },
    });
  }
};
