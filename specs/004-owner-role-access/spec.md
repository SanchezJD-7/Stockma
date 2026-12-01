# Spec 004 - Owner Role Access (Platform Owner 2FA Bypass)

## Objetivo

Permitir que el usuario owner/creador de Stockma omita el 2FA (confirmación de dispositivo por OTP SMS) durante el login, con detección **server-side** basada en roles cargados desde DB. El 2FA permanece obligatorio para el resto de usuarios.

## Contexto

- Login actual: `LoginCommandHandler` verifica credenciales, setea tenant context, evalúa `RequireSecondFactorAsync()`; si el tenant no requiere 2FA o el dispositivo es confiable emite tokens; si no, emite OTP y retorna `RequiresDeviceConfirmation`.
- `VerifyCredentialsAsync` devuelve `LoginIdentity(UserId, TenantId, Roles)` con roles leídos desde DB (`user_roles`/`roles`). No hay confianza en input del cliente para roles.
- Roles actuales: `TenantRoles.TenantAdmin`, `TenantRoles.Member`. `TenantRoles.IsKnown` bloquea roles desconocidos en `RegisterUserCommand` y `SetUserRoleCommand`.
- No existe hoy rol de plataforma. `ApplicationUser` requiere `TenantId` (modelo tenant-scoped).

## Alcance

- Rol plataforma dedicado (ej. `PlatformOwner`) **fuera** de `TenantRoles.All/IsKnown`.
- Seed del rol plataforma por migración DB.
- Bypass de 2FA en login solo cuando la identidad DB-backed contiene el rol plataforma.
- Guardas anti-escalamiento en comandos tenant-admin.
- Guardas de protección: comandos tenant-admin no pueden mutar cuentas con rol plataforma.
- Tests de aplicación/infra según corresponda.

## Fuera de alcance

- UI/plataforma completa de administración de owners.
- Asignación del rol por endpoints tenant-admin.
- Cambio de contrato HTTP de login.
- Bypass por email hardcodeado, flag de cliente o configuración no auditable.
- Gestión del usuario owner como usuario tenant administrable por tenant-admin.

## Requisitos

### Requirement: Aislamiento de rol plataforma

El sistema MUST definir un rol plataforma dedicado fuera de roles asignables por tenant. El rol MUST NOT estar incluido en `TenantRoles.All` ni ser aceptado por `TenantRoles.IsKnown`.

#### Scenario: Taxonomía tenant excluye rol plataforma

- GIVEN la taxonomía de roles tenant usada por comandos administrativos
- WHEN se evalúa el rol plataforma con `TenantRoles.IsKnown`
- THEN el resultado MUST ser `false`
- AND `TenantRoles.All` MUST NOT contener el rol plataforma

### Requirement: Bypass de 2FA por rol plataforma DB-backed

El sistema MUST detectar acceso owner solo desde roles DB-backed retornados por verificación de credenciales. Después de setear tenant context, el login MUST emitir tokens antes de política 2FA tenant, dispositivo confiable y OTP, cuando los roles de identidad contienen el rol plataforma. El cliente MUST NOT poder influir en este bypass.

#### Scenario: Owner plataforma omite 2FA

- GIVEN un usuario con credenciales válidas y rol plataforma asignado en DB
- AND el tenant requiere segundo factor o el dispositivo no es confiable
- WHEN envía `POST /api/auth/login`
- THEN el sistema MUST setear tenant context de la identidad resuelta
- AND MUST emitir access/refresh tokens sin requerir confirmación de dispositivo
- AND MUST NOT emitir OTP

#### Scenario: Usuario no-owner mantiene 2FA normal

- GIVEN un usuario con credenciales válidas sin rol plataforma
- AND el tenant requiere segundo factor
- AND el dispositivo no es confiable
- WHEN envía `POST /api/auth/login`
- THEN el sistema MUST responder `RequiresDeviceConfirmation` / `requiresDeviceConfirmation`
- AND MUST emitir OTP por el flujo normal

