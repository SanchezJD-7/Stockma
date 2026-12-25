# Tasks: 009-owner-users-roles

## Review Workload Forecast

| Campo | Valor |
|---|---|
| Líneas cambiadas estimadas | ~700-1100 |
| Riesgo presupuesto 400 líneas | Alto |
| PRs encadenados recomendados | Sí |
| Split sugerido | PR1 backend/modelo/lectura/historial + PR2 frontend owner users |
| Estrategia de entrega | ask-on-risk |
| Estrategia de cadena | pending (recomendada: stacked-to-main) |

Decision needed before apply: No
Chained PRs recommended: Yes
Chain strategy: stacked-to-main
400-line budget risk: High

### Suggested Work Units

| Unidad | Objetivo | PR probable | Notas |
|---|---|---|---|
| 1 | Modelo usuario (campos mínimos) + enum/entidad historial + migración + tests | PR 1 | Base `main`; sin mock data |
| 2 | Read model usuarios por tenant (filtros/paginación/AuthZ) + tests | PR 1 | Reusa patrón owner reader SQL |
| 3 | Read model historial de estado + endpoint + tests | PR 1 | Lista vacía si no hay eventos |
| 4 | Frontend `OwnerUsersPage` (selector tenant, búsqueda, cards, paginación) + service + ruta + tests | PR 2 | Depende del contrato PR 1 |
| 5 | Modal historial + estados loading/error/empty + verificación final | PR 2 | Alineado a prototipo |

## Fase 1: Modelo y persistencia (TDD)

- [ ] 1.1 (Red) Agregar tests de dominio para `UserStatusHistory` (ids requeridos, transición válida/normalizada, razón/actor/fecha requeridos).
- [ ] 1.2 (Green) Crear `Domain/Enums/UserStatus.cs` (`Active`, `Trial`, `Suspended`).
- [ ] 1.3 (Green) Crear entidad `Domain/Entities/UserStatusHistory.cs` con invariantes.
- [ ] 1.4 (Green) Modificar `Infrastructure/Identity/ApplicationUser.cs` para agregar campos mínimos: `DisplayName`, `Status`, `CreatedAt`, `LastAccessAt?`, `SuspendedAt?` (con defaults seguros).
- [ ] 1.5 (Green) Agregar configuración EF para `ApplicationUser` (si falta) y `UserStatusHistory` (tabla, FK/relación, longitudes, índices por `TenantId`, `UserId`, `OccurredAt`).
- [ ] 1.6 (Green) Modificar `StockmaDbContext.cs` si se requiere `DbSet<UserStatusHistory>`.
- [ ] 1.7 (Green) Crear migración EF `AddOwnerUserDirectory` + actualizar snapshot; definir backfill seguro para usuarios existentes.
- [ ] 1.8 (Refactor) Ajustar nombres/mapeos para consistencia con convenciones existentes.

## Fase 2: Backend listado de usuarios (TDD)

- [ ] 2.1 (Red) Agregar tests API/Application para `GET /api/platform/users`: 401/403 no-owner, 400 tenantId inválido/faltante, 200 contrato paginado.
- [ ] 2.2 (Red) Agregar tests de búsqueda (`search` >=3 por nombre/email, 1-2 chars no filtra) y paginación (page/pageSize/totalPages).
- [ ] 2.3 (Red) Agregar test de tenant sin usuarios / sin coincidencias: 200 lista vacía con paginación coherente.
- [ ] 2.4 (Green) Crear DTOs/contratos en `Application/Platform/Users/*` (query/result/item/pagination).
- [ ] 2.5 (Green) Implementar `GetPlatformUsersQuery` + handler con validación/normalización (`tenantId`, `search`, `page`, `pageSize<=50`).
- [ ] 2.6 (Green) Definir `IPlatformUserReader` e implementar `PlatformUserReader` (SQL) con join usuario+rol, filtro por tenant, búsqueda por nombre/email, orden estable y `COUNT(*) OVER()`/conteo equivalente.
- [ ] 2.7 (Green) Exponer `GET /api/platform/users` en `PlatformController` con `[Authorize(Policy=PlatformOwner)]`.
- [ ] 2.8 (Green) Registrar reader en DI.
- [ ] 2.9 (Refactor) Consolidar mapeo de rol/estado para UI sin duplicación.

