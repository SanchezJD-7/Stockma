# Spec 010 - Owner Activity

## Objetivo

Entregar `/owner/activity` para `PlatformOwner`: historial paginado de actividad operativa/administrativa de la plataforma, con búsqueda y filtro por rango de fechas, desde datos reales persistidos.

## ADDED Requirements

### Requirement: Historial de actividad owner-only

El sistema MUST exponer lectura de actividad de plataforma solo a identidad autenticada con rol `PlatformOwner`. `GET /api/platform/activity` MUST devolver eventos paginados ordenados por fecha de evento descendente. Cada item MUST incluir: `id`, `tenantId`, `tenantName`, `action`, `detail`, `actor`, `occurredAt` e `icon` (o código de ícono definido por contrato). El runtime MUST NOT usar mocks hardcodeados.

#### Scenario: Owner consulta actividad
- GIVEN un `PlatformOwner` autenticado y eventos registrados
- WHEN solicita `GET /api/platform/activity?page=1&pageSize=12`
- THEN recibe 200 con items ordenados por `occurredAt` desc y metadatos de paginación
- AND cada item incluye acción, tenant, detalle, responsable y fecha

#### Scenario: No owner bloqueado
- GIVEN un usuario sin rol `PlatformOwner` (o no autenticado)
- WHEN solicita `GET /api/platform/activity`
- THEN el backend responde 401/403 según autenticación

### Requirement: Búsqueda y filtro por fechas coherentes

El endpoint MUST aceptar `search`, `dateFrom` y `dateTo`. La búsqueda MUST filtrar por nombre de evento/acción o nombre de tenant (match case-insensitive). El filtro por fecha MUST aplicarse solo cuando `dateFrom` y `dateTo` están ambos presentes y válidos; si falta uno, se trata como sin rango. La paginación MUST recalcularse sobre el resultado filtrado.

#### Scenario: Búsqueda por acción o tenant
- GIVEN eventos de distintos tenants/acciones
- WHEN el owner busca con texto que coincide por acción o por nombre de tenant
- THEN la lista muestra solo eventos coincidentes
- AND la paginación refleja el total filtrado

#### Scenario: Filtro por rango de fechas
- GIVEN eventos en distintas fechas
- WHEN el owner envía `dateFrom` y `dateTo` válidos
- THEN la lista muestra solo eventos dentro del rango (inclusive)
- AND la paginación refleja el total filtrado

#### Scenario: Rango incompleto no filtra por fecha
- GIVEN `dateFrom` o `dateTo` ausente
- WHEN el owner consulta actividad
- THEN no se aplica filtro por rango de fechas

#### Scenario: Sin resultados
- GIVEN filtros/búsqueda sin coincidencias
- WHEN consulta actividad
- THEN recibe 200 con lista vacía y paginación coherente
- AND la UI muestra mensaje de no hay eventos que coincidan

### Requirement: Presentación de actividad en UI

La UI en `/owner/activity` MUST mostrar encabezado del módulo, buscador, filtros de fecha desde/hasta y listado paginado de eventos. Cada evento MUST mostrar acción, tenant, detalle, responsable y fecha. La UI MUST mostrar estado vacío cuando no haya eventos para mostrar.

#### Scenario: Render de evento
- GIVEN un evento retornado por el contrato
- WHEN se renderiza la vista
- THEN se ven acción, tenant, detalle, responsable y fecha

#### Scenario: Estado vacío
- GIVEN respuesta con lista vacía
- WHEN se renderiza la vista
- THEN se muestra mensaje de vacío (sin error técnico)

### Requirement: Datos reales y trazabilidad

Los eventos mostrados MUST provenir de datos reales persistidos por el sistema (no hardcode). Cada evento MUST tener responsable (`actor`) y fecha de ocurrencia (`occurredAt`). Cuando el evento sea generado por el sistema, `actor` MUST reflejarlo explícitamente (ej. “Sistema”). La definición del catálogo de eventos fuente (qué acciones generan registro) MUST quedar explícita en el diseño/implementación del módulo.

#### Scenario: Evento de sistema
- GIVEN un evento generado automáticamente
- WHEN el owner lo consulta
- THEN el campo responsable indica que fue generado por el sistema

#### Scenario: Sin datos mock
- GIVEN la vista `/owner/activity` en runtime
- WHEN carga datos
- THEN la información proviene del endpoint real de actividad

### Requirement: Fechas en zona horaria local del usuario

Todas las fechas/fechas-hora mostradas MUST renderizarse en la zona horaria local del lugar/país donde se visualiza (zona horaria del navegador/usuario), no en UTC crudo ni en una zona fija del servidor.

#### Scenario: Visualización de fecha de evento
- GIVEN un evento con `occurredAt` almacenado
- WHEN el owner lo visualiza en `/owner/activity`
- THEN la fecha/hora se muestra convertida a la zona horaria local del usuario

### Requirement: Privacidad y seguridad

La respuesta MUST limitarse a datos operativos necesarios para auditoría de plataforma. MUST NOT exponer secretos, credenciales, tokens, payloads sensibles ni datos internos innecesarios. El acceso MUST respetar autenticación/autorización owner-only.

#### Scenario: Contrato sin secretos
- GIVEN una respuesta de actividad
- WHEN se inspecciona el payload
- THEN no contiene secretos ni campos sensibles innecesarios

## MODIFIED Requirements

### Requirement: Navegación owner incluye Actividad

El shell owner MUST exponer navegación a `/owner/activity` (label “Actividad”) para `PlatformOwner`, consistente con los módulos owner existentes.

#### Scenario: Navegación a actividad
- GIVEN un `PlatformOwner` en el panel
- WHEN usa la navegación owner
- THEN puede entrar a `/owner/activity`

## REMOVED Requirements

Ninguno.

## Non-Functional Requirements

- **Security:** endpoint owner-only; sin exposición de secretos.
- **Performance:** listado paginado; consultas filtradas por índice/criterio definido en diseño.
- **Consistency:** seguir patrones de `platform-owner` (tenant/users/income): query params, paginación, manejo de estados vacíos.
- **Testability:** tests de endpoint (auth, filtros, paginación, vacío) y tests frontend (render, filtros, vacío).

## Ambiguidades abiertas (resolver en design)

- Catálogo exacto de eventos fuente (qué acciones del sistema generan actividad) y si se usa tabla dedicada de actividad o vista agregada.
- Semántica de “icon”: nombre Material Icons fijo por tipo de evento o campo libre controlado por backend.
- Criterio de timezone para filtro por fecha (`occurredAt` UTC vs fecha local de negocio); la **visualización** sí es obligatoria en zona horaria local del navegador/usuario.