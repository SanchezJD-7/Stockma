# Tasks: Owner Role Access (Platform Owner 2FA Bypass)

## 1. Role taxonomy / guards

- [x] 1.1 Agregar constante `PlatformRoles.PlatformOwner` (Application.Identity), separada de `TenantRoles`.
- [x] 1.2 Confirmar que `TenantRoles.All/IsKnown` NO incluyen rol plataforma.
- [x] 1.3 Agregar tests negativos: `RegisterUserCommand` rechaza asignar `PlatformOwner`.
- [x] 1.4 Agregar tests negativos: `SetUserRoleCommand` rechaza asignar `PlatformOwner`.
- [x] 1.5 Agregar guarda: `SetUserRoleCommand` rechaza mutar usuario que ya tiene `PlatformOwner`.
- [x] 1.6 Agregar guarda: `SetUserEnabledCommand` rechaza mutar usuario que ya tiene `PlatformOwner`.
- [x] 1.7 Agregar guarda: `ResetUserPasswordCommand` rechaza mutar usuario que ya tiene `PlatformOwner`.
- [x] 1.8 Agregar guarda: `SetUserPhoneNumberCommand` rechaza mutar usuario que ya tiene `PlatformOwner`.
- [x] 1.9 Agregar tests negativos para 1.5-1.8; verificar que no haya efectos colaterales (roles, enabled, password, teléfono, sesiones, trusted devices, OTPs).

## 2. DB seed

- [x] 2.1 Crear migración para sembrar rol `PlatformOwner` en tabla `roles` (idempotente/segura según patrón existente).
- [x] 2.2 Verificar que la migración no altera taxonomía tenant-admin ni asignaciones.

## 3. Login bypass

- [x] 3.1 En `LoginCommandHandler`, después de `tenantContext.Set(identity.TenantId)`, si roles contienen `PlatformOwner`, retornar `IssueTokensAsync`.
- [x] 3.2 Asegurar que no se consulte trusted device ni se emita OTP en bypass.
- [x] 3.3 (Recomendado) Agregar log estructurado de auditoría del bypass, sin secretos.

## 4. Tests

- [x] 4.1 `LoginCommandTests`: owner con tenant 2FA requerido y device no confiable => tokens, sin OTP, sin trusted-device check.
- [x] 4.2 Verificar no-regresión de tests existentes de login/2FA.
- [x] 4.3 Validar invariante definida: `PlatformOwner` es exclusivo y no administrable por tenant-admin; `GetRoleAsync`/`SetRoleAsync` no deben usarse para quitar o degradar ese rol por vía tenant-admin.

## 5. Operación / asignación controlada

- [x] 5.1 Documentar camino controlado para crear usuario owner real en `users` + `user_roles` (hash Identity compatible, tenant obligatorio). Ver `specs/004-owner-role-access/ops-notes.md`.
- [x] 5.2 Confirmar tenant destino para owner: **StockmaAdministrator** (tenant interno definido por el owner).
- [x] 5.3 No exponer asignación por endpoints tenant-admin.

## 6. Verification

- [x] 6.1 Ejecutar tests de Application relacionados a Identity/Login. (Targeted 73/73, full Application 132/132)
- [x] 6.2 Ejecutar tests de Infra/API si se tocan migraciones o comportamiento integrado. (Infra 258/258 tras ajustar `IdentityIsolationTests.TenantRoles_AreSeeded` para incluir `PlatformOwner` seeded; Api 212/212) (Parcial: Infra UserAccounts 35/35; suite completa Infra/API pendiente)
- [ ] 6.3 Validar manualmente login owner vs usuario normal.