## Fase 3: Backend historial de estado (TDD)

- [ ] 3.1 (Red) Agregar tests API/Application para `GET /api/platform/users/{userId}/status-history`: 401/403 no-owner, 404 usuario inexistente, 200 lista vacía cuando no hay historial.
- [ ] 3.2 (Red) Agregar test de orden descendente y shape (`fromStatus`, `toStatus`, `occurredAt`, `reason`, `actorName`).
- [ ] 3.3 (Green) Crear query/DTOs de historial en `Application/Platform/Users/*`.
- [ ] 3.4 (Green) Implementar lectura SQL de historial en `PlatformUserReader`.
- [ ] 3.5 (Green) Exponer endpoint en `PlatformController`.
- [ ] 3.6 (Refactor) Asegurar que no se exponen campos sensibles y que la consulta valida pertenencia del usuario.

## Fase 4: Frontend Users page (TDD)

- [ ] 4.1 (Red) Agregar tests de service (`platform-service`): `getUsers` arma query params (`tenantId`, `search`, `page`, `pageSize`) y `getUserStatusHistory` llama endpoint correcto.
- [ ] 4.2 (Red) Agregar tests de `OwnerUsersPage`: carga tenants, selecciona tenant, renderiza cards, búsqueda, paginación, empty state.
- [ ] 4.3 (Green) Extender `frontend/web/src/features/platform-owner/api/platform-service.ts` con tipos/funciones users + history.
- [ ] 4.4 (Green) Crear `OwnerUsersPage.tsx` + `.css` (header, selector tenant con búsqueda, buscador nombre/correo, grid de cards, paginación).
- [ ] 4.5 (Green) Implementar estados de carga/error/vacío y mapeo visual de rol/estado (pills + card admin destacada).
- [ ] 4.6 (Green) Rutear `/owner/users` real en `OwnerApp.tsx` (quitar placeholder).
- [ ] 4.7 (Refactor) Extraer helpers pequeños de presentación (labels/formato fechas/rol/estado) sin duplicar fetch.

## Fase 5: Modal historial + verificación

- [ ] 5.1 (Red) Agregar test UI para modal historial: abre al click, muestra eventos, muestra vacío cuando no hay.
- [ ] 5.2 (Green) Crear componente/modal de historial y conectarlo a `getUserStatusHistory`.
- [ ] 5.3 (Green) Manejar loading/error del historial dentro del modal (sin romper la página).
- [ ] 5.4 (Refactor) Alinear estilos con tokens/componentes existentes (Modal/DataTable patterns donde aplique).
- [ ] 5.5 Correr tests backend relevantes (Domain/Application/Api/infra si hay) y frontend (`tsc` + vitest de owner users/service/OwnerApp).
- [ ] 5.6 Validación manual visual contra `prototype-owner.html` (desktop/mobile): selector tenant, búsqueda, cards, paginación, modal historial, estados vacío/error/loading.

## Notas

- TDD obligatorio: cada fase avanza en ciclo **Red -> Green -> Refactor**.
- Sin mock data en runtime; datos reales desde persistencia.
- 009 es read-only: no incluye crear/editar usuario, cambiar rol, suspender/reactivar, sesiones, 2FA ni revocación.
- Si el historial no tiene eventos reales, la UI debe mostrar vacío real (no datos inventados).
- Búsqueda efectiva con `>=3` caracteres (consistencia con specs owner anteriores).
- Respeta convención `specs/<change>/`; no abrir `openspec/`.

## Cierre de alcance

- [ ] **Acciones de usuario (invitar/editar/suspender/cambiar rol/reset)**: diferido a spec posterior.
- [ ] **Sesiones/revocación/2FA/bitácora completa**: diferido (Spec 5 pendientes).
- [ ] **Auditoría cross-módulo**: diferido; 009 solo historial de estado de usuario.
- [ ] **LastAccessAt real completo**: si no existe señal confiable, dejar nullable y cerrar en pasada final.
