# SDD: Índice de diseño del sistema

## Propósito

Estos documentos describen cómo debe funcionar Wild Rift Trainer antes de escribir la implementación. Son contratos de diseño, no una garantía de que una fuente externa proporcione todos los datos.

## Orden de lectura

1. `00-system-context.md`: límites, actores, flujos y estados globales.
2. `01-domain-and-data.md`: entidades, invariantes y versionado.
3. `02-data-pipeline.md`: importación, validación, publicación y auditoría.
4. `03-gold-efficiency.md`: fórmulas y tratamiento de incertidumbre.
5. `04-build-explorer-calculator.md`: catálogo, calculadora y comparación.
6. `05-rankings-and-tier-lists.md`: estadísticas, filtros y ordenación.
7. `06-match-analysis-ocr.md`: captura, OCR y revisión humana.
8. `07-recommender.md`: motor de amenazas y recomendaciones.
9. `08-api-and-frontend.md`: contratos de aplicación y UX.
10. `09-testing-security-operations.md`: calidad, seguridad, observabilidad y despliegue.

## Estado

- `propuesto`: diseñado pero no implementado.
- `aceptado`: decisión válida para la siguiente implementación.
- `en revisión`: requiere una decisión del equipo.
- `obsoleto`: reemplazado por otro SDD o ADR.

Todos los SDD de este índice están en estado `propuesto` hasta que una implementación los valide.

## Convenciones

- Los identificadores son estables y no dependen del nombre traducido.
- Las cantidades monetarias de objetos se expresan en oro entero.
- Los porcentajes se almacenan como valores decimales o puntos base, pero se presentan redondeados únicamente en la interfaz.
- Cada resultado que pueda influir en una decisión de jugador debe incluir explicación y procedencia.
