# Arquitectura inicial

## Objetivo

Separar el dominio de los datos externos y de la interfaz para que los cálculos sean reproducibles, testeables y sustituibles cuando cambie la fuente.

## Capas

### 1. Datos de dominio

Contiene campeones, objetos, parches, valores base, builds y snapshots estadísticos. No conoce HTTP, scraping ni componentes visuales.

### 2. Ingesta y validación

Convierte datasets externos a un formato canónico, valida identificadores, parche, contexto, tipos y rangos, y conserva la procedencia. Una importación inválida no debe llegar a la vista pública.

### 3. Cálculos

Expone operaciones puras para:

- eficiencia de oro de un objeto;
- eficiencia agregada de una build;
- coste y estadísticas agregadas;
- rankings con filtros y tamaño mínimo de muestra;
- reglas tácticas futuras.

### 4. Aplicación

Orquesta consultas y comandos: explorar, comparar, calcular y publicar snapshots validados.

### 5. Presentación

Muestra tablas, tarjetas, filtros, comparadores y explicaciones. No recalcula reglas de negocio de forma independiente.

## Flujo de datos

```text
Fuente externa o fixture versionado
        ↓
Adaptador de ingesta
        ↓
Validación + normalización + procedencia
        ↓
Snapshot de datos del parche
        ↓
Cálculos deterministas
        ↓
Consultas de la interfaz
```

## Contratos importantes

- Un `Item` debe declarar el parche o conjunto de parches al que aplica.
- Un `StatisticSnapshot` debe declarar fuente, fecha de captura, región, rango, rol, tamaño de muestra y build.
- Un resultado de eficiencia debe indicar si es completo o parcial.
- Un ranking debe incluir la política de ordenación aplicada.
- Los datos importados no deben sobrescribir snapshots anteriores.

## Evolución prevista

1. MVP con fixtures y archivos versionados.
2. Persistencia estructurada y panel de importación.
3. Adaptadores de fuentes externas verificadas.
4. OCR asistido con confirmación humana.
5. Recomendador contextual basado en reglas.

La arquitectura no presupone que exista una API pública global de Wild Rift. Los adaptadores de datos son intercambiables y no forman parte del dominio.
