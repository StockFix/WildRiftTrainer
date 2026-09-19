# ADR 0001: MVP determinista y datos con procedencia

- **Estado:** aceptada
- **Fecha:** 2026-09-19

## Contexto

Wild Rift no ofrece, según la información disponible para este proyecto, una API pública global que garantice historiales y estadísticas de partidas para todos los mercados. Las fuentes alternativas pueden variar en cobertura, licencia, frecuencia de actualización y precisión. Al mismo tiempo, el producto necesita ser útil antes de resolver una ingesta completamente automatizada.

## Decisión

El primer producto será un MVP determinista basado en datasets versionados, fixtures y snapshots con procedencia explícita. La eficiencia de oro y los rankings se calcularán con lógica propia y reproducible. La aplicación mostrará parche, fecha, fuente, cobertura y tamaño de muestra junto a cada resultado.

Las fuentes externas se integrarán mediante adaptadores aislados. Ninguna fuente se tratará como oficial sin evidencia verificable. Los datos históricos se conservarán como snapshots y no se sobrescribirán silenciosamente.

El MVP no incluirá chat, overlay, lectura continua de pantalla ni automatización dentro de Wild Rift.

## Alternativas consideradas

### Esperar a una API oficial global

No permite entregar el producto ahora y no ofrece una fecha fiable de disponibilidad.

### Depender desde el inicio de scraping de terceros

Acelera la apariencia de datos, pero introduce riesgos de condiciones de uso, roturas frecuentes, cobertura desconocida y dificultad para reproducir históricos.

### Usar un LLM para calcular rankings

No es adecuado para cálculos deterministas y dificulta explicar o reproducir el resultado.

### Crear un overlay en tiempo real desde el inicio

Tiene mayor riesgo técnico, operativo y de cumplimiento, además de requerir una fuente fiable de estado en vivo.

## Consecuencias

### Positivas

- El núcleo puede probarse sin red.
- Los resultados son auditables.
- Se puede cambiar la fuente sin reescribir el dominio.
- El MVP puede empezar con una cobertura pequeña y explícita.

### Negativas

- La cobertura inicial será limitada.
- Habrá trabajo periódico de actualización.
- Las métricas no serán equivalentes a datos oficiales si la fuente no lo es.
- Algunas recomendaciones deberán mostrar incertidumbre.

## Revisión

Revisar esta decisión si aparece una fuente oficial o licenciada con cobertura suficiente, estabilidad y condiciones de redistribución compatibles con el producto.
