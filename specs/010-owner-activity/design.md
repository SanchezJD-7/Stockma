# Diseño: 010-owner-activity

## Resumen

Módulo de lectura para `PlatformOwner` en `/owner/activity`. Reusa shell owner y patrón de lista paginada/filtrada (similar a users/tenants). La fuente será una tabla dedicada de eventos de actividad de plataforma, persistida por el backend cuando ocurren acciones reales.

## Decisiones

| Decisión | Opción elegida | Motivo |
|---|---|---|
| Fuente de datos | Tabla dedicada `platform_activity_events` | El feed mezcla eventos de tenant, usuarios, pagos y sistema; no hay una sola tabla origen hoy |
| Generación | Registro explícito desde casos de uso/servicios existentes al ocurrir la acción | Datos reales, trazables; sin mock ni “inferencia” en lectura |
| Contrato API | `GET /api/platform/activity` paginado | Consistente con módulos owner |
| Búsqueda | `search` sobre acción y nombre de tenant (case-insensitive) | Alineado al prototipo |
| Fechas filtro | `dateFrom`/`dateTo` (inclusive) sobre `occurredAt`; solo aplica si ambos vienen | Alineado al prototipo |
| Visualización de fecha | Zona horaria local del navegador/usuario | Regla global confirmada |
| Icono | String controlado por backend (`icon`) mapeado a Material Icons en UI | UI simple; backend define semántica por tipo |
| Aislamiento | Evento guarda `tenant_id` (nullable solo si evento global de plataforma) + datos denormalizados mínimos de display (`tenant_name`) o join controlado | Lectura owner global; no exponer secretos |

## Modelo de datos (propuesto)

Entidad `PlatformActivityEvent` (nombre tentativo):
- `Id` (Guid)
- `TenantId` (Guid?, null solo para evento global)
- `TenantName` (string?, snapshot display)
- `Action` (string, corta)
- `Detail` (string)
- `ActorName` (string; “Sistema” cuando aplique)
- `Icon` (string)
- `OccurredAt` (DateTimeOffset, UTC)

Notas:
- `OccurredAt` se guarda en UTC/offset; UI convierte a zona local.
- No almacenar payload sensible.
- Índice por `occurred_at desc`; índice de soporte para búsqueda/filtro según implementación (tenant_name/action).

## API

`GET /api/platform/activity?search=&dateFrom=&dateTo=&page=&pageSize=`
- AuthZ: `PlatformOwner`.
- Default: `page=1`, `pageSize=12` (máx 50).
- Orden: `occurred_at desc`.
- Respuesta:

```json
{
  "items": [
    {
      "id": "...",
      "tenantId": "...",
      "tenantName": "Farmacia Central",
      "action": "Cambio de plan",
      "detail": "...",
      "actorName": "Admin Stockma",
      "icon": "workspace_premium",
      "occurredAt": "2026-12-02T10:27:00Z"
    }
  ],
  "pagination": { "page": 1, "pageSize": 12, "totalItems": 0, "totalPages": 0 }
}
```

Errores: 401/403 no owner; 400 para params inválidos.

## Frontend

- `OwnerActivityPage` (contenedor) + componentes presentacionales (toolbar, cards/lista, paginación, empty state).
- `platform-service.ts`: `getActivity(...)`.
- `owner-routes.ts` / `OwnerApp.tsx`: ruta `activity` -> `/owner/activity`.
- Formato de fecha/hora con util compartido que respete zona horaria local del navegador.

## Emisión de eventos (fase inicial)

Registrar eventos reales desde puntos existentes (mínimo viable, sin inventar):
- Cambio de estado de tenant (si existe flujo) / cambios administrativos owner.
- Cambio de plan (si existe).
- Creación/registro relevante de tenant.
- Cambios de estado de usuario (reusar `UserStatusHistory` como disparador o registrar evento paralelo).
- Pagos/plataforma: eventos de facturación/pago cuando existan.

Los eventos no cubiertos aún no se muestran (lista vacía es válida). No usar datos mock.

## Riesgos / tradeoffs

- **Catálogo incompleto al inicio**: se mitiga listando eventos realmente emitidos y mostrando vacío honesto.
- **Denormalización `tenantName`**: simplifica lectura; si cambia nombre, eventos históricos pueden mantener snapshot (decidir en implementación).
- **Volumen**: bajo/medio; paginación y índice por fecha son suficientes.

## Pruebas

- Backend: authZ 401/403, paginación, filtro search, filtro rango fechas, rango incompleto, lista vacía.
- Frontend: render cards, búsqueda, rango fechas, paginación, empty state, formato fecha local.