# SDD-08: API, frontend y experiencia de usuario

- **Estado:** propuesto
- **Objetivo:** definir contratos entre interfaz y dominio sin acoplar la UI a la fuente de datos.

## Principios API

- Respuestas versionadas.
- IDs estables, nombres localizados y metadata separada.
- Fechas en ISO 8601 UTC.
- Errores estructurados con código, mensaje para usuario y detalles para diagnóstico.
- Paginación explícita para listas.
- Filtros devueltos junto al resultado normalizado.
- Procedencia incluida en cada recurso estadístico.

## Recursos principales

- `GET /api/v1/patches`
- `GET /api/v1/patches/{patchId}`
- `GET /api/v1/champions?patchId=...`
- `GET /api/v1/items?patchId=...&query=...`
- `GET /api/v1/champions/{championId}/builds?...`
- `POST /api/v1/build-calculations`
- `POST /api/v1/build-comparisons`
- `GET /api/v1/tier-lists?...`
- `GET /api/v1/sources/{sourceId}`

Las rutas administrativas de importación no deben estar expuestas al cliente anónimo.

## Respuesta de cálculo

```json
{
  "patchId": "7.1",
  "build": {"items": ["item-a", "item-b"]},
  "cost": 6800,
  "stats": {"attackDamage": 55},
  "goldEfficiency": {
    "value": 103.4,
    "status": "complete",
    "tableId": "gold-7.1-v1",
    "breakdown": []
  },
  "warnings": []
}
```

El ejemplo es contractual en significado, no obliga aún a un lenguaje o framework.

## Pantallas

1. **Inicio**: acceso a parche, buscador y explicaciones del producto.
2. **Campeón**: builds, filtros, rendimiento y contexto.
3. **Objeto**: estadísticas, eficiencia, componentes, pasivas y limitaciones.
4. **Calculadora**: selección ordenada, resultados y desglose.
5. **Comparador**: diferencias lado a lado.
6. **Tier lists**: criterio visible, filtros y fecha.
7. **Análisis**: reservado a fase OCR.
8. **Operador**: reservado a importación y aprobación.

## Estados UI obligatorios

- carga;
- datos disponibles;
- vacío;
- error recuperable;
- error de validación;
- datos insuficientes;
- datos obsoletos;
- cálculo parcial;
- conflicto de parche;
- fuente no disponible.

## SEO y enlaces

Las páginas de campeón y objeto deben tener URLs estables por ID y parche. Metadata de SEO no puede ocultar que una cifra pertenece a una fuente y contexto concretos.

## Rendimiento

- Catálogos estáticos cacheables por parche.
- Consultas paginadas.
- Cálculos de build instantáneos en cliente o servidor, pero con una única implementación de dominio testeada.
- Imágenes optimizadas y carga diferida.
- No enviar datos de operador al cliente público.

## Criterios de aceptación

- Un cliente puede reconstruir el contexto de una cifra desde la respuesta.
- Los errores son accionables.
- Las páginas móviles mantienen las acciones principales.
- La UI no inventa texto cuando falta una métrica.
- La API rechaza filtros incompatibles y devuelve los parámetros aplicados.
