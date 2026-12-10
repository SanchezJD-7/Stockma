# Diseño: 007-owner-tenants

## Enfoque técnico

Directorio de tenants de solo lectura para `PlatformOwner`, extendiendo el shell owner de Specs 5/6. Fuente UI: `prototype-owner.html` (`renderTenants` + `renderTenantDetail`).

- **Backend**: agregar `Tenant.UpdatedAt`/`LastActivityAt` + migración; exponer `GET /api/platform/tenants` (PlatformOwner) con items paginados, `details` anidado y agregados de charts sobre el mismo filtro. `GET /api/platform/tenants/{id}` queda opcional (misma forma), pero el modal se renderiza desde `details` (sin fetch extra).
- **Frontend**: reemplazar placeholder por `OwnerTenantsPage` consumiendo un solo endpoint; estado `draft` vs `applied`; tabla/charts/modal salen de la respuesta.
- **Sin acción real de estado**: botones Suspender/Reactivar visibles pero deshabilitados/sin acción (sin comando/endpoint/correo). `generatedRevenue` queda en contrato y devuelve `0`.

## Decisiones de arquitectura

| Decisión | Opciones | Elección | Motivo |
|---|---|---|---|
| Payload del modal | lista + fetch detalle / lista con `details` | Lista con `details` anidado | 10 filas por página; un request; contrato simple |
| Acción de estado | endpoint real ahora / diferir | Diferir | el usuario pidió sin acción por impacto (correo/notificaciones) |
| `LastActivityAt` | login+refresh+logout / solo logout | Solo logout | evita falso positivo de presencia; best-effort |
| `UpdatedAt` | usar `CreatedAt` / campo nuevo | Campo nuevo | `CreatedAt` queda inmutable; backfill `updated_at=created_at` |
| Agregados charts | calcular en front / SQL | SQL sobre filtro aplicado | consistencia tabla/charts/paginación; sin conteo en memoria |

## Flujo de datos

`OwnerTenantsPage` -> `GET /api/platform/tenants?page&size=10&filters...` -> `PlatformController` (PlatformOwner) -> MediatR query -> reader SQL (CTE/base filtrada) -> DTO `{items(details), pagination, charts}`.  
Click fila -> modal usa `item.details` (sin request).  
Logout -> `AuthController`/handler existente -> servicio marca `LastActivityAt` (best-effort) -> revoca refresh token.

## Cambios de archivos

| Archivo | Acción | Descripción |
|---|---|---|
| `Domain/Entities/Tenant.cs` | Modificar | agregar `UpdatedAt`, `LastActivityAt`; métodos para tocar actividad/actualización; no mutar `CreatedAt` |
| `Infrastructure/Persistence/Configurations/TenantConfiguration.cs` | Modificar | mapear `updated_at`, `last_activity_at` |
| `Infrastructure/Persistence/Migrations/*AddTenantDirectoryFields*` | Crear | columnas + backfill `updated_at=created_at` |
| `Application/Platform/Tenants/*` | Crear | query, DTOs (item/details/pagination/charts/filter) |
| `Infrastructure/Platform/TenantDirectoryReader.cs` (o similar) | Crear | SQL filtrado/paginado + count usuarios + admin + agregados |
| `Api/Controllers/PlatformController.cs` | Modificar | `GET /api/platform/tenants` (+ opcional `{id}`) |
| `Application/Identity/*` + `Infrastructure/Identity/*` + `Api/Controllers/AuthController.cs` | Modificar | hook logout para setear `LastActivityAt` best-effort |
| `frontend/web/src/services/platform-service.ts` | Modificar | tipos/llamada tenants |
| `frontend/web/src/features/platform-owner/components/OwnerTenantsPage/*` | Crear | vista, filtros/chips, tabla, charts, modal, CSS |
| `frontend/web/src/features/platform-owner/OwnerApp.tsx` | Modificar | ruta real `/owner/tenants` |
| tests backend/frontend | Crear/Modificar | AuthZ, filtros, paginación, SQL shape, fechas, render |

## Contrato / interfaces

`GET /api/platform/tenants?search=&sort=&rubro=&status=&plan=&from=&to=&page=1&pageSize=10`

```json
{
  "items": [{ "id":"guid","name":"", "status":"Active|Trial|Suspended", "plan":"", "businessType":"",
    "details": { "city":"", "contactPhone":"", "adminName":"", "adminEmail":"", "usersCount":0,
      "generatedRevenue":0, "createdAt":"", "updatedAt":"", "lastActivityAt":null } }],
  "pagination": { "page":1, "pageSize":10, "totalItems":0, "totalPages":0 },
  "charts": { "byStatus":[], "byPlan":[], "byBusinessType":[] }
}
```

Reglas: `search` aplica con `>=3` chars (o vacío). Filtros/charts/paginación usan el mismo set filtrado. `generatedRevenue=0`.

## Estrategia SQL

Base CTE con filtros (`WHERE`), `count(*) over()` para total. `usersCount` por subquery `COUNT` a `AspNetUsers` por `tenant_id`. Admin por subquery (rol admin/owner del tenant, regla concreta en implementación; null-safe). Agregados por `GROUP BY` sobre la base filtrada (misma CTE/filtro), no en memoria. Sin N+1.

## Pruebas

| Capa | Qué probar | Enfoque |
|---|---|---|
| Dominio | `UpdatedAt`/`LastActivityAt`/inmutabilidad `CreatedAt` | tests unitarios Tenant |
| App/API | query filtros+paginación+charts+AuthZ 401/403 | tests handler/controller |
| Infra SQL | filtro, pageSize=10, count/agregados, backfill | integración DB |
| Frontend | carga inicial, filtros/chips/limpiar/aplicar disabled, modal desde details, botones sin acción | Vitest/RTL |

## Migración / rollout

Migración agrega `updated_at` y `last_activity_at`; backfill `updated_at = created_at`. Sin flag. Rollback = revert PR.

## Preguntas abiertas

- [ ] Confirmar regla exacta de “administrador” (rol/prioridad) al implementar la query.
