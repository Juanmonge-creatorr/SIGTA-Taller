/* Controladores de Usuarios (administración de cuentas) y Perfil (cambio de contraseña). */
window.SIGTA = window.SIGTA || {};

SIGTA.UsuarioController = class UsuarioController extends SIGTA.Controller {
  index() {
    this.setTitle('Usuarios');
    const V = this.V, e = V.esc;
    this.el.innerHTML = V.toolbar({ placeholder: 'Buscar usuario o empleado', button: '+ Nuevo usuario' }) + '<div class="card" id="list"></div><p class="muted small">Las contraseñas se guardan cifradas con SHA-256 y nunca se muestran.</p>';
    document.getElementById('btn-nuevo').onclick = () => this.form();
    const list = document.getElementById('list');
    this.bindSearch((q) => {
      const rows = this.db.table('usuarios').all().map((u) => ({ u, emp: SIGTA.Empleado.load(this.db, u.id_empleado) }))
        .filter(({ u, emp }) => this.match(`${u.usuario} ${emp.nombreCompleto} ${u.rol}`, q))
        .map(({ u, emp }) => [`<b>${e(u.usuario)}</b>`, e(emp.nombreCompleto), e(u.rol), e(emp.especialidad || '—'), V.badge(u.activo ? 'Activo' : 'Inactivo'),
          u.id === this.auth.user.id ? '<span class="muted">Sesión actual</span>' : `<div class="actions"><button class="link" data-action="estado" data-id="${u.id}">${u.activo ? 'Desactivar' : 'Activar'}</button><button class="link" data-action="clave" data-id="${u.id}">Restablecer clave</button></div>`]);
      list.innerHTML = V.table(['Usuario', 'Empleado', 'Rol', 'Especialidad', 'Estado', ''], rows, 'No se encontraron usuarios.');
    });
    this.bindActions(list, {
      estado: (id) => { const u = SIGTA.Usuario.load(this.db, id); this.db.table('usuarios').update(id, { activo: u.activo ? 0 : 1 }); V.toast('Estado del usuario actualizado.'); this.refresh(); },
      clave: (id) => this.restablecer(id),
    });
  }

  form() {
    const V = this.V;
    V.modal({
      title: 'Nuevo usuario y empleado', size: 'wide',
      body: `<div class="grid2">${V.field({ name: 'nombres', label: 'Nombres', required: true })}${V.field({ name: 'apellidos', label: 'Apellidos', required: true })}
        ${V.field({ name: 'dui', label: 'DUI', required: true, placeholder: '00000000-0', attrs: 'maxlength="10" data-mask="dui"' })}${V.field({ name: 'telefono', label: 'Teléfono', required: true, placeholder: '7123-4567', attrs: 'maxlength="9" data-mask="tel"' })}
        ${V.field({ name: 'correo', label: 'Correo', type: 'email' })}${V.field({ name: 'cargo', label: 'Rol / cargo', required: true, options: [['', '— Seleccione —'], ...SIGTA.Empleado.CARGOS.map((c) => [c, c])] })}
        ${V.field({ name: 'especialidad', label: 'Especialidad', placeholder: 'Ej.: Frenos y suspensión' })}${V.field({ name: 'usuario', label: 'Nombre de usuario', required: true, attrs: 'maxlength="30" autocapitalize="none"' })}
        ${V.field({ name: 'clave', label: 'Contraseña', type: 'password', required: true, hint: 'Mín. 8 caracteres con mayúscula, minúscula, número y símbolo' })}${V.field({ name: 'clave2', label: 'Confirmar contraseña', type: 'password', required: true })}</div>`,
      onOpen: (form) => SIGTA.ClienteView.bindMasks(form),
      onSubmit: (data) => {
        const emp = new SIGTA.Empleado(data);
        const errors = { ...emp.validate(this.db), ...SIGTA.Validator.validate(data, { usuario: ['required', 'usuario'], clave: ['required', 'clave'], clave2: ['required', (v, d) => (v !== d.clave ? 'Las contraseñas no coinciden.' : null)] }) };
        if (!errors.usuario && SIGTA.Usuario.porNombre(this.db, data.usuario)) errors.usuario = 'Ese nombre de usuario ya existe.';
        if (Object.keys(errors).length) return errors;
        emp.save(this.db);
        this.db.table('usuarios').insert({ id_empleado: emp.id, usuario: data.usuario, clave_hash: SIGTA.Usuario.hash(data.clave), rol: data.cargo, activo: 1, intentos: 0, bloqueado_hasta: 0 });
        V.toast('Usuario creado correctamente.');
        this.refresh();
      },
    });
  }

  restablecer(id) {
    const u = SIGTA.Usuario.load(this.db, id), V = this.V;
    V.modal({
      title: `Restablecer contraseña · ${V.esc(u.usuario)}`,
      body: `${V.field({ name: 'clave', label: 'Nueva contraseña', type: 'password', required: true, hint: 'Mín. 8 caracteres con mayúscula, minúscula, número y símbolo' })}${V.field({ name: 'clave2', label: 'Confirmar contraseña', type: 'password', required: true })}`,
      onSubmit: (data) => {
        if (data.clave !== data.clave2) return { clave2: 'Las contraseñas no coinciden.' };
        try { u.cambiarClave(this.db, data.clave); } catch (err) { return { clave: err.message }; }
        u.limpiarIntentos(this.db);
        V.toast('Contraseña restablecida.');
      },
    });
  }
};

SIGTA.PerfilController = class PerfilController extends SIGTA.Controller {
  index() {
    this.setTitle('Mi perfil');
    const V = this.V, e = V.esc, u = this.auth.user, emp = u.empleado(this.db);
    this.el.innerHTML = `<div class="grid-detail"><div class="card"><h3>Datos del empleado</h3><div class="info">
      <div><small>Nombre</small><b>${e(emp.nombreCompleto)}</b></div><div><small>Usuario</small><b>${e(u.usuario)}</b></div>
      <div><small>Rol</small><b>${e(u.rol)}</b></div><div><small>Especialidad</small><b>${e(emp.especialidad || '—')}</b></div>
      <div><small>Teléfono</small><b>${e(emp.telefono)}</b></div><div><small>Correo</small><b>${e(emp.correo || '—')}</b></div></div></div>
      <div class="card"><h3>Cambiar contraseña</h3><form id="pwd" novalidate>
      ${V.field({ name: 'actual', label: 'Contraseña actual', type: 'password', required: true })}
      ${V.field({ name: 'clave', label: 'Nueva contraseña', type: 'password', required: true, hint: 'Mín. 8 caracteres con mayúscula, minúscula, número y símbolo' })}
      ${V.field({ name: 'clave2', label: 'Confirmar contraseña', type: 'password', required: true })}
      <button class="btn primary" type="submit">Actualizar contraseña</button></form></div></div>`;
    const form = document.getElementById('pwd');
    form.onsubmit = (ev) => {
      ev.preventDefault();
      const d = V.formData(form);
      const errors = SIGTA.Validator.validate(d, { actual: ['required', (v) => (v && !u.verificarClave(v) ? 'La contraseña actual no es correcta.' : null)], clave: ['required', 'clave'], clave2: ['required', (v) => (v !== d.clave ? 'Las contraseñas no coinciden.' : null)] });
      if (!V.showErrors(form, errors)) return;
      u.cambiarClave(this.db, d.clave);
      form.reset();
      V.toast('Contraseña actualizada correctamente.');
    };
  }
};
