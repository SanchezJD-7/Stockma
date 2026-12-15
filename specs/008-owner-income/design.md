# Diseño: 008-owner-income

## Enfoque técnico

Ingresos real de solo lectura para `PlatformOwner`, extendiendo el patrón de 007 (controller thin -> MediatR query -> SQL reader). Sin mock data. Fuente UI: `prototype-owner.html` (`renderIncome`).

- **Backend**: nueva entidad `PlatformPayment` + migración EF; `GET /api/platform/income` (resumen + items paginados + charts) y `GET /api/platform/income/export?format=csv|pdf` (mismo filtro, dataset completo, descarga server-side, `tz` opcional para fecha local del PDF).
- **Frontend**: `OwnerIncomePage` consume un endpoint para la vista; export dispara descarga blob (envía `tz` del navegador). Ruta `/owner/income` real en `OwnerApp`; nav ya existe en `owner-routes`.
- **Sin captura/edición**: no mutaciones ni gateway. "Ingresos generados" de tenants sigue `0` (fuente queda lista para slice posterior).

## Decisiones de arquitectura

| Decisión | Elección | Motivo |
|---|---|---|
| Modelo | `PlatformPayment` (Guid Id, Guid TenantId, DateTimeOffset Date, string Concept, PlatformPaymentMethod Method, string? Brand, string? MaskedAccount, string Reference, long AmountCop, PlatformPaymentStatus Status, DateTimeOffset CreatedAt) | Mínimo persistido; COP entero (`long`) evita drift decimal |
| Enums | `PlatformPaymentStatus` (Completed,Pending,Failed,Refunded), `PlatformPaymentMethod` (Card,Transfer) | Tipado consistente con dominio; map a labels UI |
| Read model | Un endpoint `income` con `summary+items+charts+pagination` | Un request, misma base filtrada (patrón 007) |
| Agregación | SQL sobre CTE/base filtrada (`COUNT/SUM`, `GROUP BY` fecha/método/estado) | Coherencia tabla/charts/resumen; sin conteo en memoria |
| Periodo | `period=all|last_week|last_month|last_3_months|last_6_months` resuelto server-side con `TimeProvider` (UTC); `from/to` explícitos tienen precedencia | Fuente de verdad única; export/vista idénticos |
| Export | Server-side `format=csv|pdf`, mismos filtros, sin paginación UI; CSV stream text; PDF con QuestPDF (documento dedicado `PlatformIncomeReportDocument`) | AuthZ/locale consistentes; front solo descarga |
| PDF visual | Logo Stockma embebido (`Assets/Images/Stockma_logo.png`), paleta Navy/Teal, Work Sans, header compacto en páginas siguientes (`ShowOnce/SkipOnce`), `thead` repetido, footer con página X de Y | Identidad de marca sobria y paginación legible |
| Hora generación PDF | Frontend envía `tz` IANA (`Intl.DateTimeFormat().resolvedOptions().timeZone`); backend convierte UTC a tz solicitada con fallback seguro | Fecha local real del usuario (no UTC crudo) |
| Frontend estado | `draft` vs `applied` + `page` (patrón tenants); charts/render desde respuesta | Reusa patrón probado; evita divergencia |

## Flujo de datos

`OwnerIncomePage` -> `GET /api/platform/income?search&status&method&period&from&to&page&pageSize=10` -> `PlatformController` (PlatformOwner) -> MediatR `GetPlatformIncomeQuery` -> `IPlatformIncomeReader` (SQL CTE filtrada) -> DTO `{summary, items, charts, pagination}`.  
Export: botón "Exportar reporte" abre modal (filtros personalizables precargados + nombre de archivo + formato CSV/PDF) -> `GET /api/platform/income/export?...&format=&fileName=&tz=` -> blob download (`platform-service.downloadIncomeExport`).  
`from/to` ISO; UI muestra/formatea en local es-CO (patrón tenants/DatePicker). PDF muestra `Generado` en zona local del cliente.

## Cambios de archivos

