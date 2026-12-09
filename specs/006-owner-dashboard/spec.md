# Spec 006 - Owner Dashboard

## Objetivo

Entregar el módulo **Dashboard** del panel owner (`/owner`) para `PlatformOwner`, con KPIs de tenants y tenants recientes basados en datos reales, alineado a `prototype-owner.html` (vista `dashboard`).

## Contexto

- Spec 5 entregó shell owner, guard, rutas, perfil y `GET /api/platform/profile`.
- `/owner` hoy renderiza placeholder.
- `Tenant` hoy solo tiene `Id` + `Settings` (sin nombre, estado, plan, fecha de alta).
- No existe endpoint de resumen dashboard ni fuente de actividad/auditoría.

## Alcance

- Dashboard real en `/owner` (solo módulo dashboard).
- Endpoint `GET /api/platform/dashboard` (PlatformOwner).
- KPIs: total, activos, en prueba, suspendidos.
- Tenants recientes: registrados en últimos 30 días, orden desc por fecha de alta.
- Actividad reciente: estado vacío explícito (`recentActivity: []`).
- Botón “Ver todos” navega a `/owner/tenants`.
- Modelo mínimo de `Tenant` + migración.

## Fuera de alcance

- Gestión de tenants (filtros, detalle, modal, suspender/activar).
- Módulos Ingresos, Usuarios y roles, Actividad.
- Auditoría/actividad real.
- Métricas derivadas persistidas (usuarios, ingresos, última actividad).
- Acción al click en fila de tenant reciente.

## Requisitos

### Requirement: Acceso exclusivo al resumen dashboard

El sistema MUST restringir `GET /api/platform/dashboard` a usuarios autenticados con rol `PlatformOwner`.

#### Scenario: Owner consulta dashboard

- GIVEN un usuario autenticado con rol `PlatformOwner`
- WHEN solicita `GET /api/platform/dashboard`
- THEN el backend MUST responder `200`
- AND MUST retornar el contrato de resumen dashboard

#### Scenario: No-owner consulta dashboard

- GIVEN un usuario autenticado sin rol `PlatformOwner` (o no autenticado)
- WHEN solicita `GET /api/platform/dashboard`
- THEN el backend MUST responder `403` (o `401` si no autenticado)
- AND MUST NOT exponer datos de plataforma

### Requirement: Conteo de tenants por agregación SQL

El sistema MUST calcular KPIs por agregación en base de datos, sin cargar filas de tenants a memoria para contar.

#### Scenario: Resumen con tenants existentes

- GIVEN tenants registrados con estados `Active`, `Trial` y `Suspended`
- WHEN se consulta el dashboard
- THEN `tenantSummary.total` MUST ser el total de tenants
- AND `tenantSummary.active/trial/suspended` MUST reflejar el conteo por estado
- AND el cálculo MUST realizarse mediante agregación SQL

#### Scenario: No hay tenants

- GIVEN que no existen tenants registrados
- WHEN se consulta el dashboard
- THEN todos los contadores MUST ser `0`
- AND `recentTenants` MUST ser arreglo vacío

### Requirement: Tenants recientes del último mes

El sistema MUST mostrar tenants recientes registrados en los últimos 30 días.

#### Scenario: Hay tenants recientes

- GIVEN tenants con `CreatedAt` dentro de los últimos 30 días
- WHEN se consulta el dashboard
- THEN `recentTenants` MUST incluir solo tenants con alta en los últimos 30 días
- AND MUST estar ordenados por `CreatedAt` descendente
- AND cada item MUST incluir `id`, `name`, `plan`, `status`, `createdAt`

#### Scenario: No hay tenants recientes

- GIVEN que no hay tenants con alta en los últimos 30 días
- WHEN se renderiza el dashboard
- THEN la UI MUST mostrar estado vacío con mensaje claro
- AND MUST NOT mostrar filas ficticias

### Requirement: Actividad reciente diferida sin datos ficticios

El sistema MUST representar actividad reciente como estado vacío mientras no exista fuente real de auditoría.

#### Scenario: Sin fuente de actividad

- GIVEN que no existe fuente de auditoría/actividad implementada
- WHEN se consulta/renderiza el dashboard
- THEN `recentActivity` MUST ser `[]`
- AND la UI MUST mostrar estado vacío de actividad
- AND MUST NOT inventar eventos

### Requirement: UI dashboard alineada al prototipo

El frontend MUST renderizar el dashboard owner alineado a `prototype-owner.html`.

#### Scenario: Render de dashboard

- GIVEN un `PlatformOwner` autenticado
- WHEN entra a `/owner`
- THEN MUST ver tarjetas KPI (total, activos, en prueba, suspendidos)
- AND MUST ver bloque de tenants recientes
- AND MUST ver bloque de actividad reciente

#### Scenario: Interacción de tenants recientes

- GIVEN la tabla de tenants recientes
- WHEN el usuario pasa el cursor por una fila
- THEN la fila MAY mostrar efecto hover
- AND el click en fila MUST NOT abrir modal ni navegar a detalle
- WHEN el usuario hace click en “Ver todos”
- THEN MUST navegar a `/owner/tenants`

### Requirement: Modelo mínimo de Tenant

El sistema MUST extender `Tenant` con perfil mínimo para soportar el dashboard y evolución futura.

#### Scenario: Campos de perfil/estado

- GIVEN el modelo de Tenant
- WHEN se aplique la migración
- THEN `Tenant` MUST incluir `Name`, `BusinessType`, `Plan`, `Status`, `CreatedAt`, `City`, `ContactPhone`
- AND `Status` MUST soportar `Active`, `Trial`, `Suspended`
- AND campos no requeridos para filas existentes MUST tener default/backfill seguro o ser nullable

#### Scenario: Métricas derivadas

- GIVEN campos como usuarios, ingresos generados y última actividad
- WHEN se diseñe el modelo
- THEN el sistema MUST NOT persistirlos como columnas fuente de verdad en `Tenant`
- AND MUST calcularlos por consulta cuando se implementen

## Contrato

### Endpoint

`GET /api/platform/dashboard`

Autorización: `PlatformOwner`.

### Respuesta 200

```json
{
  "tenantSummary": {
    "total": 0,
    "active": 0,
    "trial": 0,
    "suspended": 0
  },
  "recentTenants": [
    {
      "id": "uuid",
      "name": "string",
      "plan": "string",
      "status": "Active|Trial|Suspended",
      "createdAt": "2026-01-01T00:00:00Z"
    }
  ],
  "recentActivity": []
}
```

### Errores

- `401`: no autenticado.
- `403`: autenticado sin rol `PlatformOwner`.