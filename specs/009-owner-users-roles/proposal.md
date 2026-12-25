# Proposal: Owner Users & Roles

## Intent

Entregar **Usuarios y roles** (`/owner/users`) para que un `PlatformOwner` consulte usuarios por tenant, su rol/estado y el historial de cambios de estado, alineado a `prototype-owner.html` (`renderUsers`). Módulo base read-only para cerrar la estructura owner antes de la pasada final de funcionalidad sensible.

## Scope

### In Scope
- Reemplazar placeholder `/owner/users` por vista real (frontend completo tipo prototipo).
- Selector de tenant (con búsqueda) para consultar usuarios de un tenant.
- Búsqueda por nombre o correo.
- Listado paginado (12 por página) en cards: nombre, correo, rol, estado, último acceso, fecha de alta, fecha de suspensión (si aplica), indicador visual de admin.
- Modal "Historial de cambios de estado" por usuario: `from -> to`, fecha/hora, motivo, responsable.
- Endpoints owner protegidos (`PlatformOwner`) para listar tenants del selector, listar usuarios por tenant y consultar historial de estado.
- Modelo mínimo real para estado visible de usuario e historial (persistencia real, sin mocks en runtime).

### Out of Scope
- Crear/invitar usuario, editar perfil, eliminar usuario.
- Cambiar rol, suspender/reactivar usuario, reset de credenciales.
- Gestión de sesiones/revocación, 2FA, bitácora de accesos completa.
- Impersonación o acciones sobre cuenta.
- Auditoría cross-módulo completa (solo historial de estado de usuario definido aquí).

## Capabilities

### New Capabilities
- `owner-user-directory`: listado cross-tenant (por tenant seleccionado) de usuarios con rol/estado y paginación.
- `owner-user-status-history`: historial de cambios de estado por usuario (lectura).

### Modified Capabilities
- `owner-platform-shell`: `/owner/users` pasa de placeholder a vista real.

## Approach

- **Backend**: consultas MediatR + reader SQL (patrón owner). Reusar `/api/platform/tenants` para selector o exponer DTO liviano; endpoint de usuarios por tenant con búsqueda/paginación; endpoint de historial por usuario.
- **Modelo**: usar `ApplicationUser`/roles Identity como fuente base. Agregar campos mínimos de perfil/estado operativo si faltan (`DisplayName`, `UserStatus`, `CreatedAt`, `LastAccessAt`, `SuspendedAt`) y tabla `user_status_history` para historial real.
- **Frontend**: `OwnerUsersPage` con selector tenant, búsqueda, cards, paginación y modal historial; servicio `platform-service` para contratos/fetch.
- **Seguridad**: solo `PlatformOwner`; no exponer datos sensibles ni secretos.

## Affected Areas

| Area | Impact | Description |
|------|--------|-------------|
| `backend/src/Stockma.Infrastructure/Identity/ApplicationUser.cs` | Modified | Campos mínimos para directorio/estado. |
| `backend/src/Stockma.Domain/Entities/UserStatusHistory.cs` (o equivalente) | New | Historial de cambios de estado. |
| `backend/src/Stockma.Infrastructure/Persistence/*` | New/Modified | Config EF, DbSet/migración. |
| `backend/src/Stockma.Application/Platform/Users/*` | New | Queries/DTOs/reader contracts. |
| `backend/src/Stockma.Infrastructure/Platform/*Users*` | New | Reader SQL. |
| `backend/src/Stockma.Api/Controllers/PlatformController.cs` | Modified | Endpoints owner users/history. |
| `frontend/web/src/features/platform-owner/api/platform-service.ts` | Modified | Contratos/fetch users. |
| `frontend/web/src/features/platform-owner/users/OwnerUsersPage/*` | New | UI. |
| `frontend/web/src/features/platform-owner/OwnerApp.tsx` | Modified | Ruta real. |
| tests backend/frontend | New/Modified | AuthZ, filtros, paginación, modal/historial. |

## Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| Modelo actual de usuario no tiene nombre/estado/historial | High | Agregar campos/tabla mínima con migración; mapear defaults seguros para existentes. |
| Semántica de "estado" de usuario no definida | High | Definir enum y mapeo explícito en spec/design antes de implementar. |
| Historial vacío en datos existentes | Medium | UI/contrato soportan vacío real ("sin cambios registrados"). |
| Mezclar read model con acciones sensibles | Medium | Mantener 009 read-only; acciones en spec posterior. |

## Rollback Plan

Revertir endpoints/UI/migración/campos de 009. `/owner/users` vuelve a placeholder.

## Dependencies

- Specs 004-007 aplicadas.
- Decisión de modelo de estado de usuario e historial (se define en design de este spec).

## Success Criteria

- [ ] `PlatformOwner` ve `/owner/users` con selector de tenant, búsqueda, cards paginadas y modal de historial.
- [ ] Datos salen de persistencia real (sin mocks hardcodeados).
- [ ] Endpoints de usuarios/historial exigen `PlatformOwner` (401/403 a no owner).
- [ ] Búsqueda y paginación funcionan sobre el tenant seleccionado.
- [ ] Historial vacío se muestra correctamente; sin exponer datos sensibles.
- [ ] Tests backend/frontend cubren AuthZ, búsqueda, paginación y render del historial.
