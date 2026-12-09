# Exploración: Owner Dashboard (Spec 6)

## Contexto

- Cambio: `owner-dashboard` (Spec 6).
- Alcance: **solo** módulo Dashboard (`/owner`, `view-dashboard` del prototipo). Sin Tenants, Ingresos, Usuarios y roles ni Actividad.
- Spec 5 ya entregó: shell owner, rutas/guard, perfil, sesión/logout, `GET /api/platform/profile`.
- Modo de artefactos: archivos visibles en repo (sin Engram).

## Estado actual

### Prototipo (fuente de verdad)
`prototype-owner.html` (`renderDashboard`, `#view-dashboard`) calcula desde mock `state.tenants` / `state.activity`:
- 4 tarjetas KPI: `TENANTS TOTALES` (`tenants.length`), `ACTIVOS`, `EN PRUEBA`, `SUSPENDIDOS` (filtrados por `status`).
- **Tenants recientes**: `state.tenants.slice(0,4)` con columnas `Tenant (name)`, `Plan`, `Estado` (pill), `Fecha de alta` (`createdAt`). Filas clickeables (`openTenantModal`) y “Ver todos” navega a `tenants`.
- **Actividad reciente**: filtra actividad de hoy (`a.at.slice(0,10) === TODAY`), muestra ícono + `action` + nombre de tenant + `at`; “Ver registro” navega a `activity`; estado vacío “Sin actividad registrada hoy.”.
- Para este spec el alcance es solo dashboard (sin drill-down/modal/navegación funcional a otros módulos).

### Frontend actual
- `frontend/web/src/features/platform-owner/OwnerApp.tsx` renderiza `<Placeholder title='Dashboard' />` para `/owner`.
- `frontend/web/src/services/platform-service.ts` solo tiene `getProfile()` (`GET /api/platform/profile`).
- Rutas owner ya incluyen `/owner`.

### Backend / dominio actual (verificado)
- `backend/src/Stockma.Api/Controllers/PlatformController.cs` expone solo `[Authorize(Policy=PlatformOwner)] GET /api/platform/profile` (MediatR `GetPlatformOwnerProfileQuery`).
- `backend/src/Stockma.Domain/entities/Tenant.cs` = solo `Id` + `Settings` (sin nombre, estado, plan, createdAt, slug, businessType).
- `backend/src/Stockma.Domain/entities/TenantSettings.cs` = configuración/branding.
- `backend/src/Stockma.Infrastructure/Persistence/Configurations/TenantConfiguration.cs` mapea `tenants(id)`; `StockmaDbContext` expone `Tenants`/`TenantSettings`.
- No existe estado de tenant (activo/suspendido/prueba), no endpoint de resumen dashboard, no entidad de actividad/auditoría.

### Nota técnica (cross-tenant)
`Tenant` no implementa `ITenantEntity` (no tiene `TenantId`), por lo que el filtro global EF en `StockmaDbContext` no aplica a `tenants`; `TenantSessionInterceptor` solo setea `app.tenant` cuando hay tenant resuelto. La policy `PlatformOwner` ya protege endpoints platform, pero la consulta del dashboard debe ser explícitamente de plataforma/cross-tenant (no depender de contexto tenant).

## Áreas afectadas

- `prototype-owner.html` (solo referencia de contrato UI).
- `frontend/web/src/features/platform-owner/OwnerApp.tsx` — reemplazar placeholder por vista dashboard real.
- Nuevo componente(s) dashboard en `frontend/web/src/features/platform-owner/components/` + estilos (alineados a prototipo/tokens).
- `frontend/web/src/services/platform-service.ts` (+ tests) — agregar DTO/fetch (ej. `GET /api/platform/dashboard`).
- `backend/src/Stockma.Api/Controllers/PlatformController.cs` — agregar endpoint dashboard (PlatformOwner).
- Nueva query/DTO Application (MediatR) para resumen dashboard.
- Si se muestran KPIs/tenants reales: `Tenant` entity, `TenantConfiguration`, migración EF/snapshot, posible seed/bootstrap (cambio de dominio + esquema).
- Tests: authz/shape backend y estados loading/error/render frontend.