### Requirement: Guardia anti-escalamiento y protección de cuenta plataforma

Los endpoints/comandos tenant-admin MUST rechazar la asignación del rol plataforma. Además, MUST NOT permitir mutaciones tenant-admin sobre cuentas que ya tengan rol plataforma, porque el rol es exclusivo, controlado por ops y fuera de la taxonomía tenant.

#### Scenario: Register rechaza rol plataforma

- GIVEN un tenant admin autenticado
- WHEN envía `POST /api/auth/register` con rol plataforma
- THEN el sistema MUST responder `400 VALIDATION_FAILED`
- AND MUST NOT crear/asignar el rol plataforma

#### Scenario: SetUserRole rechaza asignar rol plataforma

- GIVEN un tenant admin autenticado y un usuario tenant existente
- WHEN envía `PUT /api/admin/users/{userId}/role` con rol plataforma
- THEN el sistema MUST responder `400 VALIDATION_FAILED`
- AND MUST NOT modificar roles del usuario objetivo

#### Scenario: SetUserRole rechaza mutar usuario con rol plataforma

- GIVEN un tenant admin autenticado y un usuario objetivo que tiene rol plataforma
- WHEN envía `PUT /api/admin/users/{userId}/role` con `TenantAdmin` o `Member`
- THEN el sistema MUST responder `400 VALIDATION_FAILED`
- AND MUST NOT remover ni alterar el rol plataforma del usuario objetivo

#### Scenario: SetUserEnabled rechaza mutar usuario con rol plataforma

- GIVEN un tenant admin autenticado y un usuario objetivo que tiene rol plataforma
- WHEN envía la acción tenant-admin para habilitar/deshabilitar ese usuario
- THEN el sistema MUST responder `400 VALIDATION_FAILED`
- AND MUST NOT cambiar el estado de habilitación de la cuenta plataforma

#### Scenario: ResetUserPassword rechaza mutar usuario con rol plataforma

- GIVEN un tenant admin autenticado y un usuario objetivo que tiene rol plataforma
- WHEN envía la acción tenant-admin para resetear su contraseña
- THEN el sistema MUST responder `400 VALIDATION_FAILED`
- AND MUST NOT cambiar contraseña, revocar sesiones ni invalidar OTPs de la cuenta plataforma por esa vía

#### Scenario: SetUserPhoneNumber rechaza mutar usuario con rol plataforma

- GIVEN un tenant admin autenticado y un usuario objetivo que tiene rol plataforma
- WHEN envía la acción tenant-admin para cambiar su número de teléfono
- THEN el sistema MUST responder `400 VALIDATION_FAILED`
- AND MUST NOT cambiar el teléfono, revocar sesiones, trusted devices ni invalidar OTPs de la cuenta plataforma por esa vía

### Requirement: Asignación controlada y seed

El sistema MUST sembrar el rol plataforma por migración DB. La asignación del rol plataforma MUST realizarse solo por caminos controlados server-side/ops, no por APIs tenant-admin.

#### Scenario: Migración siembra rol plataforma

- GIVEN una DB sin el rol plataforma
- WHEN se aplican migraciones Identity/roles
- THEN la fila del rol plataforma MUST existir en `roles`
- AND no se requiere ni permite API tenant-admin para crear esa asignación

## Notas de diseño

- Invariante definida: `PlatformOwner` es exclusivo, solo del owner/creador, y su único propósito es bypass de 2FA en login. No coexiste como rol tenant administrable; no forma parte de `TenantRoles`.
- Comandos tenant-admin no deben asignar `PlatformOwner` ni mutar cuentas que lo tengan. Cualquier cambio sobre esa cuenta se hace por camino controlado/ops.
- `GetRoleAsync`/`SetUserRoleAsync` tienen hoy supuestos de rol único; la implementación debe preservar el rol plataforma y evitar ambigüedad antes de exponer el cambio.
- Asignación real del owner: requiere camino controlado; con modelo actual el usuario debe pertenecer a un tenant.