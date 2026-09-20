# SDD-01: Dominio, entidades y versionado

- **Estado:** propuesto
- **Objetivo:** fijar el modelo conceptual y las invariantes que no debe romper ninguna implementación.

## Identidad y localización

Cada entidad de gameplay tiene un ID estable interno y nombres localizados separados. Cambiar una traducción no crea un objeto nuevo. Si una fuente usa otro ID, el adaptador mantiene un mapa de correspondencia versionado.

## Entidades

### Patch

Representa un estado de reglas del juego. Tiene ID, nombre visible, fechas, estado y notas. Dos snapshots de parches distintos no son intercambiables.

### Champion

Representa un campeón en un parche. Sus etiquetas de rol, daño y utilidad son datos versionados, no atributos universales.

### Item

Representa un objeto comprable o componente. Incluye coste, estadísticas explícitas, pasivas, activas, tags, componentes y objetos resultantes.

### Build

Es una secuencia de objetos asociada a campeón, rol, parche y fuente. El orden es semántico: primer, segundo y posteriores objetos pueden tener estadísticas distintas.

### StatisticSnapshot

Es una medición capturada en un momento y contexto concretos. Incluye partidas, victorias, pick rate cuando exista, win rate derivado, muestra, región, rango, rol, fecha y fuente.

### Source

Describe de dónde procede un dato, cómo se obtuvo, qué cobertura tiene y cuándo se revisaron sus condiciones de uso.

### GoldValueTable

Mapea una estadística explícita a un valor base de oro en un parche. La tabla también documenta si el valor es directo, derivado o provisional.

### DerivedMetric

Resultado calculado desde entidades versionadas. Nunca se edita manualmente; se recalcula cuando cambian los inputs.

## Invariantes

- No puede existir `wins > games`.
- Un win rate publicado requiere `games > 0`.
- `winRate = wins / games * 100` y se redondea solo al presentar.
- Build, campeón, objetos y snapshot deben ser compatibles con el mismo parche.
- Un objeto repetido debe rechazarse si las reglas del juego no lo permiten.
- Un cálculo completo debe tener valor para cada estadística explícita incluida.
- Las pasivas no cuantificadas no entran silenciosamente en la eficiencia.
- Los snapshots publicados son inmutables.
- Reimportar el mismo dataset debe ser idempotente.

## Estados de publicación

```text
draft → validated → approved → published
   ↘ invalid        ↘ rejected
published → stale
```

`stale` significa que el dato no debe ser el predeterminado para nuevas consultas, pero conserva valor histórico.

## Versionado

- Los datos estáticos se versionan por parche.
- Los datasets de estadísticas se identifican por hash de contenido y metadata de captura.
- Las reglas del recomendador tienen una versión independiente.
- Una corrección de datos crea un nuevo snapshot con motivo y autor; no modifica silenciosamente el anterior.

## Criterios de salida

- El modelo no necesita nombres de proveedor en el dominio principal.
- Se pueden representar datos incompletos sin usar valores inventados.
- La compatibilidad de parche se valida antes de calcular o publicar.
- Un registro histórico puede reproducirse con sus inputs y versión de reglas.
