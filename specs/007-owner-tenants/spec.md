# Spec 007 - Owner Tenants

## Objetivo

Entregar el módulo **Tenants** (`/owner/tenants`) para `PlatformOwner`: directorio consultable y detalle con métricas derivadas, alineado a `prototype-owner.html` (`renderTenants` + `renderTenantDetail`).

## Contexto

- Specs 005/006 entregaron shell owner, dashboard y `GET /api/platform/profile|dashboard`.
- `/owner/tenants` hoy es placeholder; no existen endpoints de tenants.
- `Tenant` ya tiene `Name/BusinessType/Plan/Status/CreatedAt/City/ContactPhone`; faltan `UpdatedAt` y `LastActivityAt`.

## ADDED Requirements

### Requirement: Listado paginado con detalles

El endpoint `GET /api/platform/tenants` MUST aceptar filtros (búsqueda negocio/administrador, orden, rubro, estado, plan, rango de fechas) y paginación (10 items por página). Los filtros de rubro, estado y plan MUST soportar multi-selección (repeated query params). La consulta MUST usar filtros/agregación SQL (sin N+1, sin conteo en memoria). La respuesta MUST incluir items (con objeto `details` anidado por tenant), metadatos de paginación y agregados para charts calculados sobre el mismo filtro.

#### Scenario: Carga inicial

- GIVEN un `PlatformOwner` autenticado
- WHEN solicita `GET /api/platform/tenants` sin filtros
- THEN recibe 200 con los primeros 10 tenants (cada uno con `details`), metadatos de paginación y agregados globales para charts
- AND `usersCount` proviene de COUNT SQL real por tenant

#### Scenario: Filtros aplicados

- GIVEN filtros por estado/rubro/plan/fechas y texto (>=3 chars) de negocio/admin
- WHEN presiona "Aplicar filtros"
- THEN tabla y charts reflejan solo el resultado filtrado y la paginación se recalcula sobre ese resultado

#### Scenario: Sin resultados

- GIVEN filtros sin coincidencia
- WHEN consulta el listado
- THEN recibe 200 con lista vacía, charts coherentes y paginación en cero/estado vacío

### Requirement: Detalle de tenant

`GET /api/platform/tenants/{id}` MAY existir para compatibilidad, pero el modal MUST poder renderizarse con el `details` anidado del listado. `details` MUST incluir perfil y métricas derivadas: `usersCount` (COUNT SQL real por `TenantId`) y `generatedRevenue` (contrato derivado; mientras no exista fuente de pagos MUST retornar `0`, sin inventar tablas), más `lastActivityAt`, `createdAt`, `updatedAt`, contacto/admin.

#### Scenario: Detalle existente

- GIVEN tenant en listado
- WHEN owner abre modal
- THEN ve organización/acceso, ciclo del cliente, plan/capacidad y métricas derivadas desde `details`

#### Scenario: Tenant inexistente

- GIVEN id inexistente
- WHEN solicita detalle por endpoint (si se implementa)
- THEN recibe 404

## MODIFIED Requirements

### Requirement: Shell owner con módulo Tenants real

`/owner/tenants` MUST renderizar la vista real (búsqueda, filtros con chips removibles, aplicar/limpiar, tabla 10 filas, paginación, charts, modal detalle) en vez de placeholder. `Aplicar filtros` MUST quedar deshabilitado si ya se aplicó y no hay cambios; `Limpiar filtros` MUST estar al nivel del header "Listado de tenants". Botones MUST usar estilos globales (colores según HTML/prototipo; crear variante global si falta y actualizar "Editar" de Mi perfil) manteniendo tamaños del HTML. Botones de suspender/reactivar MUST mostrarse sin acción en este slice (UI only, sin llamada backend). (Previously: `/owner/tenants` era placeholder.)

#### Scenario: Navegación a tenants

- GIVEN `PlatformOwner` autenticado
- WHEN navega a `/owner/tenants`
- THEN ve la vista real y no el placeholder

#### Scenario: No owner

- GIVEN usuario sin rol `PlatformOwner` (o sin auth)
- WHEN accede a endpoint/UI protegida de tenants
- THEN recibe/ve 401/403 o acceso denegado según flujo existente

### Requirement: Tenant con fechas de ciclo y última actividad

`Tenant` MUST agregar `UpdatedAt` (alta = creación; se actualiza en cualquier cambio de tenant) y `LastActivityAt` nullable. `CreatedAt` MUST ser inmutable. `LastActivityAt` MUST actualizarse en logout/cierre de sesión (best-effort) y MUST NOT usarse para presencia en tiempo real ni badge "En línea" en este slice. (Previously: solo `CreatedAt`, sin `UpdatedAt` ni última actividad.)

#### Scenario: Update no altera created_at

- GIVEN tenant existente
- WHEN se cambia su estado (en un slice futuro)
- THEN `UpdatedAt` cambia y `CreatedAt` no cambia

#### Scenario: Logout registra última actividad

- GIVEN sesión válida de un usuario del tenant
- WHEN ejecuta logout
- THEN `LastActivityAt` se actualiza con fecha/hora y la UI muestra "Última actividad" (sin "En línea")

## Out of Scope (confirmado)

- Suspender/reactivar con efecto real (backend/notificación/correo): diferido por impactos.
- Alta/edición completa de tenant, gestión de usuarios, ingresos reales, auditoría, presencia en tiempo real.
