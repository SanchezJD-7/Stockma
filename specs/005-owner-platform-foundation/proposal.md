# Proposal: Owner Platform Foundation

## Intent

Habilitar la base del panel owner de Stockma para que un usuario `PlatformOwner` entre por el `/login` existente y acceda a un shell privado alineado a `prototype-owner.html`, con navegación, tema, sesión/logout y módulo **Mi perfil**. Este slice desbloquea los SDDs de negocio (tenants, usuarios/actividad, ingresos/dashboard) sin mezclar su lógica.

## Scope

### In Scope
- Reutilizar login actual (`/api/auth/login`, refresh/logout) sin cambios de 2FA.
- Guard post-login y protección de rutas owner: solo `PlatformOwner` accede a `/owner/*`; no-owner mantiene flujo actual.
- Shell owner según prototipo: sidebar, topbar, contexto, navegación, theme toggle light/dark persistido, avatar y logout.
- Rutas/secciones owner: Dashboard, Tenants, Ingresos, Usuarios y roles, Actividad, Mi perfil (módulos de negocio como placeholders protegidos, sin datos reales).
- Módulo Mi perfil MVP: mostrar identidad/perfil del owner (`GET /api/platform/profile`, usuario autenticado actual, sin id en URL) y estructura visual del prototipo.
- Contratos base `/api/platform/*` con autorización `PlatformOwner` derivada del token y convención de errores consistente.
- Distinción estricta de vistas: no-owner nunca renderiza shell owner; ante intento de acceso ve pantalla de error/acceso denegado.
- Definir contratos explícitos para acciones de perfil del prototipo (avatar, cambio de contraseña, sesiones, historial de accesos) y marcar su implementación por fase.

### Out of Scope
- KPIs/dashboard real, gestión tenants, usuarios/roles tenant, actividad y ingresos (SDDs 2-4).
- Nuevo flujo de login/2FA o cambios en auth tenant.
- Gestión multi-owner, invitaciones o RBAC platform avanzado.
- Auditoría/sesiones multi-dispositivo completa si no existe soporte backend verificable (se deja contrato, no implementación ficticia).

## Capabilities

### New Capabilities
- `owner-platform-access`: guard/ruta protegida para `PlatformOwner` reutilizando auth existente.
- `owner-platform-shell`: layout owner (nav/topbar/theme/logout) alineado al prototipo.
- `owner-profile`: vista Mi perfil con datos reales de identidad y contratos base de cuenta.

### Modified Capabilities
- None.

## Approach

- Frontend: extender `App.tsx` con ruteo mínimo (sin sobreingeniería), manteniendo patrón simple del proyecto; agregar store de identidad owner (rol/claims o `/me`).
- Backend: nuevo controller/endpoint `GET /api/platform/profile` (y contratos base) bajo política de autorización `PlatformOwner`; identidad tomada del token, no de parámetros cliente.
- UI: tomar `prototype-owner.html` como fuente de verdad visual (estructura, jerarquía, labels, theme). No rediseñar.
- Perfil: implementar lectura real primero; acciones sensibles (password/sesiones/avatar) solo si hay endpoint seguro existente o se especifica en design como fase explícita.

## Affected Areas

| Area | Impact | Description |
|------|--------|-------------|
| `frontend/web/src/App.tsx` | Modified | Ruteo/entrada a shell owner protegido. |
| `frontend/web/src/features/auth/store/auth-store.ts` | Modified | Sesión + identidad/rol para guard. |
| `frontend/web/src/services/auth-service.ts` | Modified | Logout/refresh integrado al shell; posible `me`. |
| `frontend/web/src/features/platform-owner/*` (nuevo) | New | Shell, navegación, perfil, placeholders. |
| `backend/src/Stockma.Api/Controllers/PlatformController.cs` (nuevo) | New | Endpoints `/api/platform/*` base. |
| `backend/src/Stockma.Application/*Platform*` | New | Query/DTO de perfil owner. |
| `backend/src/Stockma.Api/Program.cs` / auth policies | Modified/Verified | Política/autorización `PlatformOwner`. |
| `backend/tests/*` | New/Modified | AuthZ y no-regresión. |

## Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| Guard cliente basado solo en token opaco | Medium | Validar rol por claim decodificada o `GET /api/platform/me`; backend como fuente de verdad. |
| Scope creep hacia módulos de negocio | High | Placeholders sin data real; contratos solo base. |
| Perfil promete acciones sin backend | Medium | Design separa “read now” vs “contract later”; no fake actions. |
| Inconsistencia visual con prototipo | Medium | Design usa secciones/estructura del `prototype-owner.html` como checklist. |

## Rollback Plan

Revertir rutas `/owner/*`, feature platform-owner frontend y endpoints `/api/platform/*`. El login/landing y auth tenant quedan intactos; spec 004 no se toca.

## Dependencies

- Spec 004 aplicada (rol PlatformOwner + login bypass).
- Decisión de estrategia de identidad cliente (JWT claims vs `/api/platform/me`).
- Confirmación de alcance MVP de Mi perfil (solo lectura vs incluye cambio password/sesiones).

## Success Criteria

- [x] `PlatformOwner` puede loguear por `/login` y entrar al shell owner.
- [x] Usuario no-owner no accede a `/owner/*`.
- [x] Shell reproduce estructura del prototipo: nav, topbar, theme toggle, logout.
- [x] Mi perfil muestra datos reales del owner desde `GET /api/platform/profile`.
- [x] Endpoints `/api/platform/*` rechazan usuarios sin rol `PlatformOwner` (401/403 según caso).
- [x] Usuario no-owner que intenta acceder a `/owner/*` ve pantalla de error/acceso denegado (sin shell owner).
- [x] Build/tests relevantes pasan sin regresión de auth tenant.
