# SDD-00: Contexto y límites del sistema

- **Estado:** propuesto
- **Objetivo:** definir qué problema resuelve el sistema y dónde termina su responsabilidad.

## Actores

### Jugador anónimo

Consulta datos, filtra builds, calcula una build manual y compara alternativas sin crear una cuenta.

### Operador de datos

Carga datasets, revisa errores, aprueba snapshots y marca fuentes o datos como obsoletos.

### Mantenedor

Actualiza reglas, valores base, adaptadores y documentación. No debe editar datos publicados directamente.

### Fuente externa

Proveedor de datos estáticos o estadísticos. Puede ser oficial, licenciada, comunitaria, manual o no disponible para automatización. El sistema debe distinguir el tipo.

## Límites

Dentro del sistema:

- datos estáticos de campeones y objetos;
- snapshots estadísticos por parche y contexto;
- cálculos de eficiencia;
- exploración y comparación de builds;
- importación validada;
- análisis de capturas en fases posteriores;
- recomendaciones explicables.

Fuera del sistema:

- autenticación en cuentas de Riot;
- lectura de tráfico privado o ingeniería inversa de servicios;
- automatización de acciones dentro de Wild Rift;
- overlay en tiempo real en el MVP;
- promesas de exactitud o predicción de victorias;
- resolución automática de controversias de una fuente.

## Contextos separados

1. **Catálogo**: campeones, objetos, parches y etiquetas.
2. **Estadística**: builds observadas y métricas de partidas.
3. **Economía**: valores base y eficiencia de oro.
4. **Análisis**: capturas, extracción y amenazas.
5. **Recomendación**: reglas, alternativas y explicaciones.
6. **Publicación**: snapshots aprobados visibles para el jugador.

Ningún contexto debe asumir que la métrica de otro contexto es oficial o completa.

## Flujo principal del MVP

```text
Seleccionar parche y contexto
        ↓
Consultar builds y objetos publicados
        ↓
Filtrar por muestra y fecha
        ↓
Ordenar por una métrica explícita
        ↓
Inspeccionar procedencia y limitaciones
        ↓
Comparar o calcular una build
```

## Flujos de fallo

- Si no hay datos para un filtro, mostrar estado vacío con el contexto aplicado.
- Si hay datos pero la muestra es insuficiente, mostrar el dato con advertencia, no esconderlo ni usarlo en el ranking recomendado.
- Si una fuente deja de estar disponible, conservar snapshots ya publicados y bloquear nuevas importaciones.
- Si un parche no está validado, permitir vista de borrador solo a operadores.
- Si una métrica es parcial, mostrar qué componente falta.

## Criterios de salida

- Todos los actores y límites tienen una definición única.
- El sistema puede funcionar con fixtures locales.
- Un dato publicado nunca carece de parche y fuente.
- El MVP no depende de una API cuya existencia no esté confirmada.
