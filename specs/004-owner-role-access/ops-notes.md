# PlatformOwner - Camino controlado de asignación

## Invariante

- `PlatformOwner` es un rol de plataforma, exclusivo del owner/creador.
- Solo habilita bypass de 2FA en login.
- No es rol tenant-administrable: no está en `TenantRoles.All/IsKnown`.
- Ningún endpoint/comando tenant-admin debe asignarlo ni mutar cuentas que lo tengan.

## Asignación controlada (ops)

1. Aplicar migraciones Identity (incluye seed del rol `PlatformOwner` en `roles`).
2. Crear o identificar el usuario owner real en `users` con `TenantId` válido (modelo actual exige tenant).
3. Asegurar hash de contraseña compatible con Identity (`PasswordHasher<ApplicationUser>` / UserManager).
4. Insertar relación en `user_roles` para `(user_id, role_id de PlatformOwner)` por SQL/operación interna controlada.
5. No asignar `PlatformOwner` por endpoints tenant-admin.

## Tenant destino

Confirmado: **StockmaAdministrator** (tenant interno del owner). La cuenta owner debe pertenecer a este tenant en el modelo actual.