# Runbook operativo — DB, migraciones y usuarios

Guía rápida para no depender de memoria. Usar siempre con cuidado: **primero confirmar a qué ambiente/DB apunta la conexión**.

## Reglas de seguridad

- No hardcodear secrets en el repo ni en `appsettings`.
- No pegar contraseñas/connection strings en chats.
- `app_user` = runtime (app). Usuario owner/migraciones = DDL (`dotnet ef`, creación manual controlada).
- Antes de ejecutar cualquier comando, verificar `Host`, `Database` y ambiente.
- En prod, ejecutar en contexto controlado (deploy/ops), no desde una terminal personal “a ciegas”.

## Variables clave

- `ASPNETCORE_ENVIRONMENT`: `Development` / `Production`
- `ConnectionStrings__Postgres`: runtime (app)
- `ConnectionStrings__PostgresMigrations`: migraciones EF / operaciones owner

## 1. Verificar ambiente local

```powershell
$env:ConnectionStrings__Postgres
$env:ASPNETCORE_ENVIRONMENT
Get-Content backend\src\Stockma.Api\appsettings.Development.json
```

Local docker-compose (`ops/docker-compose.yml`): `Host=localhost;Port=5434;Database=stockma;Username=stockma;Password=stockma` (owner/migraciones por defecto del factory).

## 2. Aplicar migraciones

### Local

```powershell
cd C:\Users\User\Documents\Stockma\backend
$env:ASPNETCORE_ENVIRONMENT = "Development"
Remove-Item Env:ConnectionStrings__PostgresMigrations -ErrorAction SilentlyContinue

dotnet ef database update --project src/Stockma.Infrastructure --startup-project src/Stockma.Infrastructure
```

### Prod / otro ambiente

```powershell
cd C:\Users\User\Documents\Stockma\backend
$env:ASPNETCORE_ENVIRONMENT = "Production"
$env:ConnectionStrings__PostgresMigrations = "<OWNER_MIGRATIONS_CONNECTION_STRING>"

dotnet ef database update --project src/Stockma.Infrastructure --startup-project src/Stockma.Infrastructure
```

> Confirmar antes el host/DB destino. No usar `app_user`.

**Formato recomendado para `ConnectionStrings__PostgresMigrations` (EF/Npgsql):**

```powershell
$env:ConnectionStrings__PostgresMigrations = "Host=<HOST>;Port=5432;Database=<DB>;Username=<OWNER_USER>;Password=<PASSWORD>;SSL Mode=Require;Channel Binding=Require;Trust Server Certificate=true"
```

> Si Neon te da una URI `postgresql://...`, convertíla a este formato key-value si `dotnet ef` falla al parsearla.

## 3. Crear tenant (manual/SQL controlado)

El modelo actual no tiene API para crear tenants. `tenants` no tiene columna nombre; se identifica por GUID.

```sql
BEGIN;

SELECT set_config('app.tenant', '<TENANT_ID>', true);

INSERT INTO tenants (id) VALUES ('<TENANT_ID>');

INSERT INTO tenant_settings (
  tenant_id, max_trusted_devices, next_sku_number,
  refresh_token_lifetime_hours, session_idle_timeout_minutes, trusted_device_lifetime_days,
  require_second_factor, country_code, green_months, yellow_months,
  branding_primary, branding_primary_active, branding_primary_bg
)
VALUES (
  '<TENANT_ID>', 2, 1,
  8, 30, 15,
  true, 'CO', 6, 3,
  NULL, NULL, NULL
);

COMMIT;
```

Generar GUID en PowerShell:

```powershell
[guid]::NewGuid()
```

## 4. Crear primer admin de tenant (bootstrap)

Crea el primer `TenantAdmin` de un tenant **ya existente**. No crea el tenant. Usa la conexión **runtime** (`ConnectionStrings__Postgres`, app_user), no la de migraciones.

### Comando rápido

```powershell
cd C:\Users\User\Documents\Stockma\backend

# Ambiente
$env:ASPNETCORE_ENVIRONMENT = "Development" # o Production

# Conexión runtime de la DB del ambiente (app_user)
$env:ConnectionStrings__Postgres = "<RUNTIME_CONNECTION_STRING_APP_USER>"

# Contraseña del nuevo usuario (no pegar en chats)
$env:STOCKMA_BOOTSTRAP_PASSWORD = "<CONTRASEÑA_FUERTE>"

# Verificar destino sin mostrar password
($env:ConnectionStrings__Postgres -replace 'Password=[^;]+','Password=***')

# Crear primer TenantAdmin del tenant
dotnet run --project src/Stockma.Api -- bootstrap-admin --tenant <TENANT_ID> --email <EMAIL> --phone <PHONE_E164>
```

Notas:
- No pegar la contraseña en chats; guardarla en gestor de contraseñas.
- Confirmar que `Host`/`Database` sean del ambiente correcto antes de ejecutar.
- Si el tenant ya tiene usuarios, `bootstrap-admin` falla por diseño.

## 5. Asignar PlatformOwner (solo owner, controlado)

La migración crea el rol `PlatformOwner`, pero no lo asigna. Asignarlo solo por ops/DB.

```sql
-- Verificar rol y usuario
SELECT id, name, normalized_name FROM roles ORDER BY name;
SELECT id, email, tenant_id, normalized_email FROM users WHERE normalized_email = '<EMAIL_NORMALIZADO>';

-- Dejar SOLO PlatformOwner (exclusivo)
BEGIN;
SELECT set_config('app.tenant', '<TENANT_ID>', true);

DELETE FROM user_roles WHERE user_id = '<OWNER_USER_ID>';

INSERT INTO user_roles (user_id, role_id)
SELECT '<OWNER_USER_ID>', id
FROM roles
WHERE normalized_name = 'PLATFORMOWNER';

COMMIT;
```

Verificar (con RLS context):

```sql
BEGIN;
SELECT set_config('app.tenant', '<TENANT_ID>', true);
SELECT u.email, r.name
FROM users u
JOIN user_roles ur ON ur.user_id = u.id
JOIN roles r ON r.id = ur.role_id
WHERE u.id = '<OWNER_USER_ID>';
COMMIT;
```

Resultado esperado: una sola fila, `PlatformOwner`.

## 6. Verificaciones post-cambio

- Login owner: entra sin 2FA/OTP.
- Login usuario normal: sigue pidiendo 2FA/OTP cuando corresponde.
- Tenant-admin no puede mutar cuenta PlatformOwner (rol, enabled, reset password, teléfono).

## 7. Notas RLS

Varias tablas tienen RLS forzada. Si una consulta “no devuelve filas” o falla con RLS, setear contexto:

```sql
SELECT set_config('app.tenant', '<TENANT_ID>', true);
```

En operaciones manuales, usar transacción y `set_config(..., true)`.

## 8. Checklist rápido para prod

- [ ] Deploy con código que incluye la migración.
- [ ] Connection string owner/migraciones del ambiente correcto.
- [ ] `dotnet ef database update` ejecutado.
- [ ] Tenant + tenant_settings creados/confirmados.
- [ ] Usuario owner creado con contraseña fuerte.
- [ ] Rol `PlatformOwner` asignado exclusivo por SQL controlado.
- [ ] Validación login owner vs normal.
- [ ] Validación de guardas tenant-admin sobre cuenta owner.
- [ ] Secret/credenciales rotadas si se expusieron.