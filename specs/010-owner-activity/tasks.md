# Tasks: 010-owner-activity

## Phase 1 - Dominio / Persistencia
- [x] 1.1 (Red) Tests de dominio para `PlatformActivityEvent` (campos requeridos, actor sistema, occurredAt UTC/offset).
- [x] 1.2 (Green) Crear entidad `PlatformActivityEvent` (o nombre final) con invariantes mínimas.
- [x] 1.3 (Green) Configuración EF + migración + índices (`occurred_at desc`, soporte búsqueda/filtro).
- [x] 1.4 (Refactor) Alinear naming con convenciones del proyecto.

## Phase 2 - Backend lectura
- [x] 2.1 (Red) Tests API/Application para `GET /api/platform/activity`: 401/403 no-owner, 200 contrato paginado.
- [x] 2.2 (Red) Tests filtros: `search` por acción/tenant, `dateFrom/dateTo` rango inclusive, rango incompleto no filtra.
- [x] 2.3 (Red) Test lista vacía: 200 con paginación coherente.
- [x] 2.4 (Green) DTOs/query/reader SQL en `Application/Platform/Activity/*`.
- [x] 2.5 (Green) Endpoint `PlatformActivityController/PlatformController` + wiring DI.
- [x] 2.6 (Refactor) Reusar patrones de paginación/filtros owner existentes.

## Phase 3 - Emisión de eventos reales
- [x] 3.1 Definir catálogo inicial de eventos a emitir (acciones reales existentes).
- [x] 3.2 (Red) Tests de integración/unitarios: acción real genera registro de actividad.
- [x] 3.3 (Green) Registrar eventos desde casos de uso/servicios existentes (mínimo viable).
- [x] 3.4 (Refactor) Centralizar helper/servicio de registro para evitar duplicación.

## Phase 4 - Frontend
- [ ] 4.1 (Red) Tests `OwnerActivityPage`: render, loading/empty/error, filtros, paginación.
- [x] 4.2 (Green) Tipos + método `getActivity` en `platform-service.ts`.
- [x] 4.3 (Green) `OwnerActivityPage` (toolbar búsqueda/fechas, cards, paginación, empty state).
- [x] 4.4 (Green) Ruta/nav `/owner/activity` en shell owner.
- [x] 4.5 (Refactor) Extraer helpers de formato fecha local y presentación.

## Phase 5 - Verificación
- [x] 5.1 Tests backend del módulo pasan. (Domain 15/15, API PlatformActivityEndpoints 6/6, Application dashboard 2/2)
- [ ] 5.2 Tests frontend del módulo pasan. (Owner suite: 37/40 pasan; 3 fallos en 2 tests de TenantDetailModal/OwnerTenantsPage por botones de acción no renderizados con showActions=false; no son regresión de actividad.)
- [x] 5.3 Verificación manual visual contra `prototype-owner.html` (desktop/mobile).
- [x] 5.4 Confirmar que no hay datos mock y que fechas se muestran en zona horaria local. (seed cleanup verificado: 0 filas; fechas via formatLongDate/formatLongDateTime)

## Ajustes posteriores (fuera del plan inicial, ya aplicados)
- [x] A1. Dashboard owner usa actividad real de BD (`PlatformDashboardActivityDto` + reader/query) en vez de lista vacia hardcodeada.
- [x] A2. `OwnerDashboardPage` consume dashboard real por hook (`useOwnerDashboard`), sin props mock.
- [x] A3. Logica de filtros/fetch/paginacion extraida a hooks por feature (`useOwnerActivityPage`, `useOwnerTenantsPage`, `useOwnerIncomePage`).
- [x] A4. Validacion de rango de fechas reutilizable (`useDateRangeGuard` / `notifyDateRangeError`).
- [x] A5. Iconos de actividad centralizados en `activity/activity-icons.tsx` (sin duplicacion).
- [x] A6. Dashboard actividad reciente muestra icono real + `accion · tenant` + fecha local.
- [x] A7. Cleanup de datos mock de visualizacion ejecutado (`cleanup-activity-seed.sql`, 0 filas seed restantes).
