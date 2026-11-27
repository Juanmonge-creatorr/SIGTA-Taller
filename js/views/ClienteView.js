/* Vistas de Clientes y Vehículos. */
window.SIGTA = window.SIGTA || {};

SIGTA.ClienteView = class ClienteView {
  static form(c = {}) {
    const f = SIGTA.View.field;
    return `<div class="grid2">
      ${f({ name: 'nombres', label: 'Nombres', value: c.nombres, required: true, attrs: 'maxlength="60"' })}
      ${f({ name: 'apellidos', label: 'Apellidos', value: c.apellidos, required: true, attrs: 'maxlength="60"' })}
      ${f({ name: 'dui', label: 'DUI', value: c.dui, required: true, placeholder: '00000000-0', hint: '8 dígitos, guion y 1 dígito', attrs: 'maxlength="10" inputmode="numeric" data-mask="dui"' })}
      ${f({ name: 'telefono', label: 'Teléfono', value: c.telefono, required: true, placeholder: '7123-4567', hint: 'Inicia con 2, 6 o 7', attrs: 'maxlength="9" inputmode="numeric" data-mask="tel"' })}
      ${f({ name: 'correo', label: 'Correo electrónico', value: c.correo, type: 'email', placeholder: 'nombre@correo.com', attrs: 'maxlength="80"' })}
      ${f({ name: 'direccion', label: 'Dirección', value: c.direccion, required: true, attrs: 'maxlength="150"' })}</div>`;
  }

  static vehiculoForm(v = {}, clientes = []) {
    const f = SIGTA.View.field;
    return `<div class="grid2">
      ${f({ name: 'id_cliente', label: 'Propietario', value: v.id_cliente, required: true, options: [['', '— Seleccione —'], ...clientes.map((c) => [c.id, c.nombreCompleto])], full: true })}
      ${f({ name: 'placa', label: 'Placa', value: v.placa, required: true, placeholder: 'P123-456', attrs: 'maxlength="8" style="text-transform:uppercase"' })}
      ${f({ name: 'anio', label: 'Año', value: v.anio, required: true, type: 'number', attrs: 'min="1980" max="2027"' })}
      ${f({ name: 'marca', label: 'Marca', value: v.marca, required: true, attrs: 'maxlength="30" list="marcas"' })}
      ${f({ name: 'modelo', label: 'Modelo', value: v.modelo, required: true, attrs: 'maxlength="30"' })}
      ${f({ name: 'color', label: 'Color', value: v.color, attrs: 'maxlength="20"' })}
      ${f({ name: 'vin', label: 'VIN (opcional)', value: v.vin, hint: '17 caracteres', attrs: 'maxlength="17" style="text-transform:uppercase"' })}</div>
      <datalist id="marcas">${['Toyota', 'Nissan', 'Honda', 'Mazda', 'Hyundai', 'Kia', 'Mitsubishi', 'Chevrolet', 'Ford', 'Suzuki'].map((m) => `<option value="${m}">`).join('')}</datalist>`;
  }

  /** Máscaras de entrada: agregan el guion automáticamente mientras el usuario escribe. */
  static bindMasks(form) {
    form.querySelectorAll('[data-mask]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const d = inp.value.replace(/\D/g, '');
        inp.value = inp.dataset.mask === 'dui' ? (d.length > 8 ? `${d.slice(0, 8)}-${d.slice(8, 9)}` : d) : (d.length > 4 ? `${d.slice(0, 4)}-${d.slice(4, 8)}` : d);
      });
    });
  }
};
