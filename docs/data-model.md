# Modelo de datos inicial

## Patch

Representa una versión del juego.

- `id`: identificador canónico, por ejemplo `7.1`.
- `displayName`: nombre visible.
- `releasedAt`: fecha de lanzamiento si se conoce.
- `status`: `draft`, `active` o `archived`.

## Champion

- `id`: identificador estable interno.
- `name`: nombre visible.
- `roles`: roles admitidos.
- `tags`: etiquetas de daño, utilidad y condición.
- `patchId`: parche de los datos estáticos.

## Item

- `id`: identificador estable interno.
- `name`: nombre visible.
- `cost`: coste total.
- `stats`: estadísticas explícitas.
- `passives`: pasivas declaradas.
- `actives`: activas declaradas.
- `buildsFrom`: componentes.
- `buildsInto`: objetos finales.
- `tags`: penetración, curación, resistencia, crítico, etc.
- `patchId`: parche de los datos estáticos.

## GoldValueTable

- `id`: identificador de la tabla.
- `patchId`: parche.
- `stat`: estadística valorada.
- `goldPerPoint`: valor base.
- `source`: origen o justificación.
- `complete`: indica si todas las estadísticas relevantes tienen valor.

## Build

- `id`: identificador de la build.
- `championId`: campeón.
- `role`: rol.
- `items`: lista ordenada de objetos.
- `patchId`: parche.
- `sourceId`: fuente de la observación.

## StatisticSnapshot

- `id`: identificador de la captura.
- `buildId`: build observada.
- `patchId`: parche.
- `region`: región.
- `rank`: rango o agrupación.
- `role`: rol.
- `games`: partidas.
- `wins`: victorias.
- `winRate`: valor derivado, no entrada manual independiente.
- `capturedAt`: fecha de captura.
- `sourceId`: fuente.
- `validationStatus`: `pending`, `valid`, `rejected` o `stale`.

## Source

- `id`: identificador.
- `name`: nombre de la fuente.
- `url`: referencia pública cuando exista.
- `method`: manual, dataset, API, scraping u OCR.
- `termsReviewedAt`: fecha de revisión de condiciones de uso.
- `notes`: limitaciones y cobertura.

## Invariantes

- `wins` no puede ser mayor que `games`.
- `games` debe ser mayor que cero para publicar un win rate.
- `winRate` se calcula como `wins / games * 100`.
- Un snapshot debe referir a un parche y una fuente.
- Una build publicada no puede contener un objeto que no exista en el mismo parche.
- La eficiencia no se publica como completa si falta el valor de alguna estadística explícita incluida.
- Las fuentes y snapshots históricos no se eliminan cuando se importa un parche nuevo.
