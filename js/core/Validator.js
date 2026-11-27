/* Validación de datos de entrada. Cada regla devuelve un mensaje de error o null. */
window.SIGTA = window.SIGTA || {};

SIGTA.Validator = class Validator {
  static rules = {
    required: (v) => (v === undefined || v === null || String(v).trim() === '' ? 'Este campo es obligatorio.' : null),
    text: (v) => (v && !/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ' .-]{2,60}$/.test(v) ? 'Use solo letras (2 a 60 caracteres).' : null),
    dui: (v) => (v && !/^\d{8}-\d$/.test(v) ? 'Formato de DUI inválido. Ej.: 05123456-7' : null),
    telefono: (v) => (v && !/^[267]\d{3}-\d{4}$/.test(v) ? 'Formato 0000-0000 que inicie con 2, 6 o 7. Ej.: 7123-4567' : null),
    email: (v) => (v && !/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(v) ? 'Correo electrónico inválido.' : null),
    placa: (v) => (v && !/^[A-Z]{1,2}\d{3}-\d{3}$/i.test(v) ? 'Formato de placa inválido. Ej.: P123-456' : null),
    vin: (v) => (v && !/^[A-HJ-NPR-Z0-9]{17}$/i.test(v) ? 'El VIN debe tener 17 caracteres (sin I, O ni Q).' : null),
    anio: (v) => (v && (!/^\d{4}$/.test(v) || +v < 1980 || +v > new Date().getFullYear() + 1) ? `Año entre 1980 y ${new Date().getFullYear() + 1}.` : null),
    entero: (v) => (v !== '' && v != null && !/^\d+$/.test(String(v)) ? 'Ingrese un número entero positivo.' : null),
    positivo: (v) => (v !== '' && v != null && !(Number(v) > 0) ? 'Debe ser mayor que cero.' : null),
    decimal: (v) => (v !== '' && v != null && !/^\d+(\.\d{1,2})?$/.test(String(v)) ? 'Ingrese un monto válido (máx. 2 decimales).' : null),
    usuario: (v) => (v && !/^[a-z0-9._]{4,30}$/.test(v) ? 'Entre 4 y 30 caracteres: minúsculas, números, punto o guion bajo.' : null),
    clave: (v) => (v && !/^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/.test(v) ? 'Mínimo 8 caracteres con mayúscula, minúscula, número y símbolo.' : null),
  };

  /**
   * Valida un objeto contra un esquema { campo: ['required', 'dui', ...] }.
   * Devuelve un objeto { campo: mensaje } vacío si todo es correcto.
   */
  static validate(data, schema) {
    const errors = {};
    for (const [field, list] of Object.entries(schema)) {
      for (const rule of list) {
        const fn = typeof rule === 'function' ? rule : Validator.rules[rule];
        const msg = fn(data[field], data);
        if (msg) { errors[field] = msg; break; }
      }
    }
    return errors;
  }

  static maxLen(n) { return (v) => (v && String(v).length > n ? `Máximo ${n} caracteres.` : null); }
  static min(n, msg) { return (v) => (v !== '' && v != null && Number(v) < n ? msg || `Debe ser mayor o igual a ${n}.` : null); }
};
