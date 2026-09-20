# Instrucciones del repositorio

## Misión

Wild Rift Trainer es una aplicación web para analizar campeones, objetos y builds de Wild Rift mediante datos versionados por parche, cálculos reproducibles y recomendaciones explicables.

## Documentos que deben leerse

Antes de cambiar el dominio, leer `CONTEXT.md`.
Antes de implementar una capacidad, leer el SDD correspondiente en `docs/sdd/` y la especificación funcional en `docs/specs/`.
Las decisiones difíciles de revertir viven en `docs/adr/`.

## Reglas de calidad

- Todo dato de gameplay debe indicar parche, fuente, fecha de captura y contexto disponible.
- No mezclar estadísticas de parches, regiones, rangos o roles diferentes.
- Separar datos observados, datos derivados y recomendaciones.
- Preferir cálculos deterministas, puros y reproducibles.
- No presentar correlación estadística como causalidad.
- No ocultar muestras pequeñas, datos parciales o incertidumbre.
- Toda importación debe validarse antes de publicarse.
- Los snapshots históricos son inmutables; una actualización crea una nueva versión.
- Las pruebas deben cubrir comportamiento observable y casos límite del dominio.
- Toda tarea termina con pruebas ejecutadas, documentación actualizada y estado del repositorio limpio, salvo cambios intencionados.

## Seguridad y cumplimiento

- No almacenar credenciales de Riot ni pedir contraseñas del usuario.
- No implementar automatización de acciones dentro del juego.
- No implementar overlay en tiempo real sin una decisión específica sobre seguridad, políticas y arquitectura.
- Revisar condiciones de uso de cualquier fuente externa antes de automatizar su ingesta o redistribuir sus datos.
- Tratar capturas de partidas como datos potencialmente sensibles y eliminarlas según la política de retención definida.

## Alcance inicial

El MVP incluye catálogo de objetos y campeones, eficiencia de oro, calculadora de builds, rankings y tier lists con procedencia. OCR de capturas, análisis de partidas y recomendador contextual son fases posteriores, pero sus contratos se documentan desde el inicio para evitar decisiones incompatibles.

## Cambios de documentación

Si una implementación contradice un SDD, actualizar primero el SDD o registrar un ADR. No resolver contradicciones únicamente en código.
