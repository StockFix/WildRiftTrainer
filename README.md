# Wild Rift Trainer

Wild Rift Trainer es una aplicación web para analizar campeones, objetos y builds de *League of Legends: Wild Rift*.

El producto empieza con un MVP de datos: eficiencia de oro, tier lists y comparación de builds por parche. Las recomendaciones personalizadas a partir de capturas de partidas quedan previstas para una fase posterior.

## Estado

El repositorio contiene la especificación inicial y la documentación de arquitectura. Todavía no hay implementación.

## Documentación

- [`CONTEXT.md`](./CONTEXT.md): vocabulario del dominio.
- [`docs/specs/001-mvp-plataforma.md`](./docs/specs/001-mvp-plataforma.md): especificación funcional del MVP.
- [`docs/architecture.md`](./docs/architecture.md): arquitectura propuesta y límites del sistema.
- [`docs/data-model.md`](./docs/data-model.md): modelo de datos y procedencia de las estadísticas.
- [`docs/roadmap.md`](./docs/roadmap.md): fases de entrega y criterios de salida.
- [`docs/sdd/README.md`](./docs/sdd/README.md): índice de los documentos de diseño detallado (SDD).
- [`docs/adr/0001-scope-and-data-provenance.md`](./docs/adr/0001-scope-and-data-provenance.md): decisiones sobre alcance y procedencia.

## Principios iniciales

1. Mostrar siempre el parche y la fecha de actualización de cada dato.
2. Separar datos observados, datos derivados y recomendaciones.
3. No presentar una build como universalmente óptima: el resultado depende del parche, la muestra y el contexto.
4. Mantener el MVP determinista y auditable antes de añadir IA.
5. No construir funciones de overlay o automatización dentro de la partida sin revisar las políticas aplicables y obtener una base técnica y legal clara.
