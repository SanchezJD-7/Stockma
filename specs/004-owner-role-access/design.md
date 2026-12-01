# Design: Owner Role Access (Platform Owner 2FA Bypass)

## Overview

Cambio pequeño y server-side. Se agrega un rol plataforma (`PlatformOwner`) separado de la taxonomía tenant, se siembra en DB, y `LoginCommandHandler` lo usa para omitir 2FA solo cuando el rol viene en `LoginIdentity.Roles` (cargado desde DB).

## Decision 1: Detección por rol DB-backed

| Option | Pros | Cons | Decision |
|---|---|---|---|
| Rol plataforma en Identity + check en login | Usa infra existente, auditable, server-side, sin contrato nuevo | Requiere cuidar taxonomía y asignación | **Elegida** |
| Flag `IsPlatformOwner` en users | Explícito | Migración de schema, más invasivo | Descartada |
| Allowlist por email/config | Simple | Menos auditable, drift de entornos | Descartada |

## Decision 2: Punto de bypass

Bypass en `LoginCommandHandler.Handle`, después de:

1. `VerifyCredentialsAsync` OK
2. `tenantContext.Set(identity.TenantId)`

Antes de:
- `RequireSecondFactorAsync`
- `IsTrustedAsync`
- `IssueAsync` (OTP)

```csharp
if (identity.Roles.Contains(PlatformRoles.PlatformOwner))
    return await IssueTokensAsync(identity, deviceId, cancellationToken);
```

No se agrega flag al request. No se confía en cliente.

## Decision 3: Taxonomía y protección de rol plataforma

- `PlatformRoles.PlatformOwner` (constante nueva, namespace Application.Identity).
- `TenantRoles.All/IsKnown` siguen conteniendo solo TenantAdmin/Member.
- `PlatformOwner` es exclusivo del owner/creador y solo habilita bypass de 2FA en login; no es rol tenant administrable.
- `RegisterUserCommand` y `SetUserRoleCommand` ya rechazan unknown roles; agregar tests negativos explícitos para PlatformOwner.
- Comandos tenant-admin (`SetUserRole`, `SetUserEnabled`, `ResetUserPassword`, `SetUserPhoneNumber`, y cualquier otro que mute usuarios tenant) MUST rechazar operaciones sobre usuarios que tengan `PlatformOwner`. No deben removerlo ni dañarlo por efecto colateral.
- No exponer asignación por API tenant-admin.

## Decision 4: Asignación controlada

- Seed rol en tabla `roles` por migración EF/SQL (patrón de `20260908040114_AddIdentityAndDeviceTrust.cs`).
- Asignación real al usuario owner por camino controlado: script/operación interna/SQL admin con hash Identity correcto. No endpoint público.
- Modelo actual exige `TenantId` en `users`; el owner debe pertenecer a un tenant (definir tenant "Stockma Platform" o el elegido).

## Data / Security Notes

- `LoginIdentity.Roles` viene de DB via `UserAccounts.ToIdentityAsync` join `user_roles`/`roles`.
- JWT ya incluye roles desde `JwtTokenService`; no es la señal de entrada, solo resultado.
- Agregar log estructurado de auditoría al hacer bypass (sin secretos) — recomendado.
- Invariante: `PlatformOwner` es exclusivo, no tenant-administrable y solo para bypass de login. `GetRoleAsync`/`SetRoleAsync` hoy asumen rol único; cualquier comando tenant-admin que mute usuarios debe detectar `PlatformOwner` y rechazar la operación antes de causar daño colateral. No se debe remover `PlatformOwner` por `SetRoleAsync`.

## Test Plan

- **Application.Tests/LoginCommandTests**: owner con 2FA requerido y device no confiable => tokens emitidos, sin OTP, sin consulta trusted device.
- **No-regresión**: tests existentes de 2FA siguen pasando.
- **RegisterUserCommandTests / SetUserRoleCommandTests**: asignar rol plataforma rechazado con `ValidationFailedException`/400.
- **Protección cuenta plataforma**: `SetUserRoleCommand`, `SetUserEnabledCommand`, `ResetUserPasswordCommand` y `SetUserPhoneNumberCommand` rechazan mutar usuario con `PlatformOwner`; no cambian rol, enabled, password, teléfono, sesiones, trusted devices ni OTPs.
- **Opcional infra**: verificar carga de rol plataforma en `LoginIdentity` si se agrega cobertura.