## Enfoques

### 1) Modelo mínimo de estado de tenant + endpoint resumen (recomendado base)
- Agregar campos mínimos a `Tenant`: `Name`, `Status` (Activo/En prueba/Suspendido), `Plan`, `CreatedAt` (solo lo necesario). Migración con defaults/backfill seguros.
- `GET /api/platform/dashboard` (PlatformOwner) devuelve conteos + tenants recientes.
- **Conteos en SQL (no cargar filas):**
  ```sql
  SELECT
    COUNT(*) AS total,
    COUNT(*) FILTER (WHERE status = 'Activo') AS active,
    COUNT(*) FILTER (WHERE status = 'EnPrueba') AS trial,
    COUNT(*) FILTER (WHERE status = 'Suspendido') AS suspended
  FROM tenants;
  ```
  (o `GROUP BY status`). 500 registros no son problema de performance; materializar filas para contar sí es el patrón equivocado.
- **Tenants recientes en SQL:** `SELECT id,name,plan,status,created_at FROM tenants ORDER BY created_at DESC LIMIT 4;`
- Pros: datos reales, contrato claro, escalable. Contras: cambio de dominio+esquema; hay que definir semántica de estado. Esfuerzo: Medio.

### 2) Endpoint de solo lectura sobre esquema actual (transicional)
- Consultar `tenants` tal cual y devolver totales con desglose desconocido/vacío.
- Pros: sin migración. Contras: no puede producir Activo/En prueba/Suspendido ni nombre/plan/fecha reales (no existen); contrato descartable/retrabajo. Esfuerzo: Bajo/Medio.

### 3) Enfoque 1 + actividad diferida explícitamente (corte recomendado)
- Entregar KPIs reales + tenants recientes por endpoint resumen; `recentActivity: []` (o ausente) y mantener estado vacío “Sin actividad registrada hoy.”
- Sin modelo de actividad/auditoría en este spec (no hay fuente de verdad).
- Pros: honesto, evita inventar infraestructura de auditoría; respeta alcance solo dashboard. Contras: actividad no real hasta spec futuro. Esfuerzo: Medio.

## Recomendación

Enfoque 3 (incluye 1): modelo mínimo de tenant + `GET /api/platform/dashboard` (PlatformOwner) con conteos agregados en SQL (`COUNT(*) FILTER`/agrupado) y `LIMIT 4` tenants recientes; “Actividad reciente” queda como estado vacío explícito hasta que exista fuente real. **No** contar cargando filas. Mantener contrato solo dashboard (sin payload de modal tenant, sin lógica de otros módulos).

## Riesgos

- Faltan campos de esquema (name/status/plan/createdAt): requiere migración + reglas de default/backfill.
- Ciclo de vida “En prueba / Suspendido” no definido (estado almacenado mínimo es fácil; transiciones/reglas pueden pertenecer a specs posteriores).
- No hay modelo de actividad/auditoría: inventar actividad sería engañoso; diferir explícito.
- El agregado cross-tenant no debe depender de efectos del GUC/filtro tenant; hoy es seguro porque `Tenant` es global, pero la query debe ser explícitamente de plataforma.
- Tamaño medio (dominio/migración + 1 query/endpoint + 1 servicio/componente frontend + tests), manejable si actividad y acciones de gestión de tenants quedan fuera.

## Listo para propuesta

Sí — pendiente cerrar 3 decisiones en la propuesta:
1. Campos mínimos de `Tenant` / enum de estado + migración/defaults.
2. Contrato de respuesta del dashboard (conteos + tenants recientes + actividad vacía/diferida).
3. Comportamiento de click en “tenants recientes” (inerte/placeholder; sin modal ni navegación a módulo fuera de alcance).