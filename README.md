# SIGTA · Sistema de Gestión del Taller Automotriz El Pistón

Aplicación web para administrar un taller automotriz. Cubre clientes, vehículos, citas, órdenes de servicio con diagnóstico OBD-II, inventario de repuestos y facturación con IVA.

Proyecto de **Análisis y Diseño de Sistemas (Fase 3)** · Universidad Don Bosco
Juan Carlos Monge Ventura · MV253544

| | Enlace |
|---|---|
| Aplicación en línea | https://juanmonge-creatorr.github.io/SIGTA-Taller/ |
| Repositorio | https://github.com/Juanmonge-creatorr/SIGTA-Taller |
| Tablero Scrum (Trello) | https://trello.com/b/nYHCAVYZ |

## Cómo ejecutarlo

No necesita instalación ni servidor.

1. Descargue o clone el repositorio.
2. Abra `index.html` en Chrome, Edge o Firefox.

También puede publicarse con **GitHub Pages**: *Settings → Pages → Branch: main / (root)*.

### Usuarios de prueba

Todos usan la contraseña `Taller2026*`.

| Usuario | Rol |
|---|---|
| `admin` | Administrador |
| `recepcion` | Recepcionista |
| `mecanico1` … `mecanico4` | Mecánico |

Los datos se guardan en el navegador (localStorage). Para volver a los datos iniciales: *Reportes → Restablecer datos de prueba*.

## Arquitectura MVC

El código usa clases de JavaScript (ES6) separadas en capas:

```
index.html                 Punto de entrada
css/styles.css             Diseño responsive (escritorio, tableta y celular)
js/
├── core/                  Utilidades y Validator (reglas de validación)
├── data/                  Database y Repository (CRUD sobre localStorage) + datos de prueba
├── models/                MODELO: Persona, Cliente, Empleado, Usuario, Vehiculo, Cita,
│                          OrdenServicio, Repuesto, Servicio, Factura
├── services/              AuthService (sesión, roles y permisos)
├── views/                 VISTA: generan el HTML (formularios, tablas, modales, factura)
├── controllers/           CONTROLADOR: reciben las acciones del usuario y usan modelos y vistas
└── app.js                 App: enrutador y arranque
tests/e2e.js               Pruebas automáticas de punta a punta (Playwright)
docs/                      Product backlog y material de Scrum
```

- **Modelo:** cada clase valida sus datos y aplica las reglas de negocio. Por ejemplo, `OrdenServicio.agregarRepuesto()` verifica la existencia y descuenta el inventario, y `Factura.emitir()` calcula el IVA del 13 %.
- **Vista:** solo arma la interfaz; no toma decisiones de negocio.
- **Controlador:** une ambos. `OrdenController` recibe el formulario, llama al modelo y muestra el resultado o los errores.
- **Herencia:** `Persona` es la clase base de `Cliente` y `Empleado`, y todos los controladores heredan de `Controller`.

## Reglas de negocio y validaciones principales

- **DUI:** formato `00000000-0`, único.
- **Teléfono:** formato `0000-0000`; debe iniciar con 2, 6 o 7.
- **Placa:** formato `P123-456`, única.
- **VIN:** 17 caracteres, sin I, O ni Q.
- **Citas:** de lunes a sábado, de 7:00 a. m. a 4:00 p. m., sin fechas pasadas y con un máximo de 3 por hora.
- **Órdenes:**
  - Solo una orden abierta por vehículo.
  - El kilometraje no puede bajar del último registrado.
  - Los códigos OBD-II deben tener el formato `P0420`.
- **Repuestos:** no se pueden usar más de los que hay en existencia; el inventario se descuenta automáticamente.
- **Factura:** solo para órdenes finalizadas, una por orden, con IVA del 13 %.
- **Seguridad:**
  - Contraseñas cifradas con SHA-256.
  - La cuenta se bloquea tras 3 intentos fallidos.
  - Las contraseñas nuevas deben ser seguras.
  - Cada rol solo ve sus módulos.

## Pruebas

```bash
npm install playwright
npx playwright install chromium
node tests/e2e.js
```

La prueba recorre los flujos de los tres roles, comprueba 26 reglas y guarda capturas en `tests/capturas/`.

## Scrum

El backlog con las 19 historias de usuario y los 3 sprints está en [`docs/BACKLOG.md`](docs/BACKLOG.md). El tablero de seguimiento está en [Trello](https://trello.com/b/nYHCAVYZ).
