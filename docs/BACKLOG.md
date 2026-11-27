# Product Backlog — SIGTA (Fase 3)

**Producto:** SIGTA · Sistema de Gestión del Taller Automotriz El Pistón
**Product Owner / Scrum Master / Equipo de desarrollo:** Juan Carlos Monge Ventura (MV253544)
**Estimación:** puntos de historia (escala Fibonacci: 1, 2, 3, 5, 8)
**Definición de terminado (DoD):** la historia cumple sus criterios de aceptación, valida los datos de entrada, no muestra errores en consola, funciona en escritorio y en celular, y está subida a GitHub.

## Roles del sistema

| Rol | Puede usar |
|---|---|
| Administrador | Todos los módulos |
| Recepcionista | Clientes, Vehículos, Citas, Órdenes, Facturación |
| Mecánico | Sus órdenes asignadas e Inventario (consulta) |

## Sprint 1 — Acceso y registro de clientes (18 pts)

**Objetivo:** que el personal pueda entrar al sistema según su rol y registrar clientes con sus vehículos.

| ID | Historia de usuario | Pts | Criterios de aceptación |
|---|---|---|---|
| HU-01 | Como **empleado** quiero iniciar sesión con usuario y contraseña para usar solo las opciones de mi rol. | 5 | Contraseña guardada con SHA-256 · menú distinto por rol · ruta sin permiso redirige al inicio |
| HU-02 | Como **administrador** quiero que una cuenta se bloquee tras 3 intentos fallidos para proteger el sistema. | 3 | Muestra intentos restantes · bloqueo de 1 minuto · usuario inactivo no entra |
| HU-03 | Como **recepcionista** quiero registrar, editar, buscar y eliminar clientes para tener sus datos al día. | 5 | DUI `00000000-0` único · teléfono `0000-0000` que inicia con 2, 6 o 7 · correo válido · no elimina clientes con vehículos |
| HU-04 | Como **recepcionista** quiero registrar los vehículos de cada cliente. | 3 | Placa `P123-456` única · VIN de 17 caracteres único · año entre 1980 y el próximo año |
| HU-05 | Como **recepcionista** quiero ver el historial de servicios de un vehículo. | 2 | Lista de órdenes con fecha, kilometraje, diagnóstico y estado |

## Sprint 2 — Citas y órdenes de servicio (23 pts)

**Objetivo:** cubrir el flujo del taller desde la cita hasta el cierre de la orden.

| ID | Historia de usuario | Pts | Criterios de aceptación |
|---|---|---|---|
| HU-06 | Como **recepcionista** quiero programar citas para organizar la llegada de vehículos. | 5 | Lunes a sábado de 7:00 a. m. a 4:00 p. m. · sin fechas pasadas · máximo 3 citas por hora · una cita programada por vehículo · cancelar cita |
| HU-07 | Como **recepcionista** quiero abrir una orden de servicio desde una cita y asignar un mecánico. | 5 | Una sola orden abierta por vehículo · el kilometraje no puede ser menor al último registrado · la cita pasa a "Atendida" |
| HU-08 | Como **mecánico** quiero registrar el diagnóstico y los códigos del escáner OBD-II. | 3 | Diagnóstico obligatorio · códigos con formato `P0420` (P, B, C o U + 4 dígitos) |
| HU-09 | Como **mecánico** quiero agregar servicios y repuestos a la orden para calcular el costo. | 8 | No permite usar más repuestos de los que hay en existencia · descuenta el inventario y lo devuelve al quitar el repuesto · totales en tiempo real |
| HU-10 | Como **mecánico** quiero cerrar la orden cuando termino el trabajo. | 2 | Exige diagnóstico y al menos un servicio · registra fecha de cierre · orden finalizada no se edita |

## Sprint 3 — Facturación, administración y reportes (30 pts)

**Objetivo:** cobrar los servicios y dar al administrador control y visibilidad del taller.

| ID | Historia de usuario | Pts | Criterios de aceptación |
|---|---|---|---|
| HU-11 | Como **recepcionista** quiero emitir la factura de una orden finalizada. | 5 | Solo órdenes finalizadas · una factura por orden · IVA 13 % · número correlativo `F-AAAA-0000` · forma de pago obligatoria |
| HU-12 | Como **recepcionista** quiero imprimir la factura para entregarla al cliente. | 2 | Vista de impresión sin menú ni botones |
| HU-13 | Como **administrador** quiero controlar el inventario de repuestos. | 3 | Registrar entradas · alerta "Reabastecer" bajo el mínimo · código único · precio mayor que cero |
| HU-14 | Como **administrador** quiero administrar el catálogo de servicios y sus precios. | 2 | Nombre único · precio válido |
| HU-15 | Como **administrador** quiero crear usuarios para los empleados y activarlos o desactivarlos. | 5 | Contraseña segura (8+ caracteres, mayúscula, minúscula, número y símbolo) · usuario único · restablecer contraseña · no puede desactivarse a sí mismo |
| HU-16 | Como **empleado** quiero cambiar mi contraseña. | 2 | Pide la contraseña actual · la nueva debe ser segura y confirmarse |
| HU-17 | Como **usuario** quiero un panel de inicio con los indicadores de mi rol. | 3 | Recepción: citas, órdenes abiertas, pendientes de facturar · Mecánico: sus órdenes · Admin: total facturado |
| HU-18 | Como **administrador** quiero reportes del taller para tomar decisiones. | 5 | Productividad por mecánico · ventas por forma de pago y por mes · servicios más solicitados · repuestos por reabastecer |
| HU-19 | Como **usuario** quiero usar el sistema desde el celular. | 3 | Menú tipo hamburguesa · tablas convertidas en tarjetas · sin desplazamiento horizontal |

## Resumen

| Sprint | Historias | Puntos |
|---|---|---|
| Sprint 1 | HU-01 a HU-05 | 18 |
| Sprint 2 | HU-06 a HU-10 | 23 |
| Sprint 3 | HU-11 a HU-19 | 30 |
| **Total** | **19 historias** | **71** |
