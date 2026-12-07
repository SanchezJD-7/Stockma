# Design: owner-platform-foundation

## Technical Approach

Slice bloqueante para habilitar acceso owner y shell base, reutilizando auth existente (spec 004). Fuente de verdad visual: `prototype-owner.html`. No se rediseña UI.

- **Acceso**: `/login` sigue usando `AuthFlow`. Tras login exitoso, frontend obtiene identidad owner (`GET /api/platform/profile`) y habilita rutas `/owner/*`.
- **Autorización**: backend agrega política `PlatformOwner`; endpoints `/api/platform/*` requieren rol `PlatformOwner` derivado del token (nunca del cliente).
- **Shell**: layout único owner (sidebar + topbar + main) con las 6 secciones del prototipo. Solo **Mi perfil** tiene datos reales en este slice; el resto son placeholders protegidos.
- **Distinción de vistas**: `/owner/*` es superficie exclusiva owner. Cualquier usuario no-owner que intente acceder ve pantalla de error/acceso denegado (nunca el shell owner).
- **Perfil (MVP)**: lectura real de identidad/perfil del owner. Acciones sensibles del prototipo quedan definidas por contrato/phase (no fake).

## Architecture Decisions

### Decision: Guardia de acceso owner

| Opción | Pros | Contras | Decisión |
|---|---|---|---|
| Solo decodificar JWT en cliente | Simple, sin endpoint nuevo | Token opaco para UI, lógica duplicada, menos confiable para perfil | No |
| `GET /api/platform/profile` como fuente de verdad (usuario autenticado actual) | Backend valida rol, devuelve perfil, simplifica shell, sin exponer/id en URL | 1 endpoint extra | **Elegida** |
| `GET /api/platform/:id` | URL explícita | Superficie IDOR si falla validación; duplica identidad que ya viene en token | No |
| Híbrido (claim + profile) | Rápido y confiable | Más complejidad | No para MVP |

**Rationale**: la identidad sale del token (`sub`/role) validado server-side. El endpoint devuelve el perfil del usuario autenticado actual; no acepta id de recurso por URL. Si no hay rol `PlatformOwner`, responde 403.

### Decision: Ruteo frontend mínimo

| Opción | Pros | Contras | Decisión |
|---|---|---|---|
| Router completo | Escalable | Overhead innecesario para estado actual (App.tsx simple) | No ahora |
| Ruteo mínimo por `pathname` + mapa de vistas owner | Consistente con código actual, bajo riesgo | Menos features de router | **Elegida** |

**Rationale**: mantener patrón simple; se puede migrar a router cuando haya más módulos reales.

### Decision: Alcance Mi perfil (MVP)

| Área prototipo | MVP foundation | Nota |
|---|---|---|
| Datos personales (nombre, email, rol) | Lectura real desde `/profile` | Datos reales |
| Avatar | Mostrar iniciales/avatar si existe URL; edición diferida | Sin upload real salvo contrato definido |
| Cambio de contraseña | Diferido (contrato) | Requiere endpoint seguro; no inventar |
| Sesiones activas/cerrar | Diferido (contrato) | Requiere modelo/API de sesiones |
| Historial de accesos | Diferido (contrato) | Requiere auditoría/registro |

**Rationale**: entrega valor bloqueante (acceso + shell + identidad) sin fake actions.

## Data Flow

```text
Browser /login
  -> AuthFlow -> POST /api/auth/login
  -> auth-store.setSession(accessToken)
  -> GET /api/platform/profile (Bearer)
     -> PlatformOwner policy OK => profile JSON
     -> no owner / sin rol / 403 => clear/deny + pantalla de acceso denegado
  -> render /owner (OwnerShell)

OwnerShell nav
  -> Dashboard/Tenants/Ingresos/Usuarios/Actividad: placeholder protegido
  -> Mi perfil: render profile from /profile

Intento de acceso no-owner a /owner/*
  -> guard detecta ausencia de identidad PlatformOwner o API responde 403
  -> mostrar pantalla de error/acceso denegado (sin renderizar shell owner)

Logout
  -> POST /api/auth/logout
  -> clearSession()
  -> redirect /login
```

## File Changes

