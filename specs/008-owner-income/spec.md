# Spec 008 - Owner Income

## Objetivo

Entregar `/owner/income` para `PlatformOwner`: resumen, historial filtrado/paginado, charts y exportación CSV/PDF desde datos reales persistidos.

## ADDED Requirements

### Requirement: Ledger de ingresos protegido y real

El sistema MUST exponer lectura de ingresos solo a identidad autenticada con rol `PlatformOwner` (derivada del token). `GET /api/platform/income` MUST devolver resumen, items paginados y agregados de charts calculados con los mismos filtros. La fuente MUST ser persistencia real; el runtime MUST NOT usar mocks hardcodeados. Montos MUST ser COP entero consistente.

#### Scenario: Owner consulta ingresos
- GIVEN un `PlatformOwner` autenticado con pagos persistidos
- WHEN solicita `GET /api/platform/income`
- THEN recibe 200 con resumen, items, agregados de charts y metadatos de paginación
- AND los datos provienen de registros persistidos

#### Scenario: No owner bloqueado
- GIVEN un usuario sin rol `PlatformOwner` (o no autenticado)
- WHEN solicita `GET /api/platform/income` o exportación
- THEN el backend responde 401/403 según autenticación

### Requirement: Filtros y periodo coherentes

El endpoint MUST aceptar: búsqueda por tenant o referencia, estado (Completado/Pendiente/Fallido/Reembolsado), método (Tarjeta/Transferencia), periodo rápido (semana/mes/3 meses/semestre) y rango fecha desde/hasta. Los filtros MUST aplicarse por igual a resumen, tabla, charts y exportación. La paginación MUST recalcularse sobre el resultado filtrado. La UI MUST ofrecer aplicar/limpiar y mostrar estado visible de filtros.

#### Scenario: Filtros aplicados
- GIVEN filtros de estado, método, periodo y búsqueda
- WHEN el owner aplica filtros
- THEN resumen, tabla, charts y paginación reflejan solo pagos que cumplen todos los filtros

#### Scenario: Limpiar filtros
- GIVEN filtros activos
- WHEN ejecuta limpiar
- THEN la vista vuelve al estado base y recarga datos coherentes

#### Scenario: Sin resultados
- GIVEN filtros sin coincidencia
- WHEN consulta ingresos
- THEN recibe 200 con lista vacía y resumen/charts/paginación coherentes en cero/vacío

### Requirement: Resumen, tabla y charts

La vista MUST mostrar resumen: total recibido (solo Completado), pagos completados, pendientes (monto y conteo) y movimientos del filtro actual. La tabla paginada MUST mostrar: Fecha, Tenant, Concepto, Método/Cuenta (marca + cuenta enmascarada), Referencia, Monto COP, Estado. Charts MUST incluir: evolución de ingresos (línea, completados por fecha), ingresos por método (dona) y estado de pagos (dona). La UI MUST NOT mostrar cuenta completa.

#### Scenario: Resumen y charts coherentes
- GIVEN pagos completados y pendientes en el filtro
- WHEN se renderiza la vista
- THEN total recibido suma solo completados
- AND pendientes muestra monto y conteo
- AND charts agregan el mismo conjunto filtrado

#### Scenario: Fila de pago enmascarada
- GIVEN un pago con método tarjeta y cuenta enmascarada
- WHEN aparece en la tabla
- THEN muestra marca/método y valor enmascarado (nunca cuenta completa) con monto COP formateado

### Requirement: Exportación CSV y PDF

El sistema MUST exportar `CSV` y `PDF` por endpoint protegido (`GET /api/platform/income/export` o equivalente) con `format=csv|pdf` y filtros/periodo. La exportación MUST generarse server-side sobre el conjunto filtrado completo (sin truncar por paginación de UI) y MUST respetar autorización `PlatformOwner`. El frontend MUST solo disparar descarga.

La modal de exportación MUST mostrar los filtros del reporte y permitir personalizarlos antes de descargar (por defecto precargados desde los filtros aplicados en la vista). La descarga MUST usar los filtros seleccionados en la modal. El nombre por defecto sugerido por la UI MUST ser legible (prefijo `Report_...`) y el backend MUST sanitizar el nombre recibido (fallback `income-YYYYMMDD`).

