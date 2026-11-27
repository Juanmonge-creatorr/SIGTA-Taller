/* Vistas generales: inicio de sesión y estructura principal (menú lateral, encabezado). */
window.SIGTA = window.SIGTA || {};

SIGTA.LayoutView = class LayoutView {
  static MENU = {
    inicio: ['Inicio', '🏠'], clientes: ['Clientes', '👥'], vehiculos: ['Vehículos', '🚗'], citas: ['Citas', '📅'],
    ordenes: ['Órdenes de servicio', '🔧'], facturas: ['Facturación', '🧾'], repuestos: ['Inventario', '📦'],
    servicios: ['Catálogo de servicios', '🛠️'], usuarios: ['Usuarios', '🔐'], reportes: ['Reportes', '📊'],
  };

  static login(error = '') {
    const e = SIGTA.Utils.esc;
    return `<div class="login">
      <section class="login-brand"><div class="logo">🔧</div><h1>SIGTA</h1><p>Sistema de Gestión del Taller Automotriz El Pistón</p>
        <ul><li>Clientes, vehículos e historial</li><li>Citas y órdenes de servicio</li><li>Diagnóstico con escáner OBD-II</li><li>Inventario y facturación con IVA</li></ul></section>
      <form class="login-card" id="login-form" novalidate autocomplete="off">
        <h2>Iniciar sesión</h2><p class="muted">Ingrese sus credenciales para continuar.</p>
        ${SIGTA.View.field({ name: 'usuario', label: 'Usuario', placeholder: 'Ej.: recepcion', attrs: 'maxlength="30" autocapitalize="none"' })}
        ${SIGTA.View.field({ name: 'clave', label: 'Contraseña', type: 'password', placeholder: '••••••••', attrs: 'maxlength="40"' })}
        ${error ? `<div class="alert error">${e(error)}</div>` : ''}
        <button class="btn primary block" type="submit">Ingresar</button>
        <p class="hint center">Usuarios de prueba: admin · recepcion · mecanico1 — contraseña: Taller2026*</p>
      </form></div>`;
  }

  static shell(auth, db, route) {
    const e = SIGTA.Utils.esc;
    const emp = auth.user.empleado(db);
    const items = Object.entries(LayoutView.MENU).filter(([k]) => auth.can(k));
    return `<div class="shell">
      <aside class="sidebar" id="sidebar">
        <div class="brand"><span>🔧</span> SIGTA</div>
        <nav>${items.map(([k, [t, i]]) => `<a href="#/${k}" class="${k === route ? 'active' : ''}"><span class="ico">${i}</span>${t}</a>`).join('')}</nav>
        <div class="me"><div class="avatar">${e(emp.nombres[0])}</div><div><b>${e(emp.nombreCompleto)}</b><small>${e(auth.rol)}</small></div></div>
        <div class="side-links"><a href="#/perfil">Mi perfil</a><a href="#" id="logout">Cerrar sesión</a></div>
      </aside>
      <div class="backdrop" id="backdrop"></div>
      <main class="main">
        <header class="topbar"><button class="icon-btn menu-btn" id="menu-btn" aria-label="Abrir menú">☰</button>
          <div><h1 id="page-title"></h1><div class="crumb">Taller Automotriz El Pistón · ${new Date().toLocaleDateString('es-SV', { dateStyle: 'long' })}</div></div></header>
        <section id="view" class="content"></section>
      </main></div>`;
  }
};
