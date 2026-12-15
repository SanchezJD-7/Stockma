# Tasks: 008-owner-income

## Review Workload Forecast

| Campo | Valor |
|---|---|
| Líneas cambiadas estimadas | ~900-1300 |
| Riesgo presupuesto 400 líneas | Alto |
| PRs encadenados recomendados | Sí |
| Split sugerido | PR1 backend (dominio + lectura/agregados + export CSV/PDF) â†’ PR2 frontend (página ingresos + modal export + wiring) |
| Estrategia de entrega | ask-on-risk |
| Estrategia de cadena | pending (recomendada: stacked-to-main) |

Decision needed before apply: No
Chained PRs recommended: Yes
Chain strategy: stacked-to-main
400-line budget risk: High

### Suggested Work Units

| Unidad | Objetivo | PR probable | Notas |
|---|---|---|---|
| 1 | Dominio `PlatformPayment` + migración/persistencia + tests de invariantes | PR 1 | Base `main`; sin mock data; COP entero (`long`) |
| 2 | Read model income (summary/items/charts/pagination) + filtros/periodo + endpoint protegido + tests | PR 1 | SQL/CTE agregada; misma base filtrada para summary/items/charts |
| 3 | Export backend CSV + PDF (QuestPDF end-to-end) con mismos filtros y AuthZ + tests | PR 1 | Incluye fase dedicada QuestPDF educativa/técnica |
| 4 | Frontend `OwnerIncomePage` (resumen/filtros/tabla/charts) + service + ruta real + tests | PR 2 | Depende del contrato API de PR 1 |
| 5 | Modal export + descarga blob CSV/PDF + estados UI + verificación final | PR 2 | Reusa endpoint export; sin lógica de filtros duplicada |

## Fase 1: Dominio y persistencia (TDD)

- [x] 1.1 (Red) Agregar tests de dominio para `PlatformPayment`: ids requeridos, `AmountCop >= 0`, normalización/validación de referencia y cuenta enmascarada, `CreatedAt`/`Date` válidos; cubrir enums `PlatformPaymentStatus`/`PlatformPaymentMethod`.
- [x] 1.2 (Green) Crear `Domain/Enums/PlatformPaymentStatus.cs` (`Completed, Pending, Failed, Refunded`) y `Domain/Enums/PlatformPaymentMethod.cs` (`Card, Transfer`).
- [x] 1.3 (Green) Crear `Domain/Entities/PlatformPayment.cs` con propiedades mínimas del design (Id, TenantId, Date, Concept, Method, Brand?, MaskedAccount?, Reference, AmountCop long, Status, CreatedAt) e invariantes del 1.1.
- [x] 1.4 (Green) Crear `Infrastructure/Persistence/Configurations/PlatformPaymentConfiguration.cs` para tabla `platform_payments` (FK tenant, tipos/longitudes, required/nullables) e índices `(date, status, method, tenant_id, reference)`.
- [x] 1.5 (Green) Modificar `Infrastructure/Persistence/StockmaDbContext.cs` para exponer `DbSet<PlatformPayment>`.
- [x] 1.6 (Green) Crear migración EF `AddPlatformPayments` + actualizar snapshot; confirmar backfill no requerido (tabla nueva) y que no toca tenants.
- [x] 1.7 (Refactor) Ajustar nombres/mapeos para consistencia con convenciones existentes de persistencia/dominio; mantener tests verdes.

## Fase 2: Backend read model `/api/platform/income` (TDD)

- [x] 2.1 (Red) Agregar tests de aplicación/API para `GET /api/platform/income`: 401/403 no-owner, 200 contrato (summary/items/charts/pagination), paginación, filtros (`search`, `status`, `method`, `period`, `from/to`), regla `search>=3` (tenant/reference), y coherencia summary/charts/items sobre mismo filtro.
- [x] 2.2 (Red) Agregar test de caso sin resultados: 200 con lista vacía y summary/charts/pagination coherentes en cero/vacío.
- [x] 2.3 (Green) Crear DTOs/contrato en `Application/Platform/Income/*` (`GetPlatformIncomeQuery/Result`, summary, item, charts, pagination). Item debe exponer solo `maskedAccount` + `brand`/método (nunca cuenta completa).
- [x] 2.4 (Green) Implementar `GetPlatformIncomeQuery` + handler MediatR; validar/normalizar filtros. Period keys soportadas: `all|last_week|last_month|last_3_months|last_6_months` (default `all` o equivalente definido por design); resolver periodo server-side con `TimeProvider` (UTC) y dar precedencia a `from/to` explícitos.
- [x] 2.5 (Green) Definir `IPlatformIncomeReader` (Application) e implementar `PlatformIncomeReader` (Infrastructure) con SQL/CTE base filtrada: `COUNT(*) OVER()`, paginación `pageSize` (default 10), agregados `SUM/COUNT` para summary/charts (`evolution` por fecha de completados, `byMethod`, `byStatus`) sin N+1 ni conteo en memoria.
- [x] 2.6 (Green) Exponer `GET /api/platform/income` en `Api/Controllers/PlatformController.cs` con `[Authorize(Policy=PlatformOwner)]`; mapear query params (`status`/`method` repeated) y devolver DTO.
- [x] 2.7 (Green) Registrar reader en `Infrastructure/DependencyInjection/InfrastructureServiceCollectionExtensions.cs`.
- [x] 2.8 (Refactor) Consolidar mapeo de filtros/periodo para reutilizarlo en export (misma fuente de verdad) sin cambiar comportamiento; mantener tests verdes.

