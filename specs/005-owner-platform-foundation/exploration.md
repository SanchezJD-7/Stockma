# Exploration: owner-platform-foundation

## Contexto (Engram)

- Obs #770 (`architecture/owner-dashboard-sdd-split`): primer slice bloqueante del owner dashboard.
- Base ya existente (spec 004): rol `PlatformOwner` aislado de tenant roles, bypass 2FA server-side en login, seed/migración y usuario owner configurado en Neon.
- Decisión guardada: reutilizar `/login` existente (sin flujo nuevo, sin trabajo de 2FA).
- Referencia visual/UX obligatoria para diseño: `prototype-owner.html`.

## Estado actual

### Backend
- Auth ya resuelve login por DB y emite tokens; `PlatformOwner` bypasea 2FA (`specs/004-owner-role-access/*`).
- No existen endpoints `api/platform/*` ni superficie de perfil/sesión owner.
- Controllers actuales: `AuthController`, `AdminUsersController`, `TenantController`, `ProductsController`, `BatchesController`, `DevicesController`, `WaitlistController`.
- JWT incluye claims/roles (según diseño 004/JwtTokenService), pero el frontend no los consume.

### Frontend
- `frontend/web/src/App.tsx`: switch simple por `window.location.pathname` (`/login` -> `AuthFlow`, resto -> `LandingPage`). No router.
- `frontend/web/src/features/auth/store/auth-store.ts`: sesión mínima en localStorage (`accessToken`, `expiresAt`), sin identidad/roles.
- `frontend/web/src/services/auth-service.ts`: login/confirm-device/refresh/logout contra `/api/auth/*`; login devuelve token o `requiresDeviceConfirmation`.
- No hay shell owner, ni guard por rol, ni vistas `/owner/*`.

### Prototipo (`prototype-owner.html`)
- Login owner + shell con sidebar/topbar.
- Navegación: Dashboard, Tenants, Ingresos, Usuarios y roles, Actividad, Mi perfil.
- Topbar: contexto, theme toggle light/dark, avatar a perfil, logout.
- Mi perfil: avatar, datos personales, cambio de contraseña, sesiones activas/cerrar sesión, historial de accesos.
- Módulos de negocio (dashboard/tenants/ingresos/usuarios/actividad) tienen UI de referencia, pero su lógica/datos no pertenecen a foundation.

## Áreas afectadas

- `frontend/web/src/App.tsx` — entrada/ruteo mínimo hacia owner shell.
- `frontend/web/src/features/auth/*` — post-login, sesión, logout, identidad/guard.
- `frontend/web/src/services/auth-service.ts` (o servicio platform) — consumo de sesión/perfil owner.
- `frontend/web/src/features/*` (nuevo owner shell/profile) — layout, navegación, tema, perfil.
- `backend/src/Stockma.Api/Controllers/*` (nuevo `Platform*`) — contratos base `/api/platform/*`.
- `backend/src/Stockma.Application/*` + `Infrastructure/*` — queries/commands para perfil owner, sesiones/accesos (según alcance).
- `backend/tests/*` — cobertura de autorización `PlatformOwner` y no-regresión tenant.

## Enfoque recomendado (foundation)

1. **Acceso**: reutilizar `/login`; tras login exitoso, detectar `PlatformOwner` server-side (claim/rol en token o endpoint `GET /api/platform/me`) y redirigir a shell owner. No-owner mantiene comportamiento actual.
2. **Shell**: layout owner basado en prototipo (sidebar/topbar/main), navegación por secciones, theme toggle persistido, logout real (`/api/auth/logout` + clear session).
3. **Mi perfil (MVP usable)**: datos visibles del owner + acciones soportadas por backend existente/seguro. Contratos explícitos para avatar/sesiones/historial; si no hay soporte backend aún, UI se ciñe al prototipo pero con alcance técnico definido (ver proposal).
4. **Contratos base**: prefijo `/api/platform/*`, autorización solo `PlatformOwner`, sin exponer datos tenant-admin.

## Riesgos

- El store actual no conoce rol/identidad: sin `me/claims`, el guard puede quedar frágil.
- Scope creep: el prototipo incluye módulos de negocio completos; foundation debe limitarse a shell + perfil + acceso.
- Sesiones/historial de accesos: el prototipo los muestra, pero hoy no hay modelo/API explícita de sesiones activas/auditoría de accesos para owner.
- Ruteo: mantener solución simple (consistente con el proyecto) sin introducir complejidad innecesaria.

## Ready for Proposal

Sí. El siguiente paso es cerrar alcance MVP de `005-owner-platform-foundation` (qué entra en perfil/sesiones en esta entrega) y bajar `proposal.md`.
