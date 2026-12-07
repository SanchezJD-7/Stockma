# Spec 005 - Owner Platform Foundation

## Objetivo

Habilitar la base del panel owner (`/owner/*`) para usuarios con rol `PlatformOwner`, reutilizando el login existente, con shell alineado a `prototype-owner.html`, perfil owner real vía API protegida y separación estricta de vistas owner vs tenant.

## Contexto

- Spec 004 ya implementó: `PlatformOwner` (rol aislado), bypass 2FA server-side y asignación controlada.
- Frontend actual: `App.tsx` rutea por pathname (`/login` -> `AuthFlow`, resto -> landing), store auth solo token.
- No existe superficie `/api/platform/*` ni shell owner.
- Fuente visual obligatoria: `prototype-owner.html`.

## Alcance

- Guard/ruteo owner protegido (`/owner/*`) para `PlatformOwner`.
- Pantalla de acceso denegado para no-owner.
- Shell owner: sidebar, topbar, navegación, theme toggle, logout.
- Secciones del prototipo: Dashboard, Tenants, Ingresos, Usuarios y roles, Actividad, Mi perfil (placeholders excepto Mi perfil).
- `GET /api/platform/profile` (usuario autenticado actual, sin id en URL).
- Política backend `PlatformOwner`.

## Fuera de alcance

- Lógica/datos reales de Dashboard, Tenants, Ingresos, Usuarios y roles, Actividad.
- Cambios de login/2FA o flujos tenant.
- Edición avatar, cambio de contraseña, sesiones activas reales, historial de accesos real.
- Campos PII extra (documento, domicilio, nacimiento, municipio, código postal).

## Requisitos

### Requirement: Acceso exclusivo PlatformOwner

El sistema MUST restringir la superficie owner (`/owner/*` y `/api/platform/*`) a identidades autenticadas con rol `PlatformOwner` derivado del token.

#### Scenario: Owner accede al panel

- GIVEN un usuario autenticado con rol `PlatformOwner`
- WHEN navega a `/owner` o solicita `GET /api/platform/profile`
- THEN el backend MUST autorizar la solicitud
- AND el frontend MUST renderizar el shell owner

#### Scenario: No-owner intenta acceder al panel

- GIVEN un usuario autenticado sin rol `PlatformOwner` (o sin sesión válida para owner)
- WHEN navega a `/owner/*` o solicita `GET /api/platform/profile`
- THEN el backend MUST responder `403` (o `401` si no autenticado)
- AND el frontend MUST mostrar pantalla de error/acceso denegado
- AND el frontend MUST NOT renderizar el shell owner

#### Scenario: Identidad no viene del cliente

- GIVEN una solicitud a `/api/platform/profile`
- WHEN el cliente intenta manipular identidad (sin id en URL; identidad solo por token)
- THEN el servidor MUST resolver el perfil desde claims del token autenticado
- AND MUST NOT aceptar id de usuario por parámetro para seleccionar perfil

### Requirement: Login reutilizado y entrada al shell

El sistema MUST reutilizar el login existente y dirigir al owner al shell owner tras autenticación exitosa.

#### Scenario: Login owner exitoso

- GIVEN un `PlatformOwner` con credenciales válidas
- WHEN inicia sesión en `/login`
- THEN el sistema MUST emitir sesión según flujo existente (spec 004)
- AND el frontend MUST cargar `/api/platform/profile`
- AND MUST redirigir a `/owner`

#### Scenario: Owner con sesión activa abre login

- GIVEN un `PlatformOwner` con sesión activa
- WHEN navega a `/login`
- THEN el frontend MUST redirigir a `/owner`
- AND MUST NOT mostrar la pantalla genérica de sesión iniciada

#### Scenario: Usuario tenant conserva flujo actual

- GIVEN un usuario tenant no-owner
- WHEN inicia sesión en `/login`
- THEN el sistema MUST mantener el comportamiento actual de auth tenant
- AND MUST NOT habilitar shell owner

### Requirement: Shell owner alineado al prototipo

El frontend MUST proveer un shell owner con estructura y navegación equivalente a `prototype-owner.html`.

#### Scenario: Estructura base visible

- GIVEN un `PlatformOwner` autenticado en `/owner`
- WHEN se renderiza el shell
- THEN MUST mostrar sidebar con: Dashboard, Tenants, Ingresos, Usuarios y roles, Actividad, Mi perfil
- AND MUST mostrar topbar con contexto, toggle de tema, acceso a perfil/avatar y acción de logout
- AND MUST permitir cambiar tema light/dark con persistencia local

#### Scenario: Módulos no implementados

- GIVEN un `PlatformOwner` autenticado
- WHEN navega a Dashboard, Tenants, Ingresos, Usuarios y roles o Actividad
- THEN el sistema MUST mostrar placeholder protegido (sin datos reales de negocio)
- AND MUST NOT exponer lógica de SDDs 2-4

#### Scenario: Ruta owner inexistente

- GIVEN un `PlatformOwner` autenticado
- WHEN navega a una ruta bajo `/owner/*` que no existe
- THEN el frontend MUST mostrar mensaje de ruta no disponible
- AND MUST ofrecer acción para volver a `/owner`
- AND MUST NOT mostrar mensaje de permisos insuficientes

### Requirement: Perfil owner real (MVP)

El sistema MUST mostrar datos reales del perfil owner autenticado en Mi perfil.

#### Scenario: Perfil carga datos reales

- GIVEN un `PlatformOwner` autenticado
- WHEN abre Mi perfil
- THEN el frontend MUST consultar `GET /api/platform/profile`
- AND MUST mostrar nombre, correo y rol
- AND MAY mostrar avatar/iniciales si existe

#### Scenario: Acciones sensibles diferidas

- GIVEN el MVP de Mi perfil
- WHEN el usuario visualiza avatar/contraseña/sesiones/historial
- THEN el sistema MUST NOT ejecutar acciones falsas ni persistencia inexistente
- AND las acciones no implementadas MUST quedar deshabilitadas u ocultas según diseño aprobado

### Requirement: Logout seguro

El sistema MUST cerrar sesión owner limpiando estado local y usando logout backend.

#### Scenario: Logout desde shell

- GIVEN un `PlatformOwner` autenticado en el shell
- WHEN ejecuta logout
- THEN el frontend MUST llamar `POST /api/auth/logout`
- AND MUST limpiar sesión local
- AND MUST redirigir a `/login`

## Notas de diseño

- Endpoint de perfil: `GET /api/platform/profile` (sin id en URL).
- Backend fuente de verdad para identidad/autorización.
- No agregar PII extra en 005; cambios de modelo de datos solo con caso real futuro.
