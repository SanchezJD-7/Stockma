# Proposal: 010-owner-activity

## Intent

Agregar el módulo **Actividad** al panel Platform Owner para que el owner pueda consultar un historial paginado de eventos operativos/administrativos de la plataforma, con filtros por búsqueda y rango de fechas, siguiendo el contrato visual del prototipo (`prototype-owner.html`, vista `activity`).

## Scope

### In scope

- Ruta protegida `/owner/activity` dentro del shell owner existente (mismo guard/rol `PlatformOwner`).
- Listado de eventos recientes con paginación.
- Filtros: búsqueda por evento o tenant, fecha desde, fecha hasta.
- Cards de actividad con: acción, tenant, detalle, responsable, fecha, ícono.
- Estado vacío cuando no hay eventos o cuando el filtro no devuelve resultados.
- Contrato backend de lectura para alimentar la vista (sin datos mock en frontend).

### Out of scope

- Mutaciones manuales de actividad (el historial se genera por eventos del sistema).
- Auditoría técnica de bajo nivel (logs de infraestructura).
- Exportación CSV/PDF.
- Permisos nuevos distintos de `PlatformOwner`.

## Approach

- Reusar shell owner y patrones de filtros/paginación ya usados en tenants/income/users.
- Definir fuente de datos de actividad (entidad/read model) alineada al aislamiento por tenant y a los eventos reales del producto.
- Exponer endpoint de lectura paginado/filtrado para owner.
- Frontend: `OwnerActivityPage` desacoplada (contenedor + UI presentacional), tipos y API en `features/platform-owner`.

## Affected Areas

| Area | Impact | Description |
|------|--------|-------------|
| `specs/010-owner-activity/` | New | Proposal/spec/design/tasks del módulo |
| `backend/src/Stockma.Domain/Entities/` | New/Modified | Modelo de actividad (según diseño) |
| `backend/src/Stockma.Infrastructure/Persistence/` | New/Modified | Configuración EF, migración y query/read |
| `backend/src/Stockma.Application/` | New | Query/DTOs de actividad owner |
| `backend/src/Stockma.Api/` | New | Endpoint owner activity |
| `frontend/web/src/features/platform-owner/` | New | API, tipos, página Actividad |
| `frontend/web/src/routes/` | Modified | Ruta `/owner/activity` |
| `frontend/web/src/layouts/owner/` | Modified | Navegación/label si aplica |

## Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| Fuente de “actividad” ambigua (mezclar status history de usuario con eventos de tenant) | High | Definir contrato único en spec antes de implementar |
| Eventos no existen aún para todos los casos del prototipo | Med | Empezar con eventos reales disponibles y dejar explícito el alcance |
| Filtro por fecha inconsistente con timezone | Med | Definir criterio UTC/fecha local en spec y tests |

## Rollback Plan

Revertir la ruta/endpoint/migración del módulo 010. No afecta módulos 005-009 al ser capacidad de lectura aislada.

## Dependencies

- Specs 005-009 completadas (shell owner, tenants, income, users).
- Definición funcional de qué eventos componen “Actividad” (a cerrar en spec).

## Success Criteria

- [ ] Owner autenticado puede ver `/owner/activity` con datos reales.
- [ ] Búsqueda y rango de fechas filtran correctamente.
- [ ] Paginación funciona.
- [ ] Estado vacío visible cuando no hay resultados.
- [ ] Tests backend/frontend cubren contrato y filtros.
