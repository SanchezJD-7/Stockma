# Diseño: 009-owner-users-roles

## Enfoque técnico

Módulo owner read-only para consultar usuarios por tenant. Extiende el patrón de 007/008: `PlatformController` (thin) -> MediatR query -> SQL reader. Sin mock data.

- **Backend**: endpoints `GET /api/platform/users` (listado paginado por tenant) y `GET /api/platform/users/{userId}/status-history` (historial). Ambos `PlatformOwner`.
- **Frontend**: `OwnerUsersPage` con selector de tenant, búsqueda, cards, paginación y modal historial.
- **Modelo**: ampliar `ApplicationUser` con campos mínimos de directorio/estado + tabla `user_status_history` para historial real.

## Decisiones de arquitectura

| Decisión | Elección | Motivo |
|---|---|---|
| Fuente de usuarios | `ApplicationUser` (Identity) + roles Identity | Ya existe en sistema; evita duplicar modelo |
| Campos de directorio | Agregar `DisplayName`, `UserStatus`, `CreatedAt`, `LastAccessAt?`, `SuspendedAt?` en `ApplicationUser` | El prototipo los requiere y no existen hoy |
| Estado usuario | Enum `UserStatus` (`Active`, `Trial`, `Suspended`) | Mapea directo a UI (Activo/En prueba/Suspendido) |
| Historial | Tabla `user_status_history` (Id, UserId, TenantId, FromStatus, ToStatus, Reason, ActorName, OccurredAt) | Historial real, consultable, auditable; vacío si no hay eventos |
| Listado | SQL paginado por `tenantId` + búsqueda (`ILIKE` en nombre/email) | Consistente con 007/008; sin cargar todo en memoria |
| Búsqueda | Efectiva con `search.Trim().Length >= 3` sobre nombre o email | Consistencia con specs previas |
| Paginación | `page` default 1, `pageSize` fijo/máximo 12 | Alineado al prototipo (12 por página) |
| Cache de páginas (solo módulo Usuarios) | Cache en memoria de vista por `tenantId + search efectivo + pageSize`; no refetch al volver a página ya cargada | Bajo volumen esperado; invalida al cambiar tenant/búsqueda/pageSize |
| Fechas | Render en zona horaria local del navegador/usuario | Regla global de visualización; backend mantiene timestamps fuente (UTC/offset) |
| Selector tenant | Reusar `GET /api/platform/tenants` (lista existente) en frontend | Evita endpoint duplicado |
| Historial endpoint | `GET /api/platform/users/{userId}/status-history` | Simple, lazy-load al abrir modal |
| Orden | Nombre ASC, luego email ASC | Estable y predecible para directorio |

## Flujo de datos

`OwnerUsersPage` monta -> carga tenants (`GET /api/platform/tenants`) para selector.  
Selecciona tenant/búsqueda/página -> `GET /api/platform/users?tenantId=&search=&page=1&pageSize=12` -> `PlatformController` -> `GetPlatformUsersQuery` -> `IPlatformUserReader` (SQL join users+roles, filtro tenant/search, count + page) -> DTO paginado.  
Click "Ver cambios de estado" -> `GET /api/platform/users/{userId}/status-history` -> `GetUserStatusHistoryQuery` -> `IPlatformUserReader` -> lista ordenada desc.

## Cambios de archivos

