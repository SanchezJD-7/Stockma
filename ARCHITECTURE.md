# Arquitectura de Stockma

Este documento define la estructura oficial del repositorio y las reglas para agregar código nuevo sin romper la modularidad.

## Objetivo

- **Backend:** monolito modular por dominios de negocio.
- **Frontend:** feature-sliced / screaming architecture, con capas transversales claras.
- **Regla base:** lo global/transversal va separado del dominio; cada dominio vive aislado y se subdivide por sub-features cuando crece.

## Backend (`backend/`)

### Capas

- `src/Stockma.Domain`: modelo de dominio (entidades, value objects, enums, reglas/servicios de dominio, excepciones de dominio).
- `src/Stockma.Application`: casos de uso (commands/queries), contratos/puertos (interfaces), DTOs/modelos de aplicación, validaciones y orquestación.
- `src/Stockma.Infrastructure`: implementaciones técnicas (EF Core, repositorios/readers, Identity, email, tenancy, persistencia, DI).
- `src/Stockma.Api`: entrada HTTP (controllers, middleware, auth wiring, Program/DI de API).
- `src/Stockma.Worker`: procesos background.

Dependencias permitidas:
- `Domain` -> (nadie)
- `Application` -> `Domain`
- `Infrastructure` -> `Application` + `Domain`
- `Api/Worker` -> `Application` + `Infrastructure` (+ `Domain` solo si es estrictamente necesario)

No hacer: que `Application` dependa de `Infrastructure`/EF; que `Domain` dependa de capas externas.

### Módulos de negocio (oficiales)

- `Identity` (auth, usuarios, dispositivos, roles, tokens)
- `Platform` (administración global del owner: dashboard, directorio de tenants, etc.)
- `Tenants` (configuración/branding/operación del tenant)
- `Products`
- `Batches`
- `Waitlist`
- `Common` (solo lo realmente transversal)

### Árbol oficial (resumen)

```text
backend/src/
  Stockma.Domain/
    Common/
    Entities/            # entidades (no mover en masa por compatibilidad con migraciones)
    Enums/
    Exceptions/
    Services/            # reglas/servicios de dominio (ej. WaitlistRules, BatchStatusCalculator)
    ValueObjects/
  Stockma.Application/
    Common/
    DependencyInjection/
    <Module>/
      Commands/
      Queries/
      Contracts/         # interfaces/puertos (cuando el módulo crezca)
      Models/            # DTOs/resultados (cuando el módulo crezca)
      Exceptions/        # si aplica
  Stockma.Infrastructure/
    DependencyInjection/
    Persistence/
      Configurations/
      Interceptors/
      Migrations/
    <Module>/            # implementación del módulo (repos/readers/accounts)
    Email/               # transversal
    Identity/            # transversal/técnico de identidad
  Stockma.Api/
    Controllers/
    Middleware/
    Cli/

backend/tests/
  Stockma.Domain.Tests/<Module|Common>/
  Stockma.Application.Tests/<Module|Common>/
  Stockma.Infrastructure.Tests/<Module|Common>/
  Stockma.Api.Tests/<Module|Common>/
  Stockma.Architecture.Tests/
```

### Reglas Backend

- Agrupar por módulo, no por tipo técnico global. Evitar un `Services/` o `Dtos/` global con dominios mezclados.
- `Platform` = administración global (owner). `Tenants` = operación/configuración del tenant. No mezclar.
- Un archivo nuevo de caso de uso va en `Application/<Module>/Commands` o `Queries`.
- Un puerto/interfaz de persistencia/servicio externo va en `Application/<Module>` (o `Contracts/` si el módulo ya lo usa).
- La implementación EF/HTTP/SMTP/etc. va en `Infrastructure/<Module>` o carpeta técnica transversal (`Email`, `Identity`, `Persistence`).
- Tests reflejan el módulo del código fuente. Fixtures compartidas pueden quedar en `Common/` o raíz del proyecto de tests.
- No reescribir migraciones aplicadas. Para cambios de esquema crear migración nueva.

## Frontend (`frontend/web/src`)

### Capas

- `styles/`: tokens, temas y primitivas visuales puras sin lógica de negocio (botones, `Modal`, `FormAlert`, `Toaster`, textos).
- `shared/`: reutilizable entre dominios (componentes UI compartidos, cliente HTTP, notify, stores transversales, helpers genéricos).
- `features/`: dominios de negocio/UI por feature.
- `assets/`: recursos estáticos.

### Árbol oficial (resumen)

```text
frontend/web/src/
  assets/
  styles/
    tokens.css
    theme/
    components/          # primitivas visuales puras
  shared/
    http/                # cliente HTTP + testkit
    notify/
    state/
    components/          # DataTable, GlobalLoading, FullScreenProgress, etc.
  features/
    auth/
      api/
      components/
      hooks/
      store/
      styles/
      utils/
      index.ts
    landing/
      api/
      components/
      landing.css
      landing.module.css
      landing-texts.ts
      types.ts
      index.ts
    platform-owner/
      api/
      shell/             # OwnerShell, OwnerRouteGuard, AccessDenied, placeholders
      dashboard/
      profile/
      tenants/           # siguiente sub-feature (cuando exista)
      OwnerApp.tsx
      owner-routes.ts
      owner-profile-store.ts
      owner-theme.ts
      owner.constants.tsx
  App.tsx
  main.tsx
```

### Reglas Frontend

- No crear clientes API de dominio en `src/services/`. Cada dominio pone su cliente en `features/<dominio>/api/`.
- `shared/` no importa desde `features/`. `features/` sí puede importar desde `shared/` y `styles/`.
- Una feature no debe depender internamente de otra feature salvo composición explícita en el entrypoint/routing (ej. `App.tsx`).
- Co-ubicar por componente: `Component.tsx` + `Component.css|module.css` + `Component.test.tsx` en la misma carpeta.
- Cuando una feature tiene múltiples vistas/flujos, dividir en sub-features (`shell/`, `dashboard/`, `profile/`, `tenants/`...). No dejar un `components/` plano con muchas responsabilidades.
- Si son 1-2 archivos muy pequeños y estables, mantener plano dentro de la sub-feature; crear subcarpeta cuando hay responsabilidad propia o el bloque va a crecer.

### Árbol de decisión (dónde crear un archivo)

1. ¿Es token/tema/primitiva visual sin negocio? -> `styles/`.
2. ¿Es reutilizable entre 2+ dominios (tabla, loader, modal base, http, notify)? -> `shared/`.
3. ¿Es lógica/UI de un dominio? -> `features/<dominio>/...`
4. ¿Dentro de una feature grande (ej. owner) pertenece a una vista/flujo? -> `features/<dominio>/<sub-feature>/`.
5. ¿Es llamada HTTP del dominio? -> `features/<dominio>/api/`.
6. ¿Es estado local del dominio? -> `features/<dominio>/store/` o hook.
7. ¿Es ruta/punto de entrada del módulo? -> raíz de la feature (`OwnerApp.tsx`, `owner-routes.ts`).

## Convenciones

- Nombres descriptivos por responsabilidad (`PlatformTenantDirectoryReader`, `OwnerDashboardPage`).
- Tests junto al código en frontend; en backend, en el proyecto de tests correspondiente bajo carpeta de módulo.
- Evitar carpetas "misc/utils" sin dominio claro.
- Antes de crear una carpeta nueva, revisar si ya existe el módulo/sub-feature correcto.
