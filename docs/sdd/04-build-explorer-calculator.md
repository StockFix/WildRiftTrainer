# SDD-04: Explorador, calculadora y comparador de builds

- **Estado:** propuesto
- **Objetivo:** especificar las experiencias principales del jugador.

## Explorador de builds

### Entrada

- parche obligatorio;
- campeón;
- rol opcional según cobertura;
- región y rango opcionales;
- mínimo de partidas;
- ordenación: win rate, popularidad, eficiencia o fecha;
- filtro de datos publicados y no obsoletos.

### Salida

Cada fila muestra objetos en orden, partidas, victorias, win rate, pick rate si existe, fecha, fuente, eficiencia explícita agregada y nivel de confianza o advertencia.

### Reglas

- El orden de objetos se conserva.
- El usuario puede cambiar el criterio sin cambiar el conjunto filtrado.
- Los filtros activos siempre aparecen visibles.
- El sistema no rellena regiones o rangos ausentes con datos de otro contexto.
- Una muestra inferior al mínimo no entra en la vista recomendada, pero puede verse en modo exploración con advertencia.

## Calculadora

### Flujo

1. Seleccionar parche.
2. Seleccionar campeón y rol opcional.
3. Añadir objetos en orden.
4. Validar compatibilidad y restricciones.
5. Calcular coste, stats explícitas, eficiencia y tags.
6. Mostrar desglose y comparar con builds observadas.

### Estados

- inicial;
- selección incompleta;
- build válida;
- build con advertencias;
- build inválida;
- objeto no disponible en el parche.

### Interacciones

- búsqueda por nombre e ID;
- navegación por componentes y objetos finales;
- eliminar o reordenar objetos;
- guardar una build localmente sin cuenta;
- copiar una URL serializada solo con IDs y parche, sin datos sensibles.

## Comparador

Permite comparar dos o más builds con el mismo campeón, parche y contexto. Si el contexto difiere, muestra una comparación descriptiva, no un ranking directo.

Columnas:

- coste;
- stats explícitas;
- eficiencia;
- orden;
- partidas y win rate;
- diferencia absoluta;
- advertencias de muestra;
- fuente y fecha.

## Accesibilidad y responsive

- Todas las acciones deben estar disponibles con teclado.
- Los iconos tienen nombre accesible.
- La tabla tiene alternativa de tarjetas en móvil.
- El color no es la única señal de una tier o advertencia.
- Las cifras se acompañan de texto y unidad.

## Criterios de aceptación

- Un usuario puede calcular una build sin autenticarse.
- El coste y las stats se actualizan sin recargar la página.
- Las builds incompatibles no se presentan como válidas.
- El comparador impide conclusiones directas entre parches distintos.
- La procedencia es accesible desde cada fila o tarjeta.