| File | Action | Description |
|------|--------|-------------|
| `frontend/web/src/App.tsx` | Modify | Resolver rutas `/login`, `/owner/*`, fallback landing. |
| `frontend/web/src/features/auth/store/auth-store.ts` | Modify | Mantener token; agregar limpieza/estado compatible con owner session. |
| `frontend/web/src/features/auth/components/AuthFlow/AuthFlow.tsx` | Modify | Al autenticar PlatformOwner, redirigir a `/owner`. |
| `frontend/web/src/features/platform-owner/OwnerShell.tsx` | Create | Shell (sidebar/topbar/main) según prototipo. |
| `frontend/web/src/features/platform-owner/OwnerProfilePage.tsx` | Create | Mi perfil (lectura real + secciones del prototipo). |
| `frontend/web/src/features/platform-owner/owner-nav.ts` | Create | Definición de 6 secciones/rutas owner. |
| `frontend/web/src/features/platform-owner/platform-owner.css` (o styles del proyecto) | Create | Estilos alineados al prototipo. |
| `frontend/web/src/services/platform-service.ts` | Create | `getProfile()` contra `/api/platform/profile`. |
| `backend/src/Stockma.Api/Controllers/PlatformController.cs` | Create | `GET /api/platform/profile` (`[Authorize(Policy=PlatformOwner)]`). |
| `frontend/web/src/features/platform-owner/AccessDeniedPage.tsx` | Create | Pantalla de error/acceso denegado para no-owner. |
| `backend/src/Stockma.Application/Identity/AuthorizationPolicies.cs` | Modify | Agregar `PlatformOwner` policy name. |
| `backend/src/Stockma.Api/Program.cs` | Modify | Registrar policy `PlatformOwner` por rol. |
| `backend/src/Stockma.Application/Identity/Queries/GetPlatformOwnerProfileQuery.cs` | Create | Query perfil owner. |
| `backend/tests/Stockma.Api.IntegrationTests/*Platform*` | Create/Modify | 401/403/200 para `/api/platform/me`. |
| `frontend/web/src/**/*.test.tsx` | Create/Modify | Guard, shell render, profile load, logout. |

## Interfaces / Contracts

### `GET /api/platform/profile` (PlatformOwner, usuario autenticado actual)

Request: sin id en URL. La identidad se resuelve desde claims del token (`sub`, `role`).

Response 200:
```json
{
  "userId": "guid",
  "email": "owner@stockma.local",
  "displayName": "Stockma Owner",
  "role": "PlatformOwner",
  "tenantId": "guid"
}
```

Errores:
- 401 no autenticado.
- 403 autenticado pero sin rol `PlatformOwner` (bloqueo obligatorio).
- Cualquier intento no-owner a `/owner/*` o `/api/platform/*` termina en denegación; UI muestra pantalla de error/acceso denegado.

### AuthZ

```csharp
options.AddPolicy(
    AuthorizationPolicies.PlatformOwner,
    policy => policy.RequireRole(PlatformRoles.PlatformOwner));
```

### Frontend route map (mínimo)

- `/owner` -> Dashboard placeholder (default)
- `/owner/tenants` -> placeholder
- `/owner/income` -> placeholder
- `/owner/users` -> placeholder
- `/owner/activity` -> placeholder
- `/owner/profile` -> Mi perfil (real)

## Testing Strategy

| Layer | What to Test | Approach |
|-------|-------------|----------|
| Backend integration | `/api/platform/profile` authz (401/403/200) | WebApplicationFactory + usuarios de test |
| Backend unit/app | Query perfil owner | test query handler (roles/claims) |
| Frontend unit | auth-store + platform-service | Vitest |
| Frontend UI | guard redirect, access denied screen, shell nav, theme toggle, logout, profile render | Vitest + Testing Library |
| Regression | login tenant existente | tests AuthFlow/login existentes |

## Migration / Rollout

No migration required. Usa rol/infra de spec 004. Rollout detrás de ruta `/owner/*`; sin impacto en landing ni login tenant.

## Open Questions

- Ninguna bloqueante para iniciar implementación del slice 005.

## Decisiones cerradas en revisión

- Endpoint de perfil: `GET /api/platform/profile` (sin id en URL, identidad desde token).
- No-owner en `/owner/*` o `/api/platform/*`: 403 + pantalla de acceso denegado, sin renderizar shell owner.
- MVP Mi perfil: lectura real (nombre/correo/rol/avatar visible si existe). Contraseña/sesiones/historial/edición avatar quedan diferidas.
- No se agregan campos PII extra (documento, domicilio, nacimiento, etc.) en 005; solo si aparece caso real futuro.
