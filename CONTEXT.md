# Contexto de Wild Rift Trainer

Este documento define el vocabulario del producto. No contiene decisiones de implementación.

## Conceptos

- **Parche**: versión del juego a la que pertenecen los valores de campeones, objetos y estadísticas. Ningún dato de gameplay se interpreta sin un parche.
- **Campeón**: personaje jugable al que se asocian estadísticas, rol, etiquetas de daño y builds observadas.
- **Objeto**: elemento comprable del juego con coste, estadísticas, efectos, etiquetas tácticas y relaciones de construcción.
- **Build**: conjunto ordenado de objetos asociado a un campeón, rol, parche y fuente estadística.
- **Eficiencia de oro**: valor relativo de las estadísticas explícitas de un objeto frente a su coste, expresado como porcentaje y calculado con una tabla de valores base.
- **Valor táctico**: utilidad contextual de un objeto frente a una composición o amenaza. No es equivalente a eficiencia de oro.
- **Win rate**: proporción de victorias de una combinación definida de campeón, build, rol, rango, región, parche y fuente.
- **Muestra**: número de partidas que sostiene una estadística. Una tasa sin tamaño de muestra no se considera suficiente para ordenar builds.
- **Fuente**: origen de un dato observado o declarado, con su método de recopilación, fecha y condiciones de uso.
- **Amenaza**: propiedad relevante de una composición enemiga, como curación, daño mágico explosivo, tanques o control de masas.
- **Recomendación**: conclusión derivada por reglas a partir de datos y contexto. Debe explicar qué condición la activó.
- **Análisis de partida**: evaluación de una partida concreta a partir de datos introducidos por el usuario, inicialmente mediante captura de pantalla y revisión humana cuando el OCR sea incierto.

## Límites del lenguaje

- **Build eficiente** no significa automáticamente **build con mayor win rate**.
- **Objeto eficiente** no significa automáticamente **objeto correcto para una partida concreta**.
- **Datos de una fuente externa** no significan datos oficiales de Riot Games.
- **Recomendación** no significa predicción garantizada del resultado de una partida.