El PDF MUST mantener identidad visual sobria alineada a Stockma (logo, paleta Navy/Teal, tipografía Work Sans). MUST incluir: encabezado de marca (logo + `Stockma` + `Reporte de ingresos`) con metadatos (Generado/Periodo/Filtros), tarjetas KPI (Total recibido, Pagos completados, Pendiente, Movimientos), tabla de movimientos y pie de página. En páginas siguientes MUST usar encabezado compacto de continuación (sin repetir el bloque grande de KPIs/título principal) y MUST repetir el encabezado de tabla. El pie de página MUST mostrar `Stockma · Ingresos  generados`, conteo dinámico de movimientos y `Página X de Y`.

La fecha/hora de generación del PDF MUST representarse en zona horaria local del usuario/cliente (el frontend envía `tz` IANA; backend convierte desde UTC con fallback local seguro). El formato MUST ser en español, ej.: `14 de Diciembre 2026 / 10:37 PM`.

#### Scenario: Export CSV respeta filtros
- GIVEN filtros seleccionados en la modal
- WHEN owner exporta `format=csv`
- THEN descarga CSV del mismo conjunto filtrado completo
- AND no limita a la página actual

#### Scenario: Export PDF respeta filtros
- GIVEN filtros seleccionados en la modal
- WHEN owner exporta `format=pdf`
- THEN descarga PDF legible del mismo conjunto filtrado y periodo
- AND incluye encabezado de marca, KPIs, tabla de movimientos y pie con paginación

#### Scenario: PDF con paginación y continuidad
- GIVEN un conjunto filtrado que ocupa más de una página
- WHEN owner exporta `format=pdf`
- THEN la primera página muestra KPIs y encabezado completo
- AND las páginas siguientes usan encabezado compacto (sin KPIs/título grande) con encabezado de tabla repetido
- AND cada página muestra `Página X de Y`

#### Scenario: Fecha de generación en zona local
- GIVEN un owner exporta PDF desde un cliente con zona horaria local
- WHEN el backend genera el PDF
- THEN la fecha `Generado` se muestra en la zona horaria local del cliente (no UTC crudo)
- AND usa formato en español con mes capitalizado y hora 12h AM/PM

#### Scenario: Filtros personalizables en modal
- GIVEN filtros aplicados en la vista
- WHEN owner abre la modal de exportación
- THEN ve los filtros precargados y puede modificarlos antes de descargar
- AND la descarga usa los filtros seleccionados en la modal

#### Scenario: Export no autorizado
- GIVEN usuario no owner
- WHEN solicita exportación
- THEN recibe 401/403 y no se genera archivo

## MODIFIED Requirements

### Requirement: Shell owner con Ingresos real

`/owner/income` MUST renderizar la vista real de ingresos (resumen, filtros, tabla paginada, charts y exportación) en vez de placeholder. La navegación del shell MUST mantener acceso a Ingresos. `/owner/tenants` MUST seguir siendo vista real (spec 007). Secciones owner aún no implementadas MUST permanecer como placeholder protegido sin datos falsos de negocio. Rutas owner inexistentes MUST mostrar estado de ruta no disponible con volver a `/owner`. (Previously: `/owner/income` era placeholder; spec 007 ya hizo real `/owner/tenants`.)

#### Scenario: Navegación a ingresos
- GIVEN un `PlatformOwner` autenticado
- WHEN navega a `/owner/income`
- THEN ve la vista real de ingresos y no un placeholder

#### Scenario: Sección no implementada
- GIVEN un `PlatformOwner` autenticado
- WHEN navega a una sección owner aún no implementada
- THEN ve placeholder protegido y no datos inventados

#### Scenario: No owner
- GIVEN usuario sin rol `PlatformOwner` (o sin auth)
- WHEN accede a `/owner/income` o `/api/platform/income*`
- THEN recibe/ve 401/403 o acceso denegado según flujo existente

## Out of Scope

- Pasarela/captura/cobro, reembolsos o conciliación automática.
- Creación/edición manual de pagos desde UI.
- Exportación Word, facturación electrónica, impuestos, cruce contable completo.
- Wiring de "Ingresos generados" del módulo Tenants.
