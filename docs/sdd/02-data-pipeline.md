# SDD-02: Pipeline de datos e importación

- **Estado:** propuesto
- **Objetivo:** convertir fuentes heterogéneas en snapshots confiables sin perder procedencia.

## Principios

1. Extraer no equivale a publicar.
2. Normalizar no equivale a verificar.
3. Verificar no equivale a aprobar.
4. Los datos históricos se conservan.
5. Una fuente no oficial se etiqueta como no oficial.

## Etapas

### Descubrimiento

Registrar fuente, URL, método, versión, fecha, cobertura, idioma, región, licencia o condiciones conocidas y responsable de la importación.

### Extracción

Obtener el material en un artefacto bruto inmutable. Guardar hash, tamaño, fecha y respuesta suficiente para reproducir o explicar el proceso.

### Normalización

Convertir IDs, nombres, roles, objetos, campeones, números y porcentajes al esquema canónico. Los mapeos ambiguos deben producir error o revisión manual.

### Validación estructural

Comprobar campos obligatorios, tipos, rangos, compatibilidad con parche, IDs conocidos, valores no negativos y relaciones de build.

### Validación semántica

Comprobar que el objeto existe en el parche, que wins no supera games, que el coste es plausible y que no se mezclan contextos.

### Validación estadística

Detectar muestras pequeñas, duplicados, cambios anómalos, win rates fuera de rango y saltos que requieran revisión. Esto no decide por sí solo si un dato es falso.

### Revisión y aprobación

Un operador ve un informe de errores y advertencias, compara cambios con el snapshot anterior y aprueba o rechaza. Toda aprobación queda auditada.

### Publicación

Solo snapshots aprobados pasan a las consultas públicas. La publicación es transaccional: o aparece el conjunto completo validado o no aparece.

## Contrato de importación

El formato canónico debe aceptar:

- `datasetId`;
- `patchId`;
- `sourceId`;
- `capturedAt`;
- `region`;
- `rank`;
- `role`;
- registros de campeón, build, objeto o estadística;
- versión del adaptador;
- hash del contenido original.

## Idempotencia

Una importación con el mismo hash, fuente, parche y contexto no crea duplicados. Si coincide parcialmente pero cambia metadata, entra como revisión.

## Rechazos

Una importación se rechaza si:

- contiene IDs desconocidos sin mapping aprobado;
- mezcla parches;
- no puede demostrar el contexto estadístico;
- contiene números imposibles;
- no identifica fuente o fecha;
- intenta sobrescribir un snapshot publicado.

## Observabilidad

Cada ejecución produce:

- inicio y fin;
- filas leídas, aceptadas, advertidas y rechazadas;
- errores agrupados por tipo;
- hash de input;
- versión de adaptador y reglas;
- usuario o proceso que aprobó.

## Criterios de salida

- Una importación inválida no puede llegar a la interfaz pública.
- Es posible explicar por qué se publicó cada métrica.
- Repetir una importación válida no duplica datos.
- El sistema conserva el artefacto bruto o una referencia suficiente según la política de retención.
