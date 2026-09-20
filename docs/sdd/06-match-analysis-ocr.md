# SDD-06: Análisis de partidas mediante OCR

- **Estado:** propuesto para fase posterior
- **Objetivo:** convertir una captura de pantalla final en datos revisables sin fingir certeza.

## Alcance

La primera versión acepta una captura de la pantalla de resultados. No captura la pantalla continuamente, no inspecciona el proceso del juego y no opera como overlay.

## Flujo

```text
Subir imagen
   ↓
Validar formato y tamaño
   ↓
Preprocesar localmente o en servicio aislado
   ↓
Detectar regiones de interés
   ↓
OCR de nombres y números
   ↓
Reconocimiento de iconos
   ↓
Mapear a IDs canónicos
   ↓
Mostrar confianza y pedir confirmación
   ↓
Crear análisis efímero
```

## Datos extraídos

- campeón del jugador;
- campeones aliados y enemigos;
- objetos por jugador;
- orden visible si la captura lo permite;
- resultado de partida;
- estadísticas visibles;
- idioma de la captura;
- coordenadas y confianza de cada detección.

## Revisión humana

Cada campo puede estar en estado `detected`, `confirmed`, `corrected` o `unresolved`. Un análisis no se usa para recomendar si contiene campos críticos sin confirmar.

La UI debe mostrar recortes de evidencia al lado del valor detectado. El usuario puede sustituir una detección por un valor del catálogo del parche.

## Privacidad

- Procesar localmente cuando sea viable.
- No usar la imagen para entrenar modelos sin consentimiento separado.
- No conservar la imagen más allá de la retención configurada.
- Eliminar metadatos EXIF.
- No registrar la imagen ni su contenido en logs.

## Errores

- imagen ilegible;
- resolución insuficiente;
- diseño de pantalla no compatible;
- idioma no soportado;
- parche no identificable;
- campeón u objeto no mapeable;
- elementos tapados.

En cada caso se debe pedir corrección o rechazar el análisis, no completar por intuición.

## Criterios de aceptación

- Una captura válida produce una lista editable de detecciones.
- Cada detección tiene confianza y evidencia.
- El usuario puede corregir todos los campos críticos.
- La imagen se elimina según retención.
- Un análisis no confirmado no genera una conclusión definitiva.
- El sistema funciona con una colección de fixtures anotados sin usar capturas reales en pruebas automatizadas.