## Fase 3: Export CSV (TDD, mismo filtro)

- [x] 3.1 (Red) Agregar tests para `GET /api/platform/income/export?format=csv`: 401/403 no-owner, `Content-Type` CSV, `Content-Disposition` attachment (`income-YYYYMMDD.csv`), respeta filtros/periodo y exporta conjunto filtrado completo (sin paginación UI).
- [x] 3.2 (Green) Crear contrato/query de export en `Application/Platform/Income/*` (`ExportPlatformIncomeQuery` + resultado stream/bytes/content metadata) reutilizando filtros/periodo del read model.
- [x] 3.3 (Green) Implementar export CSV server-side (stream/text) con columnas alineadas al listado (Fecha, Tenant, Concepto, Método/Cuenta, Referencia, Monto COP, Estado) y formato local/consistente definido por design.
- [x] 3.4 (Green) Exponer `GET /api/platform/income/export` en `PlatformController` para `format=csv` devolviendo `File(...)` con descarga.
- [x] 3.5 (Refactor) Extraer composición común de filtros/parámetros de consulta para que vista y export no diverjan.

## Fase 4: QuestPDF end-to-end dedicado (TDD + aprendizaje técnico)

> Objetivo de la fase: implementar PDF real de punta a punta para que el equipo entienda el flujo completo (no solo "llamar una lib"). Sin mock data.

- [x] 4.1 (Red) Agregar tests de export PDF: 401/403 no-owner, `format=pdf` devuelve `application/pdf`, `Content-Disposition` attachment (`income-YYYYMMDD.pdf`), bytes/stream no vacío, respeta mismos filtros/periodo y set completo.
- [x] 4.2 (Green - setup paquete/config) Agregar dependencia QuestPDF al proyecto backend apropiado (Infrastructure o capa de export elegida) y registrar configuración de licencia en arranque/composición (`QuestPDF.Settings.License = LicenseType.Community`) **solo si la elegibilidad Community aplica**; si no aplica, detener e implementar alternativa compatible antes de seguir (documentar decisión en PR/nota).
- [x] 4.3 (Green - modelo de documento) Crear un documento QuestPDF explícito (ej. `PlatformIncomeReportDocument`) que reciba datos ya filtrados + metadatos (fecha generación, periodo/filtros aplicados, summary) y defina estructura: encabezado, resumen, tabla de movimientos y pie/paginación.
- [x] 4.4 (Green - render a bytes/stream) Implementar renderizado server-side a `byte[]` o stream usando la API de QuestPDF (`GeneratePdf`/equivalente), sin guardar archivos temporales; asegurar que la generación usa el set filtrado completo.
- [x] 4.5 (Green - endpoint descarga) Conectar `format=pdf` en `GET /api/platform/income/export` para retornar `File(content, "application/pdf", fileName)` con `Content-Disposition: attachment`; validar que frontend solo consumirá blob.
- [x] 4.6 (Refactor/educativo en código) Dejar el flujo legible y trazable: (1) validar formato/filtros, (2) cargar datos filtrados, (3) mapear a modelo de documento, (4) renderizar PDF, (5) devolver `File` response. Nombres/comentarios mínimos solo donde aclaren el pipeline.
- [x] 4.7 (Green) Agregar test/ajuste de selección de formato inválido (`400` o contrato definido) y cobertura de `format=csv|pdf` como únicos formatos soportados en 008.

## Fase 5: Frontend Owner Income (TDD)

