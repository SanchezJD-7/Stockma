# Proposal: Owner Income

## Intent

Entregar **Ingresos** (`/owner/income`) para que un `PlatformOwner` consulte ingresos de la plataforma (resumen, historial y charts), alineado a `prototype-owner.html` (`renderIncome`). Incluye filtros, paginación y exportación por periodo/filtros; sin integración de pasarela ni conciliación avanzada.

## Scope

### In Scope
- Reemplazar placeholder `/owner/income` por vista real (frontend completo tipo prototipo).
- Resumen: total recibido (completados), pagos completados, pendientes (monto+conteo), movimientos del filtro actual.
- Filtros: búsqueda (tenant/referencia), estado (Completado/Pendiente/Fallido/Reembolsado), método (Tarjeta/Transferencia), periodo rápido (semana/mes/3 meses/semestre), rango fecha desde/hasta, aplicar/limpiar.
- Tabla paginada: Fecha, Tenant, Concepto, Método/Cuenta (marca + enmascarado), Referencia, Monto COP, Estado.
- Charts: evolución de ingresos (línea, completados por fecha), ingresos por método (dona), estado de pagos (dona).
- Exportación de reporte respetando filtros/periodo: **CSV y PDF** (descarga). Word diferido.
- Modelo/lectura real de pagos de plataforma (persistencia mínima) + endpoints `/api/platform/income*` protegidos por `PlatformOwner`.

### Out of Scope
- Integración con pasarela, captura/cobro, reembolsos o conciliación automática.
- Edición/creación manual de pagos desde UI (salvo seed/migración técnica si aplica).
- Exportación Word (diferido).
- Cruce contable completo, facturación electrónica, impuestos.
- Wiring de "Ingresos generados" del módulo Tenants (hoy `0` por falta de fuente; fuente queda disponible para spec posterior).

## Capabilities

### New Capabilities
- `owner-income-ledger`: resumen, listado filtrado/paginado, charts y exportación (CSV/PDF) de pagos.

### Modified Capabilities
- `owner-platform-shell`: `/owner/income` pasa de placeholder a vista real.

## Approach

- **Dominio/persistencia**: nueva entidad `PlatformPayment` (id, tenantId, date, concept, method, brand, maskedAccount, reference, amountCop, status, createdAt) + migración EF. Sin mock data; datos reales en DB.
- **Backend**: query/reader SQL con filtros, agregados y paginación (sin N+1/cálculo en memoria). Endpoint `GET /api/platform/income` (summary+items+charts+pagination). Export `GET /api/platform/income/export?format=csv|pdf&...` genera archivo server-side con **los mismos filtros** (sin paginación) para consistencia/authz/locale; frontend solo dispara descarga blob.
- **Frontend**: ampliar `platform-service.ts`; crear `OwnerIncomePage` (carpeta propia + CSS, tokens/componentes globales, patrones de tenants) y rutear en `OwnerApp.tsx`. Fechas en timezone local consistente.

## Affected Areas

| Area | Impact | Description |
|------|--------|-------------|
| `backend/src/Stockma.Domain/Entities/PlatformPayment.cs` | New | Modelo mínimo de pago plataforma. |
| `backend/src/Stockma.Infrastructure/Persistence/*` | New/Modified | Config EF, DbSet, migración. |
| `backend/src/Stockma.Application/Platform/Income/*` | New | Queries/DTOs/export. |
| `backend/src/Stockma.Api/Controllers/PlatformController.cs` | Modified | Endpoints income/export. |
| `frontend/web/src/services/platform-service.ts` | Modified | Contratos/fetch/download income. |
| `frontend/web/src/features/platform-owner/OwnerApp.tsx` | Modified | Ruta real. |
| `frontend/web/src/features/platform-owner/components/OwnerIncomePage/*` | New | UI resumen/filtros/tabla/charts/export. |
| tests backend/frontend | New/Modified | AuthZ, filtros, agregados, export, render. |

## Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| No existe fuente real/gateway de pagos | High | Persistencia real mínima; ingestión/gateway fuera de scope; sin mock en runtime. |
| Definición de "cuenta/marca" incompleta | Medium | Campos mínimos nullable/enmascarados; regla exacta en spec/design. |
| Export PDF/CSV diverge del listado | Medium | Misma query/filtros server-side para vista y export. |
| Volumen de datos para export | Low | Stream/limit razonable y formato simple (CSV/PDF). |

## Rollback Plan

Revertir endpoints/UI/migración/modelo de ingresos. `/owner/income` vuelve a placeholder; tenants/dashboard sin cambios.

## Dependencies

- Specs 005-007 aplicadas.
- Decisión export: CSV+PDF ahora (Word diferido), generado server-side con filtros aplicados.
- Sin gateway/pasarela en este slice.

## Success Criteria

- [ ] `PlatformOwner` ve `/owner/income` con resumen, filtros, tabla, paginación y charts.
- [ ] Filtros/periodo afectan resumen, tabla, charts y export por igual.
- [ ] Export CSV y PDF descarga datos reales filtrados; no-owner recibe 401/403.
- [ ] Datos provienen de persistencia real (sin mocks hardcodeados).
- [ ] Consultas SQL agregadas/paginadas (sin N+1 ni conteo en memoria).
- [ ] Tests backend/frontend cubren AuthZ, filtros, agregados y export.
