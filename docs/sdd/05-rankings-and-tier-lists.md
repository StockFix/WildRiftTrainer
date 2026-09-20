# SDD-05: Estadísticas, rankings y tier lists

- **Estado:** propuesto
- **Objetivo:** evitar rankings engañosos y hacer visibles sus criterios.

## Métricas

- `games`: partidas observadas.
- `wins`: victorias observadas.
- `winRate`: `wins / games`.
- `pickRate`: picks de la build dividido por partidas del contexto si existe el denominador.
- `banRate`: solo si la fuente lo proporciona con definición compatible.
- `goldEfficiency`: métrica derivada independiente.
- `recency`: antigüedad desde la captura, nunca mezclada silenciosamente con win rate.

## Contexto obligatorio

Un resultado estadístico debe declarar campeón, build, parche, rol, región, rango, modo si aplica, fuente, fecha y muestra disponible. Si algún campo no existe, se marca como desconocido.

## Muestras y confianza

La UI debe diferenciar:

- muestra pequeña: visible con advertencia y excluida del ranking predeterminado;
- muestra suficiente: elegible según política configurable;
- muestra grande: mayor estabilidad relativa, sin llamarla verdad absoluta.

Cuando sea viable, calcular intervalo de confianza binomial o un estimador suavizado, pero conservar wins y games para auditoría. El suavizado nunca sustituye la métrica cruda.

## Ordenación

### Popularidad

Orden descendente por partidas, con fecha y cobertura como desempates.

### Win rate observado

Orden descendente por win rate entre filas elegibles. Desempatar por partidas y fecha.

### Eficiencia

Orden descendente por eficiencia completa del mismo parche y tabla base.

### Puntuación compuesta

No será la vista predeterminada. Si se incorpora, debe declarar pesos, normalización, mínimo de muestra, tratamiento de ausencia y fórmula versionada. La UI debe permitir inspeccionar la contribución de cada término.

## Tier lists

Una tier list no es un único ranking universal. Se generará por:

- parche;
- campeón o categoría;
- rol;
- contexto estadístico;
- métrica;
- política de umbrales;
- versión de algoritmo.

Cada tier debe incluir definición, fecha, fuente y límite de confianza. Las etiquetas S/A/B/C son presentación, no una propiedad natural del objeto.

## Anomalías

Marcar para revisión:

- win rate extremo con muestra pequeña;
- variación abrupta respecto al snapshot anterior;
- build con pick rate alto y datos incompletos;
- duplicados semánticos;
- fuente que cambia definición sin versionar.

## Criterios de aceptación

- No se puede ver un win rate sin games.
- Cambiar de parche recalcula el conjunto completo.
- El usuario puede distinguir popularidad de rendimiento.
- Cada tier list se puede reproducir con filtros y versión de algoritmo.
- La interfaz explica por qué una fila no entra en el ranking recomendado.