- [x] 5.1 (Red) Agregar tests frontend de service/contrato (`platform-service`): `getIncome` arma query params (incluye period keys `all|last_week|last_month|last_3_months|last_6_months`, filtros y paginación) y `downloadIncomeExport` pide blob con formato + mismos filtros.
- [x] 5.2 (Red) Agregar tests de `OwnerIncomePage`: render summary/tabla/charts, masked account (nunca completa), filtros draft vs applied, chips visibles, aplicar/limpiar, paginación, loading/error/vacío.
- [x] 5.3 (Green) Extender `frontend/web/src/features/platform-owner/api/platform-service.ts` con tipos y funciones `getIncome(...)` + `downloadIncomeExport(...)`.
- [x] 5.4 (Green) Crear `frontend/web/src/features/platform-owner/income/OwnerIncomePage/OwnerIncomePage.tsx` + `.css`: cards resumen, toolbar filtros (búsqueda, estado, método, periodo, desde/hasta), chips removibles, aplicar/limpiar, tabla paginada (10), charts (línea evolución + donas método/estado).
- [x] 5.5 (Green) Implementar estado `draft` vs `applied` + `page` (patrón tenants): aplicar recalcula y resetea página cuando corresponde; limpiar restaura estado base y recarga; filtros/periodo afectan summary/tabla/charts.
- [x] 5.6 (Green) Implementar modal de exportación (formato CSV/PDF, filtros personalizables precargados, nombre de archivo, Descargar/Cancelar) que dispara descarga blob usando filtros seleccionados en la modal; UI no filtra ni pagina localmente para export.
- [x] 5.7 (Green) Rutear vista real en `frontend/web/src/features/platform-owner/OwnerApp.tsx` para `/owner/income`; mantener rutas owner no implementadas como placeholder protegido y no-owner con flujo existente.
- [x] 5.8 (Refactor) Extraer helpers pequeños de presentación (labels de estado/método/periodo, formato COP/fechas locale es-CO) sin duplicar lógica de fetch/filtros.

## Fase 6: Verificación y evidencia

- [x] 6.1 Correr tests backend relevantes (Domain/Application/Api/Infrastructure integration) y dejar evidencia de filtros, AuthZ, agregados SQL y export CSV/PDF.
- [x] 6.2 Correr `tsc` + vitest frontend relevantes (owner income/service/guard/routing).
- [x] 6.3 Validación manual visual contra `prototype-owner.html` (desktop/mobile): resumen, filtros/chips, tabla, charts, modal export, estados vacío/error/loading.
- [x] 6.4 Verificar manualmente descarga real CSV y PDF con filtros/periodo aplicados (nombre archivo, contenido filtrado, no truncado por paginación).

## Notas

- TDD obligatorio por regla del proyecto: cada fase avanza en ciclo **Red -> Green -> Refactor** (tests primero, mínimo código para pasar, luego limpieza sin cambiar comportamiento).
- Sin mock data en runtime: datos desde persistencia real (`platform_payments`).
- Contrato de filtros compartido entre vista y export: `search` efectivo con `>=3` chars (tenant o reference), `status`/`method` repetibles, `period=all|last_week|last_month|last_3_months|last_6_months`, `from/to` explícitos con precedencia.
- Resumen/charts/export usan el mismo conjunto filtrado completo; tabla pagina (UI) pero export no se trunca por página.
- Nunca exponer cuenta completa: solo marca + `maskedAccount`.
- "Ingresos generados" del módulo Tenants permanece en `0` (fuera de scope).
- QuestPDF: confirmar elegibilidad de licencia Community antes de implementar; si no aplica, elegir alternativa compatible (impacta fase 4).
- Respeta convención `specs/<change>/`; no abrir `openspec/`.

## Ajustes post-implementación (registrados)

- [x] PDF rediseñado a identidad Stockma (logo embebido, paleta Navy/Teal, Work Sans), KPIs sobrios centrados, tabla con `th` izquierda / `td` derecha, badges tipo pill, footer `Stockma · Ingresos  generados | N movimientos`.
- [x] PDF: encabezado completo solo en primera página; páginas siguientes con encabezado compacto + `thead` repetido + `Página X de Y`.
- [x] PDF: `Generado` en zona horaria local del cliente (`tz` IANA enviado por frontend, fallback seguro en backend), formato español 12h AM/PM.
- [x] Export: nombre por defecto UI `Report_...` (backend sanitiza; fallback `income-YYYYMMDD`).
- [x] Modal export: corrección de layout (sin hueco/scroll fantasma) y centrado/márgenes alineados al patrón de modal de tenants.

## Cierre de alcance

- [ ] **Seed/ingesta real de pagos**: fuera de UI/este slice. La vista/export no deben mockear; si no hay datos, mostrar estado vacío real.
- [ ] **Word export**: diferido (008 solo CSV/PDF).
- [ ] **Wiring "Ingresos generados" en Tenants**: diferido a spec posterior; 008 deja fuente de datos disponible.
- [ ] **Pasarela/captura/reembolsos/conciliación**: fuera de scope.
