# Tasks: owner-dashboard

## 1. Dominio y persistencia

- [x] 1.1 Agregar `TenantStatus` enum (`Active`, `Trial`, `Suspended`).
- [x] 1.2 Extender `Tenant` con `Name`, `BusinessType?`, `Plan?`, `Status`, `CreatedAt`, `City?`, `ContactPhone?` (reglas/defaults de dominio).
- [x] 1.3 Actualizar `TenantConfiguration` para mapear nuevas columnas.
- [x] 1.4 Crear migración EF `AddTenantProfileFields` (defaults/backfill seguros para filas existentes) y actualizar snapshot.

## 2. Backend (resumen dashboard)

- [x] 2.1 Crear DTOs/contrato de respuesta: `tenantSummary` (total/active/trial/suspended), `recentTenants` (id,name,plan,status,createdAt), `recentActivity` (vacío).
- [x] 2.2 Crear query/handler MediatR `GetPlatformOwnerDashboardQuery`.
- [x] 2.3 Implementar conteos por agregación SQL (`COUNT(*) FILTER`/equivalente EF traducido a SQL), sin cargar filas para contar.
- [x] 2.4 Implementar tenants recientes: `CreatedAt >= UtcNow - 30 días`, orden desc por `CreatedAt`, sin límite (todos los del último mes).
- [x] 2.5 Exponer `GET /api/platform/dashboard` en `PlatformController` con `[Authorize(Policy = AuthorizationPolicies.PlatformOwner)]`.
- [x] 2.6 Tests backend: 401/403 no-owner/no-auth, 200 owner con contrato correcto, conteos agregados, filtro últimos 30 días, `recentActivity` vacío.

## 3. Frontend (dashboard)

- [x] 3.1 Agregar tipos y `getDashboard()` en `platform-service.ts`.
- [x] 3.2 Crear `OwnerDashboardPage` (KPIs, tabla tenants recientes, bloque actividad vacía) alineado a `prototype-owner.html`/tokens.
- [x] 3.3 Estados UI: loading, error, vacío en tenants recientes, vacío en actividad reciente.
- [x] 3.4 Interacción: filas solo hover (sin click/modal); botón “Ver todos” navega a `/owner/tenants`.
- [x] 3.5 Integrar en `OwnerApp.tsx` (reemplazar placeholder de `/owner`).
- [x] 3.6 Tests frontend: render KPIs/datos, estados vacío/loading/error, “Ver todos” navega, filas sin acción.

## 4. Verificación

- [x] 4.1 Ejecutar tests backend relevantes.
- [x] 4.2 Ejecutar tests frontend relevantes (`tsc` + vitest de owner/dashboard).
- [x] 4.3 Validación manual visual contra `prototype-owner.html` (desktop/mobile).

## Notas

- No persistir métricas derivadas (usuarios/ingresos/última actividad) en `Tenant`.
- No implementar actividad real; solo empty state.
- No agregar navegación/modal de detalle de tenant.