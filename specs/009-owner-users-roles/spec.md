# Spec 009 - Owner Users & Roles

## Objetivo

Entregar `/owner/users` para `PlatformOwner`: directorio de usuarios por tenant (selector, búsqueda, cards paginadas) y consulta de historial de cambios de estado, desde datos reales persistidos.

## ADDED Requirements

### Requirement: Directorio de usuarios por tenant (owner-only)

El sistema MUST exponer lectura de usuarios de plataforma solo a identidad autenticada con rol `PlatformOwner`. `GET /api/platform/users` MUST recibir `tenantId` y MUST devolver usuarios del tenant seleccionado con paginación. La respuesta MUST incluir solo datos de directorio (id, tenantId, nombre, email, rol, estado, último acceso, fecha de alta, fecha de suspensión nullable) y metadatos de paginación. El runtime MUST NOT usar mocks hardcodeados.

#### Scenario: Owner consulta usuarios de un tenant
- GIVEN un `PlatformOwner` autenticado y un tenant existente con usuarios
- WHEN solicita `GET /api/platform/users?tenantId=<id>&page=1&pageSize=12`
- THEN recibe 200 con items del tenant y paginación
- AND cada item incluye nombre, email, rol, estado y fechas requeridas

#### Scenario: Tenant inexistente o inválido
- GIVEN un `PlatformOwner` autenticado
- WHEN solicita usuarios con `tenantId` vacío/inválido o inexistente
- THEN recibe 400 (id inválido) o 404/resultado vacío definido por contrato (sin filtrar datos de otro tenant)

#### Scenario: No owner bloqueado
- GIVEN un usuario sin rol `PlatformOwner` (o no autenticado)
- WHEN solicita `GET /api/platform/users` o historial
- THEN el backend responde 401/403 según autenticación

### Requirement: Búsqueda y paginación coherentes

El endpoint MUST aceptar `search` (nombre o correo). La búsqueda efectiva MUST aplicarse solo cuando `search` tiene 3+ caracteres (trim); si tiene 1-2 caracteres se trata como sin búsqueda efectiva (no filtra por texto parcial). La paginación MUST recalcularse sobre el resultado filtrado. La UI MUST mostrar buscador, paginación y estado vacío cuando no hay resultados.

Solo en este módulo (Usuarios por tenant), la UI MUST cachear por sesión de vista las páginas ya consultadas para la misma combinación `tenantId + search + pageSize`: al navegar a una página no consultada ejecuta endpoint; al volver/avanzar a una página ya consultada MUST mostrar datos guardados sin ejecutar endpoint. La caché se invalida al cambiar tenant, búsqueda efectiva o `pageSize`. Este comportamiento aplica solo aquí por bajo volumen/cambio esperado de usuarios por tenant.

#### Scenario: Búsqueda por nombre o correo
- GIVEN un tenant con usuarios
- WHEN el owner busca con 3+ caracteres que coinciden por nombre o correo
- THEN la lista muestra solo usuarios coincidentes del tenant seleccionado
- AND la paginación refleja el total filtrado

#### Scenario: Búsqueda corta no filtra
- GIVEN un tenant con usuarios
- WHEN el owner ingresa 1-2 caracteres en búsqueda
- THEN el resultado es equivalente a no aplicar búsqueda por texto

#### Scenario: Sin resultados
- GIVEN un filtro/búsqueda sin coincidencias
- WHEN consulta usuarios
- THEN recibe 200 con lista vacía y paginación coherente
- AND la UI muestra mensaje de “no se encontraron usuarios”

### Requirement: Estado y rol visibles

Cada usuario MUST exponer un rol visible (`TenantAdmin`/`Member` u otros roles reales definidos por el sistema, con label UI consistente) y un estado operativo visible (`Activo`, `En prueba`, `Suspendido`). La UI MUST mostrar pills de rol/estado y destacar visualmente usuarios admin. Si el usuario está suspendido, MUST mostrar fecha de suspensión.

#### Scenario: Usuario suspendido
- GIVEN un usuario con estado Suspendido y fecha de suspensión
- WHEN se renderiza la card
- THEN muestra pill de estado Suspendido y la fecha de suspensión

#### Scenario: Usuario admin
- GIVEN un usuario con rol administrador del tenant
- WHEN se renderiza la card
- THEN se distingue visualmente como admin y muestra su rol

### Requirement: Historial de cambios de estado

El sistema MUST exponer historial de cambios de estado por usuario a `PlatformOwner`. `GET /api/platform/users/{userId}/status-history` MUST devolver eventos ordenados por fecha descendente con: estado origen, estado destino, fecha/hora, motivo y responsable. Si no hay eventos, MUST devolver lista vacía (no error).

#### Scenario: Usuario con historial
- GIVEN un usuario con cambios de estado registrados
- WHEN el owner abre "Ver cambios de estado"
- THEN ve el historial en orden descendente con from/to, fecha/hora, motivo y responsable

#### Scenario: Usuario sin historial
- GIVEN un usuario sin cambios de estado registrados
- WHEN el owner abre "Ver cambios de estado"
- THEN ve estado vacío "Este usuario no tiene cambios de estado registrados"
- AND la respuesta es 200 con lista vacía

### Requirement: Privacidad y seguridad

Las respuestas MUST NOT exponer secretos, hashes, tokens, ni datos sensibles innecesarios. El acceso MUST estar limitado a `PlatformOwner`. La consulta de historial MUST validar que el usuario pertenece al contexto consultado (no fuga cross-tenant por id opaco sin control).

#### Scenario: No exposición de datos sensibles
- GIVEN un usuario persistido con campos sensibles de identidad
- WHEN el owner consulta directorio o historial
- THEN la respuesta no incluye password hash, tokens, claims internos ni secretos

### Requirement: Fechas en zona horaria local del usuario

Todas las fechas/fechas-hora mostradas en este módulo MUST renderizarse en la zona horaria local del lugar/país donde se visualiza (zona horaria del navegador/usuario), no en UTC crudo ni en una zona fija del servidor.

#### Scenario: Visualización de fechas
- GIVEN un evento/fecha almacenada por el sistema
- WHEN el owner la visualiza en `/owner/users` (alta, último acceso, suspensión, historial)
- THEN la fecha/hora se muestra convertida a la zona horaria local del usuario

## MODIFIED Requirements

### Requirement: Shell owner con Usuarios y roles real

`/owner/users` MUST renderizar la vista real de usuarios y roles (selector de tenant, búsqueda, cards paginadas, modal historial) en vez de placeholder. La navegación del shell MUST mantener acceso a Usuarios. `/owner/activity` y otras secciones aún no implementadas MUST permanecer como placeholder protegido sin datos falsos de negocio. Rutas owner inexistentes MUST mantener comportamiento actual.

#### Scenario: Navegación a usuarios
- GIVEN un `PlatformOwner` autenticado
- WHEN navega a `/owner/users`
- THEN ve la vista real de usuarios y no un placeholder

#### Scenario: Sección no implementada
- GIVEN un `PlatformOwner` autenticado
- WHEN navega a una sección owner aún no implementada
- THEN ve placeholder protegido y no datos inventados

## Out of Scope

- Invitar/crear/editar/eliminar usuarios.
- Cambiar rol, suspender/reactivar, reset credenciales, flujos de aprobación.
- Sesiones activas, revocación, 2FA, bitácora de accesos completa.
- Edición de tenant desde este módulo.
- Acciones masivas.
