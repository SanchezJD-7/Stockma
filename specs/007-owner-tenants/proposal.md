# Proposal: Owner Tenants

## Intent

Entregar **Tenants** (`/owner/tenants`) para que un `PlatformOwner` consulte y gestione estado de tenants, alineado a `prototype-owner.html` (`renderTenants` + `renderTenantDetail`). Incluye directorio, detalle con métricas derivadas y suspender/reactivar; sin gestión completa de usuarios ni ingresos.

## Scope

### In Scope
- Reemplazar placeholder `/owner/tenants` por vista real (frontend completo tipo prototipo).
- Listado: búsqueda (negocio/administrador), filtros (orden, rubro, estado, plan, fechas), aplicar/limpiar, tabla, paginación y charts (estado/plan/rubro).
- Modal detalle: Organización y acceso, Ciclo del cliente, Plan y capacidad, Suspender/Reactivar.
- `Usuarios` e `Ingresos generados` calculados (derivados reales, no persistidos). Listado devuelve 10 items por página e incluye `details` anidado por tenant.
- `Última actividad`: campo `lastActivityAt` (fecha y hora) en backend/contrato/UI; se actualiza en logout/cierre de sesión. Sin badge “En línea” en este slice.
- Agregar `UpdatedAt` al tenant; `CreatedAt` queda inmutable (solo alta). Actualizaciones de tenant (ej. cambio de estado) actualizan `UpdatedAt`, no `CreatedAt`.
- Endpoints `/api/platform/tenants*` protegidos por `PlatformOwner`.
- Transición `Active|Trial <-> Suspended` con validación.

### Out of Scope
- Alta/edición completa de tenant.
- Gestión de usuarios/roles tenant, invitaciones o impersonación.
- Módulo ingresos/facturación/pagos.
- Auditoría completa/timeline.
- Presencia en tiempo real / estado “En línea” (se define en spec posterior con WebSockets, después de cerrar la plataforma admin).
- Métricas persistidas como fuente de verdad.

## Capabilities

### New Capabilities
- `owner-tenants-directory`: listado, filtros, orden, paginación y agregados para charts.
- `owner-tenant-detail`: detalle con perfil y métricas derivadas.
- (diferido) `owner-tenant-status-change`: acción real suspend/reactivar (fuera de este slice).

### Modified Capabilities
- `owner-platform-shell`: `/owner/tenants` pasa de placeholder a vista real.
- `tenant-profile-minimum`: agrega `UpdatedAt` (created = alta inmutable, updated = último cambio del tenant).

## Approach

- **Backend**: queries/readers en Application con filtros/paginación/agregados SQL. `Usuarios` = `COUNT` SQL real de `ApplicationUser` por `TenantId`. `Ingresos generados` = derivado real; no existe modelo de pagos/ingresos en schema, así que el contrato lo expone y retorna `0` hasta definir fuente (sin inventar tablas).
- **Administrador (búsqueda/detalle)**: derivado desde usuarios del tenant (p. ej. owner/admin principal); criterio exacto se define en design.
- **Última actividad**: campo nullable `lastActivityAt` en `Tenant`, actualizado en logout/cierre de sesión (best-effort). No se usa para presencia en tiempo real.
- **Estado/fechas**: métodos de transición en `Tenant` + endpoint de comando owner. `CreatedAt` inmutable; `UpdatedAt` se setea en alta y en cada cambio de estado/dato del tenant.
- **Frontend**: ampliar `platform-service.ts`; crear `OwnerTenantsPage` (carpeta propia + CSS, tokens/componentes globales) y rutear en `OwnerApp.tsx`.

## Affected Areas

| Area | Impact | Description |
|------|--------|-------------|
| `backend/src/Stockma.Domain/Entities/Tenant.cs` | Modified | `UpdatedAt`, `LastActivityAt` y transición de estado (sin tocar `CreatedAt`). |
| `backend/src/Stockma.Application/Platform/Tenants/*` | New | Queries/DTOs/contratos. |
| `backend/src/Stockma.Infrastructure/*` | New/Modified | Reader SQL (filtros/agregados/count/ingreso). |
| `backend/src/Stockma.Api/Controllers/PlatformController.cs` | Modified | Endpoints tenants. |
| `backend/src/Stockma.Api/Controllers/AuthController.cs` | Modified | Registrar `lastActivityAt` en logout. |
| `backend/src/Stockma.Infrastructure/Persistence/Configurations/TenantConfiguration.cs` | Modified | Mapeo `updated_at` y `last_activity_at`. |
| `backend/src/.../Migrations/*` | New | Columnas mínimas (`updated_at`, `last_activity_at`) con backfill. |
| `frontend/web/src/services/platform-service.ts` | Modified | Contratos tenants. |
| `frontend/web/src/features/platform-owner/OwnerApp.tsx` | Modified | Ruta real. |
| `frontend/web/src/features/platform-owner/components/OwnerTenantsPage/*` | New | UI listado/detalle/charts/modal. |
| tests backend/frontend | New/Modified | AuthZ, filtros, cálculo, transición, fechas, render. |

## Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| No existe fuente real de ingresos/pagos | High | Contrato estable; valor `0` derivado hasta definir fuente; no inventar tablas. |
| No existe auditoría/event log | High | Solo `lastActivityAt` mínimo en logout; gap explícito. |
| Logout no cubre cierres abruptos/expiración | Medium | Best-effort; presencia real diferida a spec de WebSockets. |
| “Administrador” no está modelado explícitamente en `Tenant` | Medium | Derivar por query (usuario/rol owner del tenant) y fijar regla en design. |
| Datos existentes sin `updated_at` | Low | Migración con backfill `updated_at = created_at`. |
| Coste de agregados en listado | Medium | SQL agregado/paginado; evitar N+1. |

## Rollback Plan

Revertir endpoints/UI/migración de tenants. Dashboard/foundation intactos; `/owner/tenants` vuelve a placeholder.

## Dependencies

- Specs 005 y 006 aplicadas.
- Confirmado: usuarios e ingresos calculados (no persistidos).
- Confirmado: `lastActivityAt` se actualiza en logout/cierre de sesión (no en login/refresh en este slice).
- Confirmado: sin badge “En línea” en este slice; presencia real va en spec posterior con WebSockets.
- Confirmado: `CreatedAt` inmutable; agregar `UpdatedAt` para cambios de tenant.

## Success Criteria

- [ ] `PlatformOwner` ve `/owner/tenants` con listado, filtros, charts y paginación.
- [ ] Detalle muestra usuarios e ingresos calculados.
- [ ] `CreatedAt` no cambia en updates; `UpdatedAt` se actualiza en cambios de tenant.
- [ ] `lastActivityAt` (fecha/hora) se muestra y se actualiza en logout/cierre de sesión (best-effort).
- [ ] No se muestra estado “En línea” en este slice.
- [ ] Owner suspende/reactiva; no-owner recibe 401/403.
- [ ] Consultas SQL agregadas/filtradas (sin N+1 ni conteo en memoria).
- [ ] Tests backend/frontend cubren AuthZ, filtros, detalle, transición y fechas.
