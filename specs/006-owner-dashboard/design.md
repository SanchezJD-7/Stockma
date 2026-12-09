# Design: owner-dashboard

## Technical Approach

Slice de solo lectura para el Dashboard owner (`/owner`), reutilizando el shell/guard de Spec 5. Fuente visual: `prototype-owner.html` (vista `dashboard`).

- **Backend**: ampliar `Tenant` con perfil mínimo + migración; exponer `GET /api/platform/dashboard` (PlatformOwner) con agregación SQL.
- **Frontend**: reemplazar placeholder por `OwnerDashboardPage` que consume el endpoint y renderiza KPIs + tenants recientes + actividad vacía.
- **Sin auditoría**: `recentActivity` se devuelve vacío y la UI muestra estado vacío.

## Architecture Decisions

### Decision: Modelo mínimo en `Tenant`

| Opción | Pros | Contras | Decisión |
|---|---|---|---|
| Guardar todo en `Tenant` (perfil + métricas) | Simple | Métricas derivadas quedan inconsistentes | No |
| Perfil 1:1 en `Tenant`, métricas por consulta | Modelo limpio, evoluciona bien | Requiere queries para métricas | **Elegida** |
| Tabla separada `TenantProfile` | Separación extra | Sobreingeniería para 1:1 actual | No ahora |

Campos nuevos en `Tenant`: `Name`, `BusinessType?`, `Plan?`, `Status`, `CreatedAt`, `City?`, `ContactPhone?`.
`Status` enum: `Active`, `Trial`, `Suspended`.

### Decision: Conteo y recientes

| Opción | Pros | Contras | Decisión |
|---|---|---|---|
| Cargar tenants y contar en C# | Simple de escribir | No escala, patrón incorrecto | No |
| Agregación SQL (`COUNT(*) FILTER`/GroupBy) + query reciente con `LIMIT` | Correcto, barato, claro | Requiere query explícita | **Elegida** |

### Decision: Actividad reciente

| Opción | Pros | Contras | Decisión |
|---|---|---|---|
| Inventar eventos/mock en backend | UI llena | Engañoso, deuda | No |
| Contrato con `recentActivity: []` + empty state | Honesto, fácil de extender | Sin datos reales | **Elegida** |

## Data Flow

```text
OwnerShell /owner
  -> OwnerDashboardPage mount
  -> GET /api/platform/dashboard (Bearer)
     -> PlatformOwner policy
     -> SQL aggregate counts (tenants)
     -> SQL recent tenants (CreatedAt >= utcNow-30d, order desc, sin límite)
     -> return { tenantSummary, recentTenants, recentActivity: [] }
  -> render KPIs + tabla + empty activity

Click "Ver todos"
  -> navigate('/owner/tenants') (placeholder existente)

Click fila tenant reciente
  -> no-op (solo hover)
```

## Contract

`GET /api/platform/dashboard` -> 200

```json
{
  "tenantSummary": { "total": 0, "active": 0, "trial": 0, "suspended": 0 },
  "recentTenants": [
    { "id": "uuid", "name": "string", "plan": "string|null", "status": "Active|Trial|Suspended", "createdAt": "ISO-8601" }
  ],
  "recentActivity": []
}
```

## File Changes

| File | Action | Description |
|------|--------|-------------|
| `backend/src/Stockma.Domain/entities/Tenant.cs` | Modify | Agregar perfil, status, createdAt. |
| `backend/src/Stockma.Domain/entities/TenantStatus.cs` (o enum equivalente) | Create | Enum `Active/Trial/Suspended`. |
| `backend/src/Stockma.Infrastructure/Persistence/Configurations/TenantConfiguration.cs` | Modify | Mapear nuevas columnas. |
| `backend/src/Stockma.Infrastructure/Persistence/Migrations/*AddTenantProfileFields*` | Create | Migración + snapshot. |
| `backend/src/Stockma.Application/Platform/Dashboard/*` | Create | Query + DTO + handler. |
| `backend/src/Stockma.Api/Controllers/PlatformController.cs` | Modify | Endpoint dashboard. |
| `frontend/web/src/services/platform-service.ts` | Modify | Tipos + `getDashboard()`. |
| `frontend/web/src/features/platform-owner/components/OwnerDashboardPage/*` | Create | Vista dashboard. |
| `frontend/web/src/features/platform-owner/OwnerApp.tsx` | Modify | Renderizar dashboard real; navegar “Ver todos”. |
| tests backend/frontend | Create/Modify | Cobertura de contrato/UI. |

## Migration / Defaults

- `Status`: default `Active` para filas existentes.
- `CreatedAt`: default `now()` UTC (o valor de migración) para filas existentes.
- `Name`: default/backfill seguro (ej. `Tenant {shortId}`) si no hay fuente; preferir nullable=false con backfill.
- `Plan`, `BusinessType`, `City`, `ContactPhone`: nullable.

## Risks / Mitigations

- **Estados futuros**: enum mínimo; transiciones en spec de Tenants.
- **Datos legacy incompletos**: defaults/backfill en migración.
- **Rendimiento**: agregación SQL + filtro por fecha + límite; índice opcional por `CreatedAt`/`Status` si crece.
- **Scope creep**: sin modal, sin acciones por fila, sin módulo actividad real.