/* Clase base de las vistas: componentes reutilizables de interfaz (tablas, formularios, modales, avisos). */
window.SIGTA = window.SIGTA || {};

SIGTA.View = class View {
  static esc = SIGTA.Utils.esc;
  static money = SIGTA.Utils.money;

  static badge(text) {
    const cls = SIGTA.Utils.normalize(text).replace(/\s+/g, '');
    return `<span class="badge b-${cls}">${View.esc(text)}</span>`;
  }

  /** Tabla responsiva: en celular cada fila se muestra como tarjeta usando data-label. */
  static table(cols, rows, empty = 'No hay registros para mostrar.') {
    if (!rows.length) return `<div class="empty">${View.esc(empty)}</div>`;
    return `<div class="table-wrap"><table class="tbl"><thead><tr>${cols.map((c) => `<th>${c}</th>`).join('')}</tr></thead>
      <tbody>${rows.map((r) => `<tr>${r.map((cell, i) => `<td data-label="${View.esc(String(cols[i]).replace(/<[^>]+>/g, ''))}">${cell ?? ''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }

  /** Campo de formulario con etiqueta, ayuda y espacio para el mensaje de error. */
  static field({ name, label, value = '', type = 'text', required = false, placeholder = '', hint = '', options = null, attrs = '', full = false }) {
    const id = `f_${name}`;
    const req = required ? '<span class="req">*</span>' : '';
    let input;
    if (options) {
      input = `<select id="${id}" name="${name}" ${attrs}>${options.map(([v, t]) => `<option value="${View.esc(v)}" ${String(v) === String(value) ? 'selected' : ''}>${View.esc(t)}</option>`).join('')}</select>`;
    } else if (type === 'textarea') {
      input = `<textarea id="${id}" name="${name}" rows="3" placeholder="${View.esc(placeholder)}" ${attrs}>${View.esc(value)}</textarea>`;
    } else {
      input = `<input id="${id}" name="${name}" type="${type}" value="${View.esc(value)}" placeholder="${View.esc(placeholder)}" ${attrs}>`;
    }
    return `<div class="field ${full ? 'full' : ''}" data-field="${name}"><label for="${id}">${label} ${req}</label>${input}
      ${hint ? `<small class="hint">${View.esc(hint)}</small>` : ''}<small class="error-msg"></small></div>`;
  }

  static showErrors(form, errors) {
    form.querySelectorAll('.field').forEach((f) => { f.classList.remove('invalid'); f.querySelector('.error-msg').textContent = ''; });
    let first = null;
    for (const [name, msg] of Object.entries(errors)) {
      const f = form.querySelector(`[data-field="${name}"]`);
      if (f) { f.classList.add('invalid'); f.querySelector('.error-msg').textContent = msg; first = first || f; }
    }
    if (first) first.querySelector('input,select,textarea')?.focus();
    return Object.keys(errors).length === 0;
  }

  static formData(form) {
    const data = Object.fromEntries(new FormData(form).entries());
    for (const k in data) data[k] = typeof data[k] === 'string' ? data[k].trim() : data[k];
    return data;
  }

  /**
   * Abre un modal. onSubmit(data, form) devuelve: un objeto de errores por campo, un texto de error, o nada si todo salió bien.
   */
  static modal({ title, body, onSubmit = null, submitText = 'Guardar', size = '', onOpen = null }) {
    const root = document.getElementById('modal-root');
    root.innerHTML = `<div class="overlay" role="dialog" aria-modal="true"><div class="dialog ${size}">
      <div class="dialog-head"><h3>${title}</h3><button type="button" class="icon-btn" data-close aria-label="Cerrar">✕</button></div>
      <form class="dialog-body" novalidate>${body}<div class="form-alert"></div>
      <div class="dialog-actions"><button type="button" class="btn" data-close>${onSubmit ? 'Cancelar' : 'Cerrar'}</button>
      ${onSubmit ? `<button type="submit" class="btn primary">${submitText}</button>` : ''}</div></form></div></div>`;
    const form = root.querySelector('form');
    const overlay = root.querySelector('.overlay');
    // Solo cierra si este modal sigue abierto (una acción pudo abrir otro modal encima).
    const close = () => { if (root.contains(overlay)) root.innerHTML = ''; document.removeEventListener('keydown', esc); };
    const esc = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', esc);
    root.querySelectorAll('[data-close]').forEach((b) => (b.onclick = close));
    root.querySelector('.overlay').addEventListener('mousedown', (e) => { if (e.target.classList.contains('overlay')) close(); });
    form.onsubmit = (e) => {
      e.preventDefault();
      if (!onSubmit) return close();
      const alertBox = form.querySelector('.form-alert');
      alertBox.innerHTML = '';
      let result;
      try { result = onSubmit(View.formData(form), form); } catch (err) { result = err.message; }
      if (typeof result === 'string') { alertBox.innerHTML = `<div class="alert error">${View.esc(result)}</div>`; return; }
      if (result && typeof result === 'object' && !View.showErrors(form, result)) {
        alertBox.innerHTML = '<div class="alert error">Revise los campos marcados en rojo.</div>';
        return;
      }
      if (result !== false) close();
    };
    const firstInput = form.querySelector('input:not([type=hidden]),select,textarea');
    // Enfoca el primer campo, salvo que el usuario ya esté escribiendo en otro.
    if (firstInput) setTimeout(() => { if (!form.contains(document.activeElement)) firstInput.focus(); }, 30);
    if (onOpen) onOpen(form, close);
    return { form, close };
  }

  static confirm(message, onYes, yesText = 'Sí, continuar') {
    View.modal({ title: 'Confirmar acción', body: `<p>${message}</p>`, submitText: yesText, onSubmit: () => { onYes(); } });
  }

  static toast(message, type = 'ok') {
    const root = document.getElementById('toast-root');
    if (!root) return;
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = message;
    root.appendChild(el);
    setTimeout(() => el.classList.add('hide'), 2800);
    setTimeout(() => el.remove(), 3300);
  }

  static toolbar({ placeholder, button = '', filters = '' }) {
    return `<div class="toolbar"><div class="search"><input id="q" type="search" placeholder="${View.esc(placeholder)}" aria-label="Buscar"></div>${filters}${button ? `<button class="btn primary" id="btn-nuevo">${button}</button>` : ''}</div>`;
  }
};
