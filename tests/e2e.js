// Pruebas de punta a punta de SIGTA con Playwright.
// Recorre los flujos de cada rol, verifica las reglas de negocio y guarda capturas en tests/capturas.
// Uso: npm install playwright && npx playwright install chromium && node tests/e2e.js
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const OUT = path.join(__dirname, 'capturas');
fs.mkdirSync(OUT, { recursive: true });
const url = 'file://' + path.resolve(__dirname, '..', 'index.html');
const results = [];
const check = (name, cond) => { results.push(`${cond ? 'OK ' : 'FAIL'} ${name}`); };

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1366, height: 800 } });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  p.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  const shot = async (n) => { await p.waitForTimeout(250); await p.screenshot({ path: `${OUT}/${n}.png` }); };
  const submitModal = () => p.click('#modal-root button[type=submit]');
  const login = async (u, c = 'Taller2026*') => {
    await p.evaluate(() => { sessionStorage.clear(); location.hash = '#/inicio'; }); await p.reload(); await p.waitForSelector('#login-form');
    await p.fill('#f_usuario', u); await p.fill('#f_clave', c); await p.click('#login-form button[type=submit]');
  };
  const go = async (r) => { await p.evaluate((h) => (location.hash = h), r); await p.waitForTimeout(200); };

  await p.goto(url); await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); }); await p.goto(url);
  await shot('01_login');
  // Login: vacío, incorrecto, bloqueo
  await p.click('#login-form button[type=submit]'); check('login vacío muestra error', (await p.textContent('#app')).includes('Ingrese su usuario y contraseña'));
  await p.fill('#f_usuario', 'recepcion'); await p.fill('#f_clave', 'mala'); await p.click('#login-form button[type=submit]');
  check('login incorrecto cuenta intentos', (await p.textContent('#app')).includes('Le quedan 2 intento'));
  await shot('02_login_error');
  await login('admin'); await p.waitForSelector('.kpis');
  await shot('03_dashboard_admin');
  check('menú admin tiene Usuarios', (await p.textContent('nav')).includes('Usuarios'));

  // Clientes: validación y alta
  await go('#/clientes'); await shot('04_clientes');
  await p.click('#btn-nuevo'); await p.fill('#f_nombres', 'Pedro'); await p.fill('#f_apellidos', 'Sánchez Díaz'); await p.type('#f_dui', '1234567'); await p.type('#f_telefono', '00000000'); await p.fill('#f_correo', 'pedro@'); await submitModal();
  check('cliente: errores de DUI/teléfono/correo/dirección', (await p.$$('#modal-root .field.invalid')).length === 4);
  await shot('05_cliente_validacion');
  await p.fill('#f_dui', ''); await p.type('#f_dui', '051234567'); await p.fill('#f_telefono', ''); await p.type('#f_telefono', '71234567'); await p.fill('#f_correo', 'pedro.sanchez@gmail.com'); await p.fill('#f_direccion', 'Col. Escalón, San Salvador');
  check('máscara DUI agrega guion', (await p.inputValue('#f_dui')) === '05123456-7');
  await submitModal(); await p.waitForTimeout(300);
  check('cliente guardado', (await p.textContent('#list')).includes('Pedro Sánchez Díaz'));
  await shot('06_cliente_guardado');
  // DUI duplicado
  await p.click('#btn-nuevo'); await p.fill('#f_nombres', 'Ana'); await p.fill('#f_apellidos', 'López'); await p.type('#f_dui', '051234567'); await p.type('#f_telefono', '22223333'); await p.fill('#f_direccion', 'Santa Tecla'); await submitModal();
  check('DUI duplicado rechazado', (await p.textContent('#modal-root')).includes('Ya existe una persona registrada con este DUI'));
  await p.click('#modal-root [data-close]');

  // Vehículo
  await go('#/vehiculos'); await shot('07_vehiculos');
  await p.click('#btn-nuevo');
  const idPedro = await p.evaluate(() => app.db.table('personas').first((x) => x.dui === '05123456-7').id);
  await p.selectOption('#f_id_cliente', String(idPedro)); await p.fill('#f_placa', 'p999-888'); await p.fill('#f_anio', '1975'); await p.fill('#f_marca', 'Toyota'); await p.fill('#f_modelo', 'Corolla'); await submitModal();
  check('año inválido rechazado', (await p.textContent('#modal-root')).includes('Año entre 1980'));
  await shot('08_vehiculo_validacion');
  await p.fill('#f_anio', '2018'); await p.fill('#f_color', 'Gris'); await submitModal(); await p.waitForTimeout(200);
  check('vehículo guardado en mayúsculas', (await p.textContent('#list')).includes('P999-888'));

  // Cita
  await go('#/citas'); await shot('09_citas');
  const vid = await p.evaluate(() => app.db.table('vehiculos').first((v) => v.placa === 'P999-888').id);
  await p.click('#btn-nuevo'); await p.selectOption('#f_id_vehiculo', String(vid)); await p.fill('#f_fecha_hora', '2020-01-10T09:00'); await p.fill('#f_motivo', 'Luz de check engine encendida'); await submitModal();
  check('cita en el pasado rechazada', (await p.textContent('#modal-root')).includes('fechas u horas pasadas'));
  const futuro = await p.evaluate(() => { const d = new Date(); d.setDate(d.getDate() + 3); if (d.getDay() === 0) d.setDate(d.getDate() + 1); return d.toISOString().slice(0, 10); });
  await p.fill('#f_fecha_hora', `${futuro}T18:00`); await submitModal();
  check('cita fuera de horario rechazada', (await p.textContent('#modal-root')).includes('Horario de atención'));
  await p.fill('#f_fecha_hora', `${futuro}T09:00`); await shot('10_cita_form'); await submitModal(); await p.waitForTimeout(200);
  check('cita programada', (await p.textContent('#list')).includes('P999-888'));

  // Abrir orden desde cita
  const cid = await p.evaluate((v) => app.db.table('citas').first((c) => c.id_vehiculo === v && c.estado === 'Programada').id, vid);
  await p.click(`[data-action=orden][data-id="${cid}"]`); await p.fill('#f_kilometraje', '85000');
  const mecId = await p.evaluate(() => app.db.table('usuarios').first((u) => u.usuario === 'mecanico1').id_empleado);
  await p.selectOption('#f_id_mecanico', String(mecId)); await shot('11_abrir_orden'); await submitModal();
  await p.waitForSelector('.card-head'); await shot('12_orden_abierta');
  const oid = await p.evaluate(() => Number(location.hash.split('/')[2]));
  check('orden creada y cita atendida', await p.evaluate((c) => app.db.table('citas').find(c).estado === 'Atendida', cid));

  // Mecánico
  await login('mecanico1'); await p.waitForSelector('.kpis'); await shot('13_dashboard_mecanico');
  check('menú mecánico sin Clientes', !(await p.textContent('nav')).includes('Clientes'));
  await go('#/clientes'); await p.waitForTimeout(300);
  check('mecánico bloqueado en Clientes', (await p.evaluate(() => location.hash)) === '#/inicio');
  await go(`#/ordenes/${oid}`); await p.waitForSelector('#diag-form');
  await p.fill('#f_diagnostico', 'Sensor de oxígeno con lectura irregular y catalizador con baja eficiencia.'); await p.fill('#f_codigos_falla', 'P0420, X12'); await p.click('#diag-form button');
  check('código OBD inválido rechazado', (await p.textContent('#diag-form')).includes('Códigos OBD-II'));
  await p.fill('#f_codigos_falla', 'p0420, p0135'); await p.click('#diag-form button'); await p.waitForTimeout(200);
  await p.selectOption('#f_id_servicio', '1'); await p.click('#serv-form button'); await p.waitForTimeout(200);
  const sensor = await p.evaluate(() => app.db.table('repuestos').first((r) => r.codigo === 'SEN-O2'));
  await p.selectOption('#f_id_repuesto', String(sensor.id)); await p.fill('#f_cantidad', String(sensor.existencia + 5)); await p.click('#rep-form button');
  check('existencia insuficiente rechazada', (await p.textContent('#rep-form')).includes('Existencia insuficiente'));
  await shot('14_orden_validacion_stock');
  await p.fill('#f_cantidad', '1'); await p.click('#rep-form button'); await p.waitForTimeout(200);
  const ex2 = await p.evaluate((id) => app.db.table('repuestos').find(id).existencia, sensor.id);
  check('inventario descontado', ex2 === sensor.existencia - 1);
  await shot('15_orden_diagnostico');
  await p.click('#btn-cerrar'); await submitModal(); await p.waitForTimeout(300);
  check('orden finalizada', await p.evaluate((o) => app.db.table('ordenes').find(o).estado === 'Finalizada', oid));
  await shot('16_orden_cerrada');

  // Facturación
  await login('recepcion'); await p.waitForSelector('.kpis');
  await go('#/facturas'); await shot('17_facturacion');
  await p.click(`[data-action=generar][data-id="${oid}"]`); await submitModal();
  check('forma de pago obligatoria', (await p.textContent('#modal-root')).includes('Seleccione la forma de pago'));
  await p.selectOption('#f_forma_pago', 'Efectivo'); await shot('18_generar_factura'); await submitModal(); await p.waitForTimeout(400);
  check('factura emitida y mostrada', (await p.textContent('#modal-root')).includes('IVA (13 %)'));
  const fac = await p.evaluate((o) => app.db.table('facturas').first((f) => f.id_orden === o), oid);
  check('IVA 13% correcto', Math.abs(fac.iva - Math.round(fac.subtotal * 13) / 100) < 0.011 && Math.abs(fac.total - (fac.subtotal + fac.iva)) < 0.011);
  await shot('19_factura');

  // Admin: inventario, servicios, usuarios, reportes, perfil
  await login('admin'); await p.waitForSelector('.kpis');
  await go('#/repuestos'); await p.check('#f-bajo'); await shot('20_inventario');
  await go('#/servicios'); await shot('21_servicios');
  await go('#/usuarios'); await p.click('#btn-nuevo'); await p.fill('#f_nombres', 'Kevin'); await p.fill('#f_apellidos', 'Rivas'); await p.type('#f_dui', '061112223'); await p.type('#f_telefono', '78889999');
  await p.selectOption('#f_cargo', 'Mecánico'); await p.fill('#f_usuario', 'krivas'); await p.fill('#f_clave', 'abc'); await p.fill('#f_clave2', 'abd'); await submitModal();
  check('clave débil rechazada', (await p.textContent('#modal-root')).includes('Mínimo 8 caracteres'));
  await p.fill('#f_clave', 'Taller#2027'); await p.fill('#f_clave2', 'Taller#2027'); await submitModal(); await p.waitForTimeout(200);
  check('usuario creado', (await p.textContent('#list')).includes('krivas'));
  await shot('22_usuarios');
  await go('#/reportes'); await shot('23_reportes');
  await go('#/perfil'); await shot('24_perfil');
  await login('krivas', 'Taller#2027'); await p.waitForSelector('.kpis');
  check('nuevo usuario inicia sesión', (await p.textContent('nav')).includes('Órdenes'));

  // Móvil
  const m = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  m.on('pageerror', (e) => errs.push('mobile pageerror: ' + e.message));
  await m.goto(url); await m.evaluate(() => { localStorage.clear(); sessionStorage.clear(); }); await m.goto(url);
  await m.screenshot({ path: `${OUT}/25_movil_login.png` });
  await m.fill('#f_usuario', 'recepcion'); await m.fill('#f_clave', 'Taller2026*'); await m.click('#login-form button[type=submit]'); await m.waitForSelector('.kpis');
  await m.screenshot({ path: `${OUT}/26_movil_inicio.png` });
  await m.click('#menu-btn'); await m.waitForTimeout(300); await m.screenshot({ path: `${OUT}/27_movil_menu.png` });
  await m.click('nav a[href="#/clientes"]'); await m.waitForTimeout(400); await m.screenshot({ path: `${OUT}/28_movil_clientes.png` });
  const overflow = await m.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  check('móvil sin desbordamiento horizontal', !overflow);

  console.log(results.join('\n'));
  console.log('ERRORES JS:', errs.length ? errs : 'ninguno');
  console.log('RESUMEN:', results.filter((r) => r.startsWith('OK')).length, '/', results.length);
  await b.close();
})();