| Archivo | Acción | Descripción |
|---|---|---|
| `Domain/Enums/UserStatus.cs` | Crear | Enum `Active/Trial/Suspended` |
| `Domain/Entities/UserStatusHistory.cs` | Crear | Entidad historial de estado |
| `Infrastructure/Identity/ApplicationUser.cs` | Modificar | Campos `DisplayName`, `Status`, `CreatedAt`, `LastAccessAt`, `SuspendedAt` |
| `Infrastructure/Persistence/Configurations/*User*Configuration.cs` | Crear/Modificar | Config user/history + índices |
| `Infrastructure/Persistence/StockmaDbContext.cs` | Modificar | `DbSet<UserStatusHistory>` (si aplica) |
| `Infrastructure/Persistence/Migrations/*AddOwnerUserDirectory*` | Crear | Migración + snapshot |
| `Application/Platform/Users/*` | Crear | DTOs/queries/handlers/contracts |
| `Infrastructure/Platform/PlatformUserReader.cs` | Crear | SQL listado + historial |
| `Api/Controllers/PlatformController.cs` | Modificar | Endpoints users + status-history |
| `Infrastructure/DependencyInjection/InfrastructureServiceCollectionExtensions.cs` | Modificar | Registrar reader |
| `frontend/web/src/features/platform-owner/api/platform-service.ts` | Modificar | tipos/`getUsers`/`getUserStatusHistory` |
| `frontend/web/src/features/platform-owner/users/OwnerUsersPage/*` | Crear | `OwnerUsersPage.tsx` + `.css` |
| `frontend/web/src/features/platform-owner/users/components/UserStatusHistoryModal.tsx` | Crear | Modal historial |
| `frontend/web/src/features/platform-owner/OwnerApp.tsx` | Modificar | Ruta real `/owner/users` |
| tests backend/frontend | Crear | AuthZ, búsqueda, paginación, historial, render |

## Contrato / interfaces

`GET /api/platform/users?tenantId=<guid>&search=&page=1&pageSize=12`
```json
{
  "items": [
    {
      "id": "guid",
      "tenantId": "guid",
      "name": "María Gómez",
      "email": "maria@tenant.co",
      "role": "TenantAdmin",
      "status": "Active",
      "lastAccessAt": "2026-12-02T14:03:00Z",
      "createdAt": "2026-10-02T00:00:00Z",
      "suspendedAt": null
    }
  ],
  "pagination": { "page": 1, "pageSize": 12, "totalItems": 0, "totalPages": 0 }
}
```

`GET /api/platform/users/{userId}/status-history`
```json
{
  "userId": "guid",
  "items": [
    {
      "fromStatus": "Trial",
      "toStatus": "Active",
      "occurredAt": "2026-10-18T08:45:00Z",
      "reason": "Invitación aceptada y acceso confirmado.",
      "actorName": "María Gómez"
    }
  ]
}
```

Reglas:
- `tenantId` requerido.
- `search` efectivo con `>=3` chars (trim) sobre `name` o `email`.
- `pageSize` fijo/máximo 12.
- Solo `PlatformOwner`.
- No exponer secretos/sensibles.
- `status` UI labels: Active=Activo, Trial=En prueba, Suspended=Suspendido.

## Pruebas (TDD Red->Green->Refactor)

| Capa | Qué probar |
|---|---|
| Dominio/modelo | Invariantes de historial (userId/tenantId/status válidos, reason/actor requeridos o normalizados) |
| App/API | 401/403 no-owner; tenantId requerido; búsqueda >=3; paginación; usuario no encontrado; historial vacío; sin datos sensibles |
| Infra SQL | filtro por tenant, búsqueda por nombre/email, orden estable, count correcto, historial desc |
| Frontend | selector tenant carga/cambia; búsqueda; cards con pills; estado vacío; paginación; modal historial abre/cierra; loading/error |

## Migración / rollout

- Migración agrega campos a usuario y tabla `user_status_history`.
- Backfill: usuarios existentes reciben `Status=Active` (o regla definida), `CreatedAt`/`DisplayName` con fallback seguro (`email`/fecha actual de migración según decisión).
- Sin mock data en runtime.
- Rollback: revert PR + migración.

## Decisiones abiertas (cerrar al iniciar implementación)

- **DisplayName fuente**: si no existe hoy, fallback a email local-part o email completo.
- **LastAccessAt**: reutilizar señal existente (`LastActivityAt` tenant no sirve por usuario). Si no hay campo real, agregarlo y poblar en login/refresh; mientras tanto nullable.
- **Status inicial**: default `Active` para existentes salvo evidencia de lockout/suspensión.
- **Historial**: crear tabla en 009 aunque inicialmente pocos eventos; UI debe soportar vacío.
