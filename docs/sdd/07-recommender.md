# SDD-07: Motor de recomendación contextual

- **Estado:** propuesto para fase posterior
- **Objetivo:** recomendar respuestas de itemización explicables frente a una composición y un momento de partida.

## Principio

El motor no predice una victoria. Evalúa si la build cubre amenazas identificables y propone alternativas basadas en reglas versionadas, datos del parche y estado confirmado.

## Entrada

- parche;
- campeón y rol del jugador;
- objetos actuales y orden;
- oro disponible si se conoce;
- campeones enemigos y aliados;
- objetos enemigos si están confirmados;
- etiquetas de amenaza;
- minuto o fase de partida si se conoce;
- reglas activas y su versión.

## Salida

Cada recomendación contiene:

- objeto o acción de compra sugerida;
- prioridad;
- condición activada;
- amenaza cubierta;
- alternativa;
- evidencia de datos;
- limitaciones;
- confianza cualitativa: alta, media o baja;
- versión de reglas.

## Etiquetas iniciales

- `heavy_healing`;
- `high_magic_burst`;
- `high_physical_burst`;
- `frontline_tanks`;
- `high_crowd_control`;
- `attack_speed_pressure`;
- `critical_strike_pressure`;
- `multiple_assassins`;
- `split_push_pressure`.

Las etiquetas tienen condiciones versionadas por parche. No se activan únicamente por el nombre de un campeón si la configuración del parche no lo confirma.

## Reglas

Una regla tiene ID, parche, prioridad, condiciones, soluciones, excepciones, explicación y tests. Ejemplo conceptual:

```text
si amenaza = heavy_healing
y existe una solución anti-curación compatible con el campeón
y no está cubierta por la build
entonces recomendarla con explicación y alternativas
```

Las reglas no deben imponer una compra única cuando existen varias respuestas válidas.

## Priorización

Ordenar por:

1. amenaza confirmada y severidad;
2. ausencia de respuesta en la build;
3. compatibilidad con campeón y rol;
4. momento y oro disponible;
5. eficiencia explícita;
6. evidencia estadística contextual.

Si falta contexto esencial, devolver preguntas o recomendaciones condicionales.

## Evaluación

Crear casos anotados con input, amenaza esperada, objetos aceptables y explicación mínima. Medir cobertura de amenazas, falsos positivos, recomendaciones imposibles y claridad de explicación. La exactitud de win rate no puede ser el único criterio.

## Límites

- No afirmar que un objeto era obligatorio salvo que la regla lo defina y la evidencia lo sostenga.
- No recomendar contra una amenaza no confirmada.
- No usar OCR no confirmado como input definitivo.
- No automatizar compra ni interacción con el cliente del juego.

## Criterios de aceptación

- Toda recomendación explica su condición.
- El resultado cambia al cambiar el parche o la versión de reglas.
- Las recomendaciones imposibles se filtran.
- Los casos ambiguos muestran alternativas y baja confianza.
- El motor se puede ejecutar offline con fixtures.
