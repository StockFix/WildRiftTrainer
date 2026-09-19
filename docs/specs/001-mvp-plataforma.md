# Especificación 001: MVP de análisis de builds

## Problema

Los jugadores de Wild Rift necesitan comparar builds y objetos con información de parche, win rate, tamaño de muestra y eficiencia de oro en un único lugar. Las métricas suelen estar separadas entre webs y no siempre dejan claro a qué parche, región, rango o fuente pertenecen.

## Solución

Construir una aplicación web que permita:

1. Consultar campeones, objetos y parches.
2. Comparar builds observadas para un campeón y contexto.
3. Calcular y explicar la eficiencia de oro de los objetos.
4. Crear una build manual y ver sus métricas agregadas.
5. Ordenar builds por popularidad, win rate, eficiencia y una combinación configurable.
6. Mostrar la procedencia, fecha, parche y tamaño de muestra de cada resultado.

El MVP no será conversacional ni dependerá de un LLM.

## Historias de usuario

1. Como jugador, quiero seleccionar un parche para no mezclar estadísticas de versiones distintas.
2. Como jugador, quiero buscar un campeón por nombre para consultar sus builds.
3. Como jugador, quiero filtrar por rol, rango, región y tamaño mínimo de muestra.
4. Como jugador, quiero ver el win rate de una build junto con el número de partidas.
5. Como jugador, quiero conocer la fecha y fuente de cada estadística.
6. Como jugador, quiero ordenar builds por win rate para encontrar las de mejor rendimiento observado.
7. Como jugador, quiero ordenar builds por número de partidas para encontrar las más populares.
8. Como jugador, quiero consultar la eficiencia de oro de cada objeto.
9. Como jugador, quiero ver qué estadísticas base contribuyen al cálculo de eficiencia.
10. Como jugador, quiero distinguir entre eficiencia explícita y valor de pasivas o activas no cuantificadas.
11. Como jugador, quiero seleccionar objetos para construir una build manual.
12. Como jugador, quiero ver el coste total de mi build.
13. Como jugador, quiero ver las estadísticas explícitas agregadas de mi build.
14. Como jugador, quiero ver la eficiencia agregada de mi build y entender cómo se calcula.
15. Como jugador, quiero comparar dos builds bajo el mismo parche y contexto.
16. Como jugador, quiero conocer las limitaciones de la comparación cuando las muestras sean pequeñas.
17. Como jugador, quiero ver una tier list de objetos para el parche seleccionado.
18. Como jugador, quiero ver una tier list de builds separando popularidad y rendimiento.
19. Como operador, quiero importar datos de una fuente versionada sin modificar silenciosamente datos históricos.
20. Como operador, quiero validar los datos importados antes de publicarlos.
21. Como operador, quiero marcar un dato como obsoleto cuando cambie el parche o la fuente.
22. Como mantenedor, quiero recalcular métricas derivadas sin editar manualmente cada registro.
23. Como mantenedor, quiero reproducir el cálculo de eficiencia con los mismos valores base.
24. Como usuario, quiero que la aplicación comunique cuándo un dato es estimado, incompleto o no oficial.

## Decisiones de implementación

### Alcance funcional

- El MVP será una aplicación web responsive.
- El dominio se modelará alrededor de `Patch`, `Champion`, `Item`, `Build`, `StatisticSnapshot` y `GoldValueTable`.
- Todos los datos estadísticos estarán ligados a un parche y a una fuente.
- La interfaz separará tres vistas principales: explorador de builds, calculadora de builds y catálogo de objetos.
- Las recomendaciones del MVP serán rankings y reglas explicables, no texto generado por IA.

### Datos

- Los datos estáticos de campeones y objetos podrán mantenerse como archivos versionados durante el MVP.
- Las estadísticas de partidas se tratarán como snapshots importados, no como verdades atemporales.
- Cada importación conservará fecha de captura, fuente, contexto, tamaño de muestra y estado de validación.
- La aplicación debe poder mostrar `sin datos`, `datos insuficientes` y `dato no verificable` como estados distintos.

### Eficiencia de oro

- El cálculo usará valores base por estadística obtenidos de componentes básicos definidos para el mismo parche.
- La eficiencia explícita será: valor monetario de las estadísticas explícitas dividido por el coste del objeto, multiplicado por 100.
- Pasivas, activas, efectos condicionales y utilidad no cuantificable se mostrarán por separado y no se mezclarán silenciosamente en el porcentaje.
- Si falta el valor base de una estadística, el sistema no inventará un precio: marcará el cálculo como parcial.

### Ranking

- El win rate no se mostrará sin tamaño de muestra.
- El ranking por defecto priorizará transparencia: win rate, partidas, intervalo o nivel de confianza cuando esté disponible, y fecha.
- La eficiencia de oro y el win rate serán rankings independientes antes de ofrecer una puntuación compuesta.
- Cualquier puntuación compuesta deberá mostrar sus pesos y permitir inspeccionar sus componentes.

### Datos de jugador y OCR

- Queda fuera del MVP la ingesta automática de perfiles o partidas.
- La siguiente fase podrá aceptar una captura final de partida, detectar incertidumbres y pedir confirmación manual.
- No se construirá un overlay en tiempo real ni una función que automatice acciones dentro del juego sin revisar expresamente políticas, seguridad y viabilidad técnica.

## Decisiones de testing

- Las pruebas validarán comportamiento observable y resultados de dominio, no detalles privados de implementación.
- Se probará la fórmula de eficiencia con casos normales, objetos sin estadísticas explícitas, estadísticas faltantes y redondeos.
- Se probará que no se mezclen snapshots de parches o contextos diferentes.
- Se probará el ranking con muestras pequeñas, empates, datos obsoletos y builds incompletas.
- Se probará la validación de importaciones inválidas y la trazabilidad de la fuente.
- Se probará la calculadora con coste, estadísticas y objetos repetidos o incompatibles.
- Se probarán las vistas principales con estados de carga, error, vacío y datos insuficientes.
- Los datos de prueba incluirán fixtures pequeños y versionados, no scraping en vivo.

## Criterios de aceptación del MVP

- El usuario puede seleccionar un parche y consultar sus objetos.
- El usuario puede construir una build manual y obtener coste y métricas calculadas.
- Cada porcentaje estadístico visible tiene fuente, parche y tamaño de muestra.
- El cálculo de eficiencia es reproducible con la tabla de valores base visible.
- Las estadísticas de distintos parches no se mezclan.
- El sistema diferencia datos insuficientes de ausencia total de datos.
- Existe una validación automatizada de los fixtures publicados.
- La aplicación tiene una ruta documentada para actualizar un parche.
- No se afirma que los datos sean oficiales si no existe confirmación de la fuente.

## Fuera de alcance

- Chat con IA o RAG.
- Acceso autenticado a cuentas de Riot.
- API privada o ingeniería inversa de servicios de Riot.
- Overlay en tiempo real.
- Automatización de compras o acciones dentro del juego.
- Predicción garantizada de victorias.
- Soporte inicial para todas las regiones y rangos si las fuentes no ofrecen esos cortes.
- Monetización, cuentas de usuario y panel multioperador.

## Notas

La disponibilidad, legalidad y condiciones de uso de cualquier fuente externa deben verificarse antes de automatizar scraping o redistribución. La aplicación debe poder funcionar con datasets versionados y cargados manualmente mientras se resuelve la estrategia de datos.
