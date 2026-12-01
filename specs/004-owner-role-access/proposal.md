# Proposal: Owner Role Access (Platform Owner 2FA Bypass)

## Intent

Permitir que el creador/owner de Stockma inicie sesión sin fricción de 2FA (OTP por dispositivo/SMS), manteniendo la detección **server-side**, basada en DB, y sin exponer lógica sensible al cliente. El 2FA debe seguir siendo obligatorio para el resto de usuarios.

## Scope

### In Scope
- Definir rol de plataforma dedicado, separado de roles tenant (`TenantRoles.All/IsKnown`).
- Sembrar el rol de plataforma en DB mediante migración Identity.
- Bypass en `LoginCommandHandler` después de `tenantContext.Set(...)` y antes de 2FA/trusted-device/OTP, usando `LoginIdentity.Roles` cargados desde DB.
- Mantener guardas anti-escalamiento: `RegisterUserCommand` y `SetUserRoleCommand` deben rechazar la asignación del rol de plataforma.
- Mantener guardas de protección: comandos tenant-admin no deben modificar/deshabilitar/resetear cuentas que tengan rol plataforma.
- Tests de bypass, no-regresión, prevención de escalamiento y protección de cuenta owner.

### Out of Scope
- UI/RBAC completo de administración de plataforma.
- Gestión multi-owner o tooling tenant-admin para asignar rol plataforma.
- Cambios de contrato en respuesta de login.
- Omitir 2FA por configuración enviada por cliente.
- Permitir que el owner actúe como rol tenant administrable por tenant-admin.

## Capabilities

### New Capabilities
- `platform-owner-access`: rol plataforma asignado en DB permite bypass de 2FA/OTP en login, con detección server-side.

### Modified Capabilities
- None.

## Approach

**Approach 1 (recomendado, esfuerzo bajo):** rol plataforma separado + seed en DB + bypass por rol DB-backed en login.

- `VerifyCredentialsAsync` ya devuelve `LoginIdentity(UserId, TenantId, Roles)` con roles leídos desde DB.
- `LoginCommandHandler` evalúa `identity.Roles.Contains(PlatformRoles.PlatformOwner)` solo en servidor.
- Si es owner plataforma: emite tokens; no consulta trusted device ni emite OTP.
- Si no: flujo actual intacto (RequireSecondFactor, trusted device, OTP).

## Affected Areas

| Area | Impact | Description |
|------|--------|-------------|
| `backend/src/Stockma.Application/Identity/TenantRoles.cs` | Modified | Mantener taxonomía tenant; no incluir rol plataforma en `All/IsKnown`. |
| `backend/src/Stockma.Application/Identity/PlatformRoles.cs` (o equivalente) | New | Constante de rol plataforma. |
| `backend/src/Stockma.Application/Identity/Commands/LoginCommand.cs` | Modified | Bypass antes de 2FA. |
| `backend/src/Stockma.Infrastructure/Persistence/Migrations/*` | New | Seed del rol en tabla `roles`. |
| `backend/src/Stockma.Application/Identity/Commands/RegisterUserCommand.cs` | Verified | Rechaza asignación de rol plataforma. |
| `backend/src/Stockma.Application/Identity/Commands/SetUserRoleCommand.cs` | Modified | Rechaza asignación de rol plataforma y operaciones sobre usuarios con rol plataforma. |
| `backend/src/Stockma.Application/Identity/Commands/SetUserEnabledCommand.cs` | Modified | Rechaza deshabilitar/habilitar usuarios con rol plataforma por vía tenant-admin. |
| `backend/src/Stockma.Application/Identity/Commands/ResetUserPasswordCommand.cs` | Modified | Rechaza reset tenant-admin sobre usuarios con rol plataforma. |
| `backend/src/Stockma.Application/Identity/Commands/SetUserPhoneNumberCommand.cs` | Modified | Rechaza cambio de teléfono tenant-admin sobre usuarios con rol plataforma. |
| `backend/src/Stockma.Infrastructure/Identity/UserAccounts.cs` | Verified | Carga roles desde DB; revisar invariante de rol único/reporting. |
| `backend/tests/Stockma.Application.Tests/*` | Modified | Cobertura de bypass, no-regresión y guardas. |

## Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| Rol plataforma entra en `TenantRoles.IsKnown/All` y permite escalamiento | Medium | Mantener rol fuera de taxonomía tenant; tests negativos en register/set-role. |
| Supuestos de rol único (`GetRoleAsync`/`SetUserRoleAsync`) causan ambigüedad o daño colateral | Medium | Invariante explícita: `PlatformOwner` es exclusivo, no administrable por tenant-admin; comandos tenant-admin rechazan mutaciones sobre usuarios con rol plataforma; tests de comportamiento. |
| Bypass demasiado amplio | Low | Check exacto por constante de rol DB-backed; logging de auditoría sin secretos. |

## Rollback Plan

Revertir el cambio en `LoginCommandHandler`, eliminar/neutralizar seed del rol por migración de seguimiento si aplica, y quitar asignación controlada del owner. El flujo tenant 2FA vuelve al comportamiento actual.

## Dependencies

- Camino controlado para asignar rol plataforma al usuario owner real (migración/seed/script interno/ops).
- Definir tenant al que pertenece el usuario owner en el modelo actual (TenantId obligatorio).

## Success Criteria

- [ ] Usuario con rol plataforma DB-assigned inicia sesión sin 2FA/OTP.
- [ ] Usuarios sin rol plataforma mantienen flujo 2FA/trusted-device/OTP normal.
- [ ] `RegisterUserCommand` y `SetUserRoleCommand` rechazan asignación de rol plataforma.
- [ ] Comandos tenant-admin rechazan mutaciones sobre usuarios con rol plataforma (rol, enabled, reset password, teléfono).
- [ ] Tests cubren bypass, no-regresión, prevención de escalamiento y protección de cuenta owner.