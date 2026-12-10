# Tasks: 007-owner-tenants

## Review Workload Forecast

| Campo | Valor |
|---|---|
| Líneas cambiadas estimadas | ~700-1000 |
| Riesgo presupuesto 400 líneas | Alto |
| PRs encadenados recomendados | Sí |
| Split sugerido | PR1 backend lectura → PR2 logout actividad → PR3 frontend tenants |
| Estrategia de entrega | ask-on-risk |
| Estrategia de cadena | pending (recomendada: stacked-to-main) |

Decision needed before apply: No
Chained PRs recommended: No
Chain strategy: size-exception
400-line budget risk: High

### Suggested Work Units

| Unidad | Objetivo | PR probable | Notas |
|---|---|---|---|
| 1 | Dominio + migración + endpoint listado tenants (read-only) + tests | PR 1 | Base `main`; incluye tests/docs de contrato |
| 2 | Hook logout `LastActivityAt` best-effort + tests | PR 2 | Depende de PR 1 (campo en Tenant) |
| 3 | UI `/owner/tenants` completa + service + routing + tests | PR 3 | Depende de PR 1 (contrato API) |

## Fase 1: Dominio y persistencia

- [x] 1.1 Extender `Domain/Entities/Tenant.cs`: agregar `UpdatedAt`, `LastActivityAt?`; métodos de toque (`TouchActivity`, actualización) sin mutar `CreatedAt`.
- [x] 1.2 Actualizar `Infrastructure/Persistence/Configurations/TenantConfiguration.cs` para mapear `updated_at` y `last_activity_at`.
- [x] 1.3 Crear migración EF `AddTenantDirectoryFields` con backfill `updated_at = created_at`; actualizar snapshot.
- [x] 1.4 Tests dominio: `CreatedAt` inmutable, `UpdatedAt` cambia en actualización, `LastActivityAt` nullable.

## Fase 2: Backend listado tenants (read)

- [x] 2.1 Crear DTOs/contrato en `Application/Platform/Tenants/*` (`TenantListItem` con `details` anidado, paginación, charts, filtro).
- [x] 2.2 Crear `GetPlatformTenantsQuery` + handler MediatR; validar `search` efectivo solo con `>=3` chars.
- [x] 2.3 Implementar reader SQL en `Infrastructure/Platform/*`: filtros, paginación `pageSize=10`, `COUNT(*) OVER()`, `usersCount` COUNT SQL real por `TenantId`, admin derivado null-safe, `generatedRevenue=0`, agregados charts por misma CTE/filtro (sin N+1/memoria).
- [x] 2.4 Exponer `GET /api/platform/tenants` en `Api/Controllers/PlatformController.cs` con `[Authorize(Policy=PlatformOwner)]` (opcional `GET /{id}` misma forma).
- [x] 2.5 Tests backend: 401/403 no-owner, 200 contrato, paginación 10, filtros/search>=3, charts coherentes con filtro, `usersCount` SQL, `generatedRevenue=0`.

## Fase 3: Última actividad (logout)

- [ ] 3.1 En `Application/Identity/*` + `Infrastructure/Identity/*` + `Api/Controllers/AuthController.cs`, registrar `LastActivityAt` en logout (best-effort, sin romper logout si falla).
- [ ] 3.2 Tests: logout actualiza `LastActivityAt`; no se toca en login/refresh; fallo de escritura no bloquea respuesta logout.

## Fase 4: Frontend Owner Tenants

- [ ] 4.1 Extender `frontend/web/src/services/platform-service.ts` con tipos/`getTenants()` (items+details+pagination+charts).
- [ ] 4.2 Crear `features/platform-owner/components/OwnerTenantsPage/*` (vista + CSS): búsqueda/filtros/chips removibles, estado `draft` vs `applied`, `Aplicar` deshabilitado sin cambios, `Limpiar` en header "Listado de tenants".
- [ ] 4.3 Implementar tabla (10 filas), paginación, charts (estado/plan/rubro) y modal detalle renderizado desde `item.details` (sin fetch extra).
- [ ] 4.4 Botones Suspender/Reactivar visibles sin acción (UI only). Usar estilos globales/colores HTML; crear variante global si falta y actualizar botón "Editar" de Mi perfil manteniendo tamaño.
- [ ] 4.5 Rutear vista real en `features/platform-owner/OwnerApp.tsx` (reemplazar placeholder `/owner/tenants`).
- [ ] 4.6 Tests frontend: carga inicial, search>=3, chips/quitar, aplicar disabled sin cambios, limpiar, paginación, modal desde details, botones sin acción, estados loading/error/vacío.

## Fase 5: Verificación

- [ ] 5.1 Correr tests backend relevantes (Platform/Auth/Domain).
- [ ] 5.2 Correr `tsc` + vitest frontend relevantes (owner tenants/service/guard).
- [ ] 5.3 Validación manual visual contra `prototype-owner.html` (desktop/mobile).

## Notas

- No persistir métricas derivadas (`usersCount`/`generatedRevenue`); `generatedRevenue=0` hasta fuente real.
- Sin badge "En línea"; `lastActivityAt` solo logout best-effort.
- Sin acción real de suspender/reactivar ni endpoints de comando.
- Respeta convención `specs/<change>/`; sin abrir `openspec/`.

