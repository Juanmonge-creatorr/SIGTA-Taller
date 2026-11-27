/* Modelo Cita: aplica las reglas de negocio de la agenda del taller. */
window.SIGTA = window.SIGTA || {};

SIGTA.Cita = class Cita {
  static HORA_INICIO = 7;
  static HORA_FIN = 16;
  static CUPO_POR_HORA = 3;

  constructor({ id = null, id_vehiculo = null, fecha_hora = '', motivo = '', estado = 'Programada' } = {}) {
    Object.assign(this, { id, id_vehiculo: id_vehiculo ? Number(id_vehiculo) : null, fecha_hora: String(fecha_hora).replace('T', ' ').slice(0, 16), motivo, estado });
  }

  static load(db, id) { const r = db.table('citas').find(id); return r ? new Cita(r) : null; }

  validate(db) {
    const errors = SIGTA.Validator.validate(this, {
      id_vehiculo: ['required'],
      fecha_hora: ['required'],
      motivo: ['required', SIGTA.Validator.maxLen(200)],
    });
    if (!errors.fecha_hora) {
      const d = new Date(this.fecha_hora.replace(' ', 'T'));
      const h = d.getHours() + d.getMinutes() / 60;
      if (isNaN(d)) errors.fecha_hora = 'Fecha u hora inválida.';
      else if (d < new Date()) errors.fecha_hora = 'No se pueden programar citas en fechas u horas pasadas.';
      else if (d.getDay() === 0) errors.fecha_hora = 'El taller no atiende los domingos.';
      else if (h < Cita.HORA_INICIO || h > Cita.HORA_FIN) errors.fecha_hora = 'Horario de atención: 7:00 a. m. a 4:00 p. m.';
      else {
        const slot = this.fecha_hora.slice(0, 13);
        const ocupadas = db.table('citas').count((c) => c.estado === 'Programada' && c.fecha_hora.slice(0, 13) === slot && c.id !== this.id);
        if (ocupadas >= Cita.CUPO_POR_HORA) errors.fecha_hora = 'Ya hay 3 citas en esa hora. Elija otro horario.';
      }
    }
    if (!errors.id_vehiculo && db.table('citas').first((c) => c.id_vehiculo === this.id_vehiculo && c.estado === 'Programada' && c.id !== this.id)) {
      errors.id_vehiculo = 'Este vehículo ya tiene una cita programada.';
    }
    return errors;
  }

  save(db) {
    const row = { id_vehiculo: this.id_vehiculo, fecha_hora: this.fecha_hora, motivo: this.motivo, estado: this.estado };
    if (this.id) db.table('citas').update(this.id, row);
    else this.id = db.table('citas').insert(row).id;
    return this;
  }

  cancelar(db) { this.estado = 'Cancelada'; return this.save(db); }
  marcarAtendida(db) { this.estado = 'Atendida'; return this.save(db); }
};