| Archivo | Acción | Descripción |
|---|---|---|
| `Domain/Enums/PlatformPaymentStatus.cs`, `PlatformPaymentMethod.cs` | Crear | Enums de estado/método |
| `Domain/Entities/PlatformPayment.cs` | Crear | Entidad pago plataforma |
| `Infrastructure/Persistence/Configurations/PlatformPaymentConfiguration.cs` | Crear | tabla `platform_payments`, FK tenant, índices (date,status,method,tenant_id,reference) |
| `Infrastructure/Persistence/Migrations/*AddPlatformPayments*` | Crear | migración + snapshot |
| `Infrastructure/Persistence/StockmaDbContext.cs` | Modificar | `DbSet<PlatformPayment>` |
| `Application/Platform/Income/*` | Crear | `GetPlatformIncomeQuery/Handler`, `ExportPlatformIncomeQuery/Handler`, DTOs, `IPlatformIncomeReader`/`IPlatformIncomeExporter` |
| `Infrastructure/Platform/PlatformIncomeReader.cs` (+ exporter/doc) | Crear | SQL filtrado/paginado/agregados; export full-set; `PlatformIncomeReportDocument` (QuestPDF) |
| `Infrastructure/Assets/Images/Stockma_logo.png` + `.csproj` | Crear/Modificar | Logo embebido para PDF |
| `Api/Controllers/PlatformController.cs` | Modificar | `GET income`, `GET income/export` (`File` result, `tz`) |
| `Infrastructure/DependencyInjection/InfrastructureServiceCollectionExtensions.cs` | Modificar | registrar reader/exporter |
| `frontend/web/src/features/platform-owner/api/platform-service.ts` | Modificar | tipos/`getIncome`/`downloadIncomeExport` (envía `tz`) |
| `frontend/web/src/features/platform-owner/income/OwnerIncomePage/*` | Crear | `OwnerIncomePage.tsx` + `.css` (summary cards, toolbar filtros, chips, DataTable, charts, modal export con filtros personalizables) |
| `frontend/web/src/shared/components/Modal/Modal.css` | Modificar | ajuste de layout/centrado de modal compartida (body sin stretch, márgenes proporcionales) |
| `frontend/web/src/features/platform-owner/OwnerApp.tsx` | Modificar | ruta real `OwnerIncomePage` |
| tests backend/frontend | Crear | ver estrategia |

## Contrato / interfaces

`GET /api/platform/income?search=&status=&method=&period=&from=&to=&page=1&pageSize=10`
```json
{ "summary": { "totalReceivedCop":0, "completedCount":0, "pendingAmountCop":0, "pendingCount":0, "movementCount":0 },
  "items": [{ "id":"guid","tenantId":"guid","tenantName":"","date":"", "concept":"", "method":"Card|Transfer", "brand":"Visa", "maskedAccount":"•••• 4242", "reference":"", "amountCop":0, "status":"Completed|Pending|Failed|Refunded" }],
  "charts": { "evolution":[{"date":"2026-12-01","amountCop":0}], "byMethod":[{"label":"Card","amountCop":0}], "byStatus":[{"label":"Completed","count":0}] },
  "pagination": { "page":1,"pageSize":10,"totalItems":0,"totalPages":0 } }
```
`GET /api/platform/income/export?format=csv|pdf&...mismos filtros...&fileName=&tz=` -> `Content-Disposition: attachment` (`income-YYYYMMDD.csv|pdf` por defecto; si se envía `fileName`, backend lo sanitiza y usa).

Reglas: `search` aplica con `>=3` chars a tenant name o reference. Filtros multi (`status`,`method`) repeated query params. Resumen/charts sobre mismo set filtrado completo; items paginados. Export usa mismo set filtrado completo (sin page). Nunca exponer cuenta completa (solo `maskedAccount`). PDF: `Generado` en zona local del cliente (`tz` IANA) con formato español 12h; KPIs centrados; moneda `$2.240.000 COP`; encabezado compacto en páginas siguientes + `thead` repetido + `Página X de Y`.

## Pruebas (TDD Red->Green->Refactor)

| Capa | Qué probar |
|---|---|
| Dominio | invariantes `PlatformPayment` (ids, amount>=0, normalización ref/masked) |
| App/API | AuthZ 401/403; filtros/search>=3; periodo/fechas; resumen/charts coherentes; paginación; export csv/pdf mismo filtro y content-type/disposition |
| Infra SQL (integración) | agregados SUM/COUNT por estado/método/fecha, paginación, filtro por tenant/reference, sin N+1 |
| Frontend | render resumen/tabla/charts; filtros draft/applied+chips+limpiar; estado vacío; modal export dispara descarga; masked account visible |

## Migración / rollout

Migración agrega `platform_payments` (sin tocar tenants). Seed/datos reales fuera de UI (script/operación); runtime no mockea. Rollback = revert PR + drop tabla migración.

## Decisiones cerradas

- **Periodo:** claves estables `all|last_week|last_month|last_3_months|last_6_months` (query string enum); UI mapea a labels del prototipo.
- **PDF:** QuestPDF en backend (008 incluye CSV + PDF). Nota: verificar elegibilidad de licencia Community de QuestPDF al agregar la dependencia; si no aplica, elegir alternativa compatible antes de implementar.
