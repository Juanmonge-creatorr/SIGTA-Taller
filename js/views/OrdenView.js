/* Vista del detalle de una orden de servicio y de la factura. */
window.SIGTA = window.SIGTA || {};

SIGTA.OrdenView = class OrdenView {
  static detalle({ orden, vehiculo, cliente, mecanico, servicios, repuestos, catalogo, inventario, totales, editable, puedeFacturar, factura }) {
    const V = SIGTA.View, e = V.esc, m = V.money;
    return `<a href="#/ordenes" class="back">← Volver a órdenes</a>
    <div class="card">
      <div class="card-head"><h2>Orden de servicio #${orden.id}</h2>${V.badge(orden.estado)}</div>
      <div class="info">
        <div><small>Vehículo</small><b>${e(vehiculo.placa)} · ${e(vehiculo.descripcion)}</b></div>
        <div><small>Cliente</small><b>${e(cliente ? cliente.nombreCompleto : '—')}</b></div>
        <div><small>Mecánico</small><b>${e(mecanico ? mecanico.nombreCompleto : '—')}</b></div>
        <div><small>Kilometraje</small><b>${Number(orden.kilometraje).toLocaleString()} km</b></div>
        <div><small>Apertura</small><b>${SIGTA.Utils.fmtDate(orden.fecha_apertura)}</b></div>
        <div><small>Cierre</small><b>${SIGTA.Utils.fmtDate(orden.fecha_cierre)}</b></div>
      </div>
    </div>
    <div class="grid-detail">
      <div class="card">
        <h3>Diagnóstico</h3>
        ${editable ? `<form id="diag-form" novalidate>
          ${V.field({ name: 'diagnostico', label: 'Diagnóstico', type: 'textarea', value: orden.diagnostico, required: true, attrs: 'maxlength="500"' })}
          ${V.field({ name: 'codigos_falla', label: 'Códigos de falla OBD-II (escáner)', value: orden.codigos_falla, placeholder: 'P0420, P0135', hint: 'Opcional. Formato: letra P, B, C o U y 4 dígitos.' })}
          <button class="btn primary" type="submit">Guardar diagnóstico</button></form>`
        : `<p>${e(orden.diagnostico || 'Sin diagnóstico registrado.')}</p><p><b>Códigos de falla:</b> ${e(orden.codigos_falla || '—')}</p>`}
      </div>
      <div class="card">
        <h3>Resumen</h3>
        <div class="totals"><div><span>Subtotal</span><b>${m(totales.subtotal)}</b></div><div><span>IVA (13 %)</span><b>${m(totales.iva)}</b></div><div class="big"><span>Total</span><b>${m(totales.total)}</b></div></div>
        ${editable ? '<button class="btn success block" id="btn-cerrar">✓ Trabajo terminado: cerrar orden</button>' : ''}
        ${puedeFacturar ? '<button class="btn primary block" id="btn-facturar">Generar factura</button>' : ''}
        ${factura ? `<button class="btn block" id="btn-ver-factura">Ver factura ${e(factura.numero)}</button>` : ''}
      </div>
    </div>
    <div class="card">
      <h3>Servicios</h3>
      ${V.table(['Servicio', 'Precio', ''], servicios.map((d) => [e(d.nombre), m(d.precio_aplicado), editable ? `<button class="link danger" data-action="quitar-serv" data-id="${d.id}">Quitar</button>` : '']), 'No se han agregado servicios.')}
      ${editable ? `<form class="inline-form" id="serv-form" novalidate>${V.field({ name: 'id_servicio', label: 'Agregar servicio', options: [['', '— Seleccione —'], ...catalogo.map((s) => [s.id, `${s.nombre} (${m(s.precio)})`])] })}<button class="btn" type="submit">Agregar</button></form>` : ''}
    </div>
    <div class="card">
      <h3>Repuestos utilizados</h3>
      ${V.table(['Código', 'Repuesto', 'Cant.', 'P. unitario', 'Total', ''], repuestos.map((d) => [e(d.codigo), e(d.descripcion), d.cantidad, m(d.precio_unitario), m(d.cantidad * d.precio_unitario), editable ? `<button class="link danger" data-action="quitar-rep" data-id="${d.id}">Quitar</button>` : '']), 'No se han utilizado repuestos.')}
      ${editable ? `<form class="inline-form" id="rep-form" novalidate>${V.field({ name: 'id_repuesto', label: 'Agregar repuesto', options: [['', '— Seleccione —'], ...inventario.map((r) => [r.id, `${r.codigo} · ${r.descripcion} — existencia ${r.existencia}`])] })}
        ${V.field({ name: 'cantidad', label: 'Cantidad', type: 'number', value: '1', attrs: 'min="1" step="1"' })}<button class="btn" type="submit">Agregar</button></form>` : ''}
    </div>`;
  }

  static factura({ factura, orden, vehiculo, cliente, servicios, repuestos }) {
    const V = SIGTA.View, e = V.esc, m = V.money;
    const lineas = [...servicios.map((d) => [e(d.nombre), 1, m(d.precio_aplicado), m(d.precio_aplicado)]), ...repuestos.map((d) => [e(d.descripcion), d.cantidad, m(d.precio_unitario), m(d.cantidad * d.precio_unitario)])];
    return `<div class="invoice" id="invoice">
      <div class="inv-head"><div><b>Taller Automotriz El Pistón</b><br><small>Col. Escalón, San Salvador · Tel. 2222-0000</small></div>
        <div class="right"><b>${e(factura.numero)}</b><br><small>${SIGTA.Utils.fmtDate(factura.fecha)}</small></div></div>
      <div class="info"><div><small>Cliente</small><b>${e(cliente ? cliente.nombreCompleto : '—')}</b></div><div><small>DUI</small><b>${e(cliente ? cliente.dui : '—')}</b></div>
        <div><small>Vehículo</small><b>${e(vehiculo.placa)} ${e(vehiculo.marca)} ${e(vehiculo.modelo)}</b></div><div><small>Orden</small><b>#${orden.id}</b></div><div><small>Forma de pago</small><b>${e(factura.forma_pago)}</b></div></div>
      ${V.table(['Descripción', 'Cant.', 'P. unitario', 'Total'], lineas)}
      <div class="totals"><div><span>Subtotal</span><b>${m(factura.subtotal)}</b></div><div><span>IVA (13 %)</span><b>${m(factura.iva)}</b></div><div class="big"><span>Total</span><b>${m(factura.total)}</b></div></div></div>
      <button type="button" class="btn" id="btn-print">🖨 Imprimir</button>`;
  }
};
