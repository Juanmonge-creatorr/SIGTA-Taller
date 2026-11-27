# Cómo armar el tablero de Trello (≈ 20 minutos)

## 1. Crear el tablero

1. Entre a trello.com y cree un tablero llamado **SIGTA · Taller El Pistón (Fase 3)**.
2. Cree estas listas, de izquierda a derecha:
   - Product Backlog
   - Sprint 1
   - Sprint 2
   - Sprint 3
   - En progreso
   - Hecho
   - Burndown

## 2. Crear las tarjetas de golpe

En Trello, si pega varias líneas dentro de **"Añadir una tarjeta"**, le pregunta si quiere crear **una tarjeta por línea**. Elija esa opción. Copie cada bloque en la lista indicada.

**Lista "Sprint 1"**

```
HU-01 · Iniciar sesión según mi rol (5 pts)
HU-02 · Bloqueo tras 3 intentos fallidos (3 pts)
HU-03 · Registrar, editar y buscar clientes (5 pts)
HU-04 · Registrar vehículos del cliente (3 pts)
HU-05 · Ver historial del vehículo (2 pts)
```

**Lista "Sprint 2"**

```
HU-06 · Programar citas con horario del taller (5 pts)
HU-07 · Abrir orden desde la cita y asignar mecánico (5 pts)
HU-08 · Registrar diagnóstico y códigos OBD-II (3 pts)
HU-09 · Agregar servicios y repuestos a la orden (8 pts)
HU-10 · Cerrar la orden de servicio (2 pts)
```

**Lista "Sprint 3"**

```
HU-11 · Emitir factura con IVA 13 % (5 pts)
HU-12 · Imprimir factura (2 pts)
HU-13 · Controlar inventario de repuestos (3 pts)
HU-14 · Administrar catálogo de servicios (2 pts)
HU-15 · Crear y desactivar usuarios (5 pts)
HU-16 · Cambiar mi contraseña (2 pts)
HU-17 · Panel de inicio por rol (3 pts)
HU-18 · Reportes del taller (5 pts)
HU-19 · Usar el sistema desde el celular (3 pts)
```

**Lista "Product Backlog"** (ideas para versiones futuras; así el backlog no queda vacío)

```
Enviar recordatorio de cita por WhatsApp (5 pts)
Conectar con base de datos SQL Server en un servidor (8 pts)
Factura electrónica del Ministerio de Hacienda (8 pts)
```

## 3. Completar cada tarjeta (por lo menos las del Sprint 1)

Abra cada tarjeta y agregue:

- **Descripción:** la historia completa, copiada de `docs/BACKLOG.md`. Por ejemplo: *"Como recepcionista quiero registrar clientes para tener sus datos al día."*
- **Checklist "Criterios de aceptación":** los criterios de la tabla, uno por línea. Aquí también puede pegar varias líneas de una vez.
- **Etiqueta** con el color del sprint (por ejemplo, Sprint 1 verde, Sprint 2 amarillo y Sprint 3 naranja).
- **Miembro:** usted.
- **Fecha de vencimiento:** el último día del sprint.

Los puntos ya van en el título, como "(5 pts)". Si quiere un campo aparte, active el Power-Up gratuito **Custom Fields** y cree el campo *Puntos*.

## 4. Mostrar el avance

- Mueva las tarjetas a **En progreso** y luego a **Hecho** a medida que revisa cada historia en la aplicación.
- Cada vez que mueva una tarjeta a "Hecho", anote en `Burndown_SIGTA.xlsx` los puntos que faltan ese día, en la columna amarilla.
- Cuando termine, tome una captura del gráfico de cada sprint y adjúntela a una tarjeta en la lista **Burndown**.

> El burndown debe reflejar las fechas reales en que movió las tarjetas, así coincide con el historial de actividad de Trello si el docente lo revisa.

## 5. En la exposición

1. Muestre el tablero completo con todas las listas.
2. Abra una tarjeta y enseñe su descripción, criterios, etiqueta y fecha.
3. Abra la tarjeta de Burndown y explique el gráfico: la línea punteada es el ritmo ideal y la naranja es el avance real.
