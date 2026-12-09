# Proposal: Owner Dashboard

## Intent

Entregar el módulo **Dashboard** del panel owner (`/owner`) para que un `PlatformOwner` vea el estado general de la plataforma: KPIs de tenants y tenants recientes, alineado a `prototype-owner.html` (vista `dashboard`). Este slice agrega lectura real de resumen de plataforma sin entrar a la gestión detallada de tenants.

## Scope

### In Scope
- Reemplazar el placeholder de `/owner` por la vista Dashboard real del prototipo.
- KPIs de tenants: total, activos, en prueba, suspendidos.
- Bloque **Tenants recientes**: tenants registrados en el último mes (últimos 30 días), ordenados por fecha de alta descendente; estado vacío con mensaje si no hay.
- Bloque **Actividad reciente**: estado vacío explícito (sin datos inventados) porque no existe fuente de auditoría.
- Botón **Ver todos** en tenants recientes redirige a `/owner/tenants` (placeholder existente). Filas sin acción (solo hover visual).
- Endpoint backend `GET /api/platform/dashboard` protegido por política `PlatformOwner`.
- Modelo mínimo de `Tenant` para soportar el resumen: campos de perfil/estado necesarios y migración.

### Out of Scope
- Gestión de tenants (listado completo, filtros, detalle, suspender/activar, modal).
- Módulos Ingresos, Usuarios y roles, Actividad.
- Fuente real de actividad/auditoría (solo estado vacío en este spec).
- Métricas derivadas almacenadas como fuente de verdad (conteo de usuarios, ingresos generados, última actividad).
- Navegación/acción al hacer click en fila de tenant reciente.

## Capabilities

### New Capabilities
- `owner-dashboard-summary`: resumen de plataforma para owner (KPIs + tenants recientes).
- `tenant-profile-minimum`: modelo mínimo de perfil/estado de tenant para soportar dashboard y evolución futura.

### Modified Capabilities
- `owner-platform-shell`: la ruta `/owner` deja de ser placeholder y muestra dashboard real.

## Approach

- **Backend**: ampliar entidad `Tenant` con perfil mínimo (`Name`, `BusinessType`, `Plan`, `Status`, `CreatedAt`, `City`, `ContactPhone`, estos últimos opcionales/nullable cuando aplique) y migración con defaults seguros para filas existentes. Estado como enum (`Active`, `Trial`, `Suspended`).
- **Consulta**: endpoint de resumen con agregación SQL (`COUNT(*) FILTER ...` / agrupado) para KPIs; no cargar filas para contar. Tenants recientes con filtro `CreatedAt >= now() - interval '30 days'`, `ORDER BY CreatedAt DESC`, límite definido en contrato.
- **Actividad**: respuesta incluye `recentActivity: []`; UI muestra estado vacío “Sin actividad registrada hoy/esta semana” según diseño del prototipo (sin datos falsos).
- **Frontend**: servicio `platform-service` consume `GET /api/platform/dashboard`; componente de dashboard renderiza KPIs, tabla de recientes y estado vacío de actividad con estilos alineados al prototipo/tokens.

## Decisiones cerradas

1. **Modelo Tenant:** perfil en `Tenant` (datos 1:1). Métricas derivadas (usuarios, ingresos, última actividad) se calculan por consulta, no se guardan como columnas fuente de verdad.
2. **Contrato dashboard:** `tenantSummary` (total/active/trial/suspended), `recentTenants` (último mes), `recentActivity` vacío por ahora.
3. **Interacción:** filas de tenants recientes sin acción (solo hover). Botón “Ver todos” redirige a `/owner/tenants`.

## Contrato propuesto

`GET /api/platform/dashboard` (PlatformOwner)

```json
{
  "tenantSummary": { "total": 0, "active": 0, "trial": 0, "suspended": 0 },
  "recentTenants": [
    {
      "id": "guid",
      "name": "...",
      "plan": "...",
      "status": "Active|Trial|Suspended",
      "createdAt": "2026-..."
    }
  ],
  "recentActivity": []
}
```

## Affected Areas

| Area | Impact | Description |
|------|--------|-------------|
| `backend/src/Stockma.Domain/entities/Tenant.cs` | Modified | Agregar perfil/estado/fecha de alta. |
| `backend/src/Stockma.Infrastructure/Persistence/Configurations/TenantConfiguration.cs` | Modified | Mapeo de nuevas columnas. |
| `backend/src/Stockma.Infrastructure/Persistence/Migrations/*` | New | Migración para nuevos campos. |
| `backend/src/Stockma.Application/*` | New | Query/DTO de dashboard summary. |
| `backend/src/Stockma.Api/Controllers/PlatformController.cs` | Modified | Endpoint `GET /api/platform/dashboard`. |
| `frontend/web/src/services/platform-service.ts` | Modified | DTO/fetch dashboard. |
| `frontend/web/src/features/platform-owner/OwnerApp.tsx` | Modified | Renderizar dashboard real. |
| `frontend/web/src/features/platform-owner/components/*Dashboard*` | New | UI dashboard. |
| tests backend/frontend | New/Modified | AuthZ, contrato, render/estados. |

## Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| Semántica de estados tenant incompleta para negocio real | Medium | Definir enum mínimo y defaults; transiciones quedan para spec de Tenants. |
| Datos existentes sin nombre/plan/rubro | Medium | Migración con defaults/nullable y backfill seguro. |
| Confusión por actividad vacía | Low | Mostrar estado vacío explícito, no datos ficticios. |
| Scope creep hacia gestión de tenants | High | “Ver todos” solo navega; filas sin acción; sin modal/endpoints extra. |

## Dependencies

- Spec 5 (owner foundation) completada/mergeada en main.
- Política de autorización `PlatformOwner` existente.

## Success Criteria

- [ ] `PlatformOwner` ve dashboard real en `/owner` con KPIs y tenants recientes.
- [ ] Conteos salen por agregación SQL (sin cargar filas).
- [ ] Tenants recientes muestran solo último mes; vacío si no hay registros.
- [ ] Actividad reciente muestra estado vacío.
- [ ] “Ver todos” navega a `/owner/tenants`.
- [ ] No-owner no accede al endpoint/vista.
- [ ] Tests backend/frontend cubren contrato y estados principales.