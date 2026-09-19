# Roadmap inicial

## Fase 0: base documental

- Especificación funcional del MVP.
- Vocabulario del dominio.
- Arquitectura y modelo de datos.
- ADR de alcance y procedencia.

**Salida:** el equipo puede discutir el producto usando términos comunes y detectar decisiones abiertas.

## Fase 1: núcleo determinista

- Configurar aplicación web y calidad automatizada.
- Crear fixtures de un parche pequeño.
- Implementar entidades de campeones, objetos y builds.
- Implementar eficiencia de oro con pruebas.
- Implementar calculadora de build.

**Salida:** una build introducida manualmente produce resultados reproducibles y explicables.

## Fase 2: explorador y rankings

- Filtros de parche, rol, rango, región y mínimo de partidas.
- Tabla de builds observadas.
- Tier list de objetos.
- Comparador de builds.
- Indicadores de muestra, fecha y fuente.

**Salida:** un jugador puede explorar y comparar datos sin mezclar contextos.

## Fase 3: pipeline de datos

- Formato canónico de importación.
- Validación y reporte de errores.
- Snapshots inmutables.
- Herramienta para actualizar un parche.
- Adaptadores únicamente para fuentes cuya legalidad y condiciones permitan su uso.

**Salida:** una actualización de datos es auditable y reproducible.

## Fase 4: análisis de partida

- Carga de captura de pantalla.
- OCR asistido.
- Confirmación manual de campeones y objetos inciertos.
- Detección de amenazas.
- Informe de aciertos y oportunidades de itemización.

**Salida:** el usuario obtiene un análisis de una partida y puede corregir el input del OCR.

## Fase 5: recomendador contextual

- Reglas versionadas por parche.
- Priorización por amenaza, momento de partida y oro disponible.
- Explicación de cada recomendación.
- Evaluación offline sobre casos anotados.

**Salida:** cada recomendación tiene condición, alternativa y motivo verificable.

## Fuera del roadmap comprometido

- Overlay en tiempo real.
- Lectura continua de pantalla.
- Automatización dentro del cliente.
- Integración no autorizada con servicios privados.
