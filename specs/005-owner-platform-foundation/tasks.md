# Tasks 005 - Owner Platform Foundation

> Regla: **TDD obligatorio** (Red -> Green -> Refactor) en cada fase. No implementar sin test previo fallando.

## Fase 1 — Backend base platform (TDD)

- [x] 1.1 RED: agregar tests de integración para `GET /api/platform/profile` (401 sin auth, 403 no-owner, 200 owner).
- [x] 1.2 GREEN: agregar `AuthorizationPolicies.PlatformOwner` y policy en `Program.cs` (`RequireRole(PlatformRoles.PlatformOwner)`).
- [x] 1.3 GREEN: crear query/DTO de perfil owner (`GetPlatformOwnerProfile*`) resolviendo identidad desde claims (`sub`, role, tenant/email) sin aceptar id por parámetro.
- [x] 1.4 GREEN: crear `PlatformController` con `GET /api/platform/profile` protegido por policy `PlatformOwner` (respuesta 200 + errores consistentes).
- [x] 1.5 REFACTOR: limpieza menor (mínima, sin duplicación relevante).

## Fase 2 — Frontend routing + guard (TDD)

- [x] 2.1 RED: tests de `platform-service.getProfile()` (éxito/403).
- [x] 2.2 RED: tests de guard/ruteo (`/owner/*` sin sesión/no-owner => acceso denegado; owner => shell).
- [x] 2.3 GREEN: extender `App.tsx` con ruteo mínimo (`/login`, `/owner`, `/owner/*`, fallback actual).
- [x] 2.4 GREEN: crear `platform-service` (`getProfile`) y guard owner.
- [x] 2.5 GREEN: ajustar `AuthFlow` post-login para cargar perfil y redirigir a `/owner` cuando rol sea `PlatformOwner`; mantener flujo tenant.
- [x] 2.6 REFACTOR: mínimo (placeholder shell; refactor visual queda para Fase 3).

## Fase 3 — Shell owner (TDD)

- [x] 3.1 RED: tests de shell (render nav 6 secciones, theme toggle persiste, logout).
- [x] 3.2 GREEN: crear `OwnerShell` alineado a `prototype-owner.html` (sidebar + topbar + main).
- [x] 3.3 GREEN: implementar navegación de 6 secciones (Dashboard, Tenants, Ingresos, Usuarios y roles, Actividad, Mi perfil).
- [x] 3.4 GREEN: implementar theme toggle light/dark con persistencia local.
- [x] 3.5 GREEN: implementar logout (POST `/api/auth/logout`, clear session, redirect `/login`).
- [x] 3.6 GREEN: placeholders protegidos para módulos no incluidos en 005.
- [x] 3.7 REFACTOR: rutas/labels centralizados en `owner-routes.ts`.

## Fase 4 — Mi perfil MVP (TDD)

- [x] 4.1 RED: tests de Mi perfil cubiertos en shell/app (carga datos reales, muestra nombre/correo/rol).
- [x] 4.2 GREEN: crear `OwnerProfilePage` alineada al prototipo (sección información básica).
- [x] 4.3 GREEN: mostrar datos reales desde `/api/platform/profile` (avatar/iniciales en shell).
- [x] 4.4 GREEN: acciones sensibles diferidas (no implementadas, sin acciones falsas).
- [x] 4.5 REFACTOR: estilos separados (`*.styles.ts`) y copy neutro.

## Fase 5 — Verificación y regresión

- [x] 5.1 Correr tests backend relevantes (Platform/Auth).
- [x] 5.2 Correr tests frontend relevantes (auth/platform owner).
- [x] 5.3 Regresión: tests existentes de auth/login tenant siguen pasando.
- [x] 5.4 Verificación manual contra `prototype-owner.html` (estructura visual y secciones) — estructura/nav/topbar/theme/logout/perfil verificados por tests y revisión contra prototipo.

## Definición de done

- [x] Criterios de éxito del proposal cumplidos.
- [x] No hay regresión en spec 004 / login tenant.
- [x] Artefactos SDD 005 completos en `specs/005-owner-platform-foundation/`.
- [x] Implementación realizada con TDD (tests antes de código por fase).
