# SDD-09: Testing, seguridad, observabilidad y operación

- **Estado:** propuesto
- **Objetivo:** establecer las barreras necesarias para publicar una aplicación de datos confiable.

## Pirámide de pruebas

### Dominio

Pruebas puras para fórmulas, invariantes, compatibilidad de parches, ranking, muestras y reglas.

### Contratos

Pruebas de serialización de API, errores, paginación, metadata y compatibilidad de versiones.

### Integración

Pruebas de importación con fixtures, persistencia, transacciones, idempotencia y publicación.

### UI

Pruebas de flujos críticos: filtrar, calcular, comparar, ver procedencia, estados vacíos y accesibilidad.

### Aceptación

Escenarios completos con datos sintéticos: seleccionar parche, buscar campeón, comparar builds y explicar una métrica.

No depender de scraping o APIs externas en la suite principal.

## Seguridad

- Separar cliente público, API de consulta y operaciones administrativas.
- Autenticar y autorizar importaciones y aprobaciones.
- Validar tamaño y tipo de archivos de imagen.
- Eliminar EXIF y aplicar límites de procesamiento OCR.
- Escapar nombres y texto externo para evitar XSS.
- Rate limit para búsqueda, cálculo y subida de imágenes.
- No registrar tokens, imágenes, cookies ni payloads sensibles.
- Usar secretos solo en el gestor de secretos del entorno.
- Revisar dependencias y fijar versiones reproducibles.
- Mantener CORS mínimo y CSP explícita.

## Privacidad

El MVP anónimo no requiere cuentas. Si se almacenan análisis, debe existir consentimiento, retención configurable, eliminación y exportación del contenido del usuario.

## Observabilidad

Métricas mínimas:

- latencia y errores por ruta;
- consultas por parche;
- porcentaje de resultados sin datos;
- importaciones aceptadas y rechazadas;
- errores de mapping;
- tiempo de cálculo;
- tamaño y estado de cola OCR;
- tasa de campos OCR confirmados o corregidos.

Logs estructurados deben incluir correlación, operación, versión y resultado, sin contenido sensible.

## Backups y recuperación

- Backups cifrados de datos publicados y configuración.
- Restaurar periódicamente en un entorno aislado.
- Documentar RPO y RTO antes de producción.
- Conservar al menos una copia fuera del servidor principal.
- No depender de reconstruir históricos desde una fuente externa que puede desaparecer.

## Despliegue

- Separar entornos local, staging y producción.
- Validar fixtures y migraciones antes de desplegar.
- Publicar de forma atómica.
- Tener rollback de aplicación y datos.
- Ejecutar health checks de API, persistencia y fuente de datos.
- No permitir que una importación rompa la consulta del último snapshot válido.

## Calidad de datos

Panel de control con:

- última importación por fuente;
- cobertura por parche y región;
- filas con warnings;
- snapshots próximos a obsolescencia;
- cambios de definición detectados;
- métricas sin valor base.

## Criterios de salida

- Hay pruebas automáticas para cada cálculo central.
- Un fallo de fuente externa no tumba la aplicación pública.
- Se puede identificar y revertir una publicación.
- No aparecen secretos en logs o respuestas.
- Existe un procedimiento probado de backup y recuperación.
