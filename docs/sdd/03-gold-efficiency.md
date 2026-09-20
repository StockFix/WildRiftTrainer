# SDD-03: Eficiencia de oro

- **Estado:** propuesto
- **Objetivo:** definir un cálculo transparente de valor estadístico explícito.

## Alcance del cálculo

La eficiencia de oro responde a: "¿Cuánto oro representan las estadísticas explícitas del objeto usando los valores base de este parche?" No responde a: "¿Qué objeto gana más partidas?" ni incluye automáticamente utilidad, pasivas, activas o sinergia.

## Valores base

Cada parche tiene una `GoldValueTable`. La tabla puede contener:

- daño de ataque;
- poder de habilidad;
- vida;
- armadura;
- resistencia mágica;
- velocidad de ataque;
- probabilidad de crítico;
- velocidad de movimiento;
- penetración u otras estadísticas cuantificables si existe una base defendible.

Cada valor debe indicar origen, método de derivación y nivel de confianza.

## Fórmula

Para un objeto `i`:

```text
statValue(i) = Σ cantidad(stat) × goldPerPoint(stat)
goldEfficiency(i) = statValue(i) / itemCost(i) × 100
```

Para una build:

```text
buildStatValue = Σ statValue(item)
buildCost = Σ itemCost(item)
buildEfficiency = buildStatValue / buildCost × 100
```

La suma debe respetar las restricciones del juego. Objetos incompatibles, duplicados no permitidos o componentes en lugar de finales generan error de dominio.

## Estados del resultado

- `complete`: todas las estadísticas explícitas tienen valor.
- `partial`: falta una valoración, pero se puede mostrar un intervalo o subtotal claramente etiquetado.
- `unavailable`: no hay base suficiente para calcular.
- `superseded`: existe un cálculo de un parche o tabla posterior.

## Pasivas y activas

Las pasivas y activas se muestran como texto y tags. Solo entran en la fórmula cuando exista una función cuantitativa aprobada, documentada y específica de contexto. No se asignará un valor arbitrario para producir un porcentaje más atractivo.

## Redondeo

Los cálculos internos conservan precisión decimal. La API puede devolver precisión completa limitada por contrato. La UI muestra un número redondeado y permite abrir el desglose.

## Casos límite

- Coste cero: inválido para un objeto comprable.
- Estadística negativa: válida solo si el modelo la define explícitamente.
- Objeto sin stats: eficiencia explícita cero, pero valor táctico no evaluado.
- Valor base provisional: el resultado hereda la advertencia.
- Cambios de parche: nunca reutilizar la tabla anterior silenciosamente.

## Presentación

La UI debe mostrar coste, valor estimado, porcentaje, estado, tabla usada y lista de estadísticas incluidas. La frase "más eficiente" solo puede usarse dentro del mismo parche y conjunto de estadísticas definido.

## Pruebas

Cubrir cada estadística, suma de varias stats, objetos sin stats, tabla incompleta, cambios de parche, redondeos, coste inválido y build con objetos incompatibles.

## Criterios de salida

- El resultado puede recalcularse desde inputs guardados.
- Ningún valor de pasiva entra sin justificación.
- Un usuario puede inspeccionar el desglose.
- Dos ejecuciones con iguales inputs producen exactamente el mismo resultado.
