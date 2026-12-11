# 03 — Dirección de arte y consistencia visual

## Dirección visual de producción observada en la temporada 1

Los capítulos producidos de la primera temporada establecieron una estética **3D estilizada de personajes cúbicos/voxel**, creada con Three.js. Esta es la referencia de continuidad que corresponde conservar en T2, salvo que se apruebe expresamente un cambio de estilo.

- **Técnica de producción:** Three.js 3D con geometría cúbica y rigs articulados por grupos.
- **Personajes:** proporciones blocky, cabezas y extremidades cúbicas, expresiones claras y movimientos legibles.
- **Escenarios:** sets 3D específicos por episodio; mantener arquitectura, mobiliario y props coherentes cada vez que regresen.
- **Formato de referencia T1:** vertical 9:16, 720 × 1280, 30 fps.
- **Pipeline comprobado:** Chromium + Playwright + WebGL genera WebM; FFmpeg finaliza MP4 H.264/AAC.

La dirección 2D vectorial que aparece en las secciones del prototipo es una exploración visual/técnica anterior. PixiJS queda como renderer experimental independiente, no como reemplazo de la línea Three.js de Entre Partidas.

## Prototipo visual v0 — referencia no canónica

Se generó un primer animatic vertical de 9 segundos para probar composición, paleta, lectura del elenco y ritmo de una conversación en el departamento. El prototipo y su fotograma vectorial fuente están registrados en [05 — Prototipo visual y prepiloto v0](./05-prototipo-visual-v0.md).

**Importante:** los cinco diseños que aparecen son exploratorios. No reemplazan las fichas de personajes ni constituyen modelos maestros aprobados. No deben copiarse automáticamente a episodios futuros. La paleta y las proporciones finales siguen pendientes de aprobación.

## Lámina maestra preliminar v1

El primer rediseño de siluetas ya está en el repositorio:

- [Lámina maestra vectorial v1](../../public/studio/series/entre-partidas/characters/lineup-v1.svg)

La hoja diferencia la silueta de cada protagonista:
- Martina: cintura más definida y cadera suavemente más ancha; blusa prolija y pantalón recto.
- Bruno: hombros anchos, torso deportivo y buzo con capucha.
- Tomás: el más alto y delgado, brazos y piernas largos, camisa abierta sobre remera.
- Valentina: chaqueta entallada, cintura marcada y pelo largo ondulado.
- Ernesto: más bajo y robusto, cardigan, pelo gris, barba corta y anteojos.

**Estado:** primer diseño de trabajo; no constituye aprobación definitiva. La cara, el pelo, el vestuario y las proporciones podrán ajustarse después de revisar la lámina y el primer render animado.

## 1. Lenguaje visual

- Formas claras y simplificadas, con personalidad.
- Siluetas diferenciadas; evitar que los cinco tengan el mismo cuerpo y solo cambie el pelo.
- Rostros expresivos y legibles a tamaño móvil.
- Ojos, cejas y boca con rango suficiente para sostener comedia.
- Manos y gestos legibles, sin detalle innecesario.
- Fondos cálidos con menos contraste que los personajes para priorizar la lectura.
- Composición pensada desde el inicio para 9:16.
- Evitar texturas complejas, ruido visual y detalles que no sobrevivan a la compresión de redes.

## 2. Paleta global

La paleta final se definirá en tokens HEX al aprobar el primer escenario y los cinco personajes. Como guía inicial:

- Crema cálido para paredes y fondos claros.
- Terracota y coral para acentos.
- Amarillo mostaza para energía y objetos destacados.
- Verde hoja y verde Ingredora como acentos de marca.
- Azul petróleo o azul medio para equilibrar.
- Marrones cálidos y grafito para contornos y elementos neutros.

La paleta debe ser colorida, pero no saturar cada plano. Reservar el verde de Ingredora para elementos de juego, marca o detalles narrativos; no vestir a todos los personajes de verde.

## 3. Contorno

Contorno de grosor medio, consistente entre personajes y objetos. Evitar:
- Contornos negros demasiado gruesos que infantilicen la estética.
- Líneas ultrafinas que desaparezcan en móvil.
- Cambios arbitrarios de grosor entre episodios.
- Doble contorno o sombras que ensucien las siluetas.

El grosor exacto se fijará en unidades del documento vectorial maestro y se probará en el tamaño final 9:16.

## 4. Diseño maestro: una fuente de verdad

Cada protagonista tendrá un archivo vectorial fuente editable y una versión optimizada para render. El diseño no debe regenerarse libremente para cada capítulo.

Estructura sugerida de assets:

```text
public/studio/series/entre-partidas/
  README.md
  characters/
    martina/
      model.svg
      expressions.svg
      poses.svg
      character.json
    bruno/
      model.svg
      expressions.svg
      poses.svg
      character.json
    tomas/
      model.svg
      expressions.svg
      poses.svg
      character.json
    valentina/
      model.svg
      expressions.svg
      poses.svg
      character.json
    ernesto/
      model.svg
      expressions.svg
      poses.svg
      character.json
  backgrounds/
    apartment-living-room.svg
    apartment-kitchen.svg
  props/
  audio/
  episodes/
```

Esta es una estructura objetivo sugerida; no implica que los archivos o el motor 2D ya estén implementados.

## 5. Componentes y animación

Preferir personajes vectoriales por capas, con piezas reutilizables:
- Torso y ropa.
- Cabeza y pelo.
- Ojos, cejas y boca.
- Brazos y manos.
- Piernas y pies.
- Accesorios.

Las articulaciones deben mantener proporciones y evitar deformaciones accidentales. Las animaciones iniciales necesarias:
- Respiración o idle.
- Parpadeo.
- Hablar.
- Escuchar y reaccionar.
- Mirar a otro personaje.
- Señalar.
- Encogerse de hombros.
- Reír.
- Sorprenderse.
- Sentarse y levantarse.
- Usar un celular.

No hace falta animar todo de forma continua. Cortes, poses, cambios de expresión y timing cómico pueden generar una sensación de animación más cuidada con un costo de producción menor.

## 5.1 Movimiento natural y apoyo corporal

- Los pies mantienen una línea base estable mientras el personaje está parado; no usar flotación ni rebote continuo del cuerpo.
- Respiración casi imperceptible, parpadeos no sincronizados y pequeñas inclinaciones de cabeza.
- Los gestos de brazos deben responder al diálogo: abrir una mano, señalar, encogerse de hombros o acompañar una idea.
- El personaje que escucha mira al hablante; el hablante mira al interlocutor o al objetivo dramático.
- La cámara solo recibe miradas cuando el guion lo indica. No poner a todo el elenco mirando al espectador de forma permanente.
- Evitar que los cinco gesticulen simultáneamente. Las pausas y reacciones silenciosas son parte de la actuación.
- Los cambios de pose deben conservar el peso del cuerpo y el contacto con el suelo o el asiento.

## 6. Fondos y cámara

El departamento principal debe tener un plano general reutilizable y zonas de acción claras. Crear variaciones de cámara a partir de los mismos fondos:
- Plano general del grupo.
- Plano medio de dos personajes.
- Primer plano de reacción.
- Sobre el hombro para ver un celular.
- Plano detalle de un objeto.

Diseñar el set pensando en continuidad espacial: puertas, ventanas, sofá, mesa y cocina deben permanecer en el mismo lugar entre tomas.

## 7. Integración del celular y del juego

La interfaz real de Ingredora debe conservar legibilidad. Siempre que se muestre gameplay:
- Capturar el juego real o validar cada detalle contra la versión vigente.
- No redibujar textos pequeños de memoria.
- Respetar el contador de 15 segundos, indicadores de acierto/error y pantalla de resultados.
- No mostrar una respuesta del Desafío Diario que deba mantenerse secreta.
- No inventar puntuaciones o ingredientes.

Se puede componer una captura real dentro del teléfono ilustrado, manteniendo la interfaz original sin deformarla.

## 8. Reglas de consistencia

1. No cambiar peinado, color de pelo, ojos, proporciones, vestuario base o accesorios sin actualizar el modelo maestro.
2. No alterar los colores individuales por conveniencia de una escena.
3. No cambiar la altura relativa entre protagonistas.
4. No introducir un personaje nuevo como protagonista sin actualizar la biblia.
5. Toda pose nueva debe respetar el modelo.
6. Mantener el mismo diseño en portada, video, miniatura y material promocional.
7. No usar imágenes generadas distintas como sustituto de los modelos canónicos.
8. Guardar los fuentes editables, no solamente PNG renderizados.

## 9. Aprobación visual

Antes del primer episodio terminado, aprobar:
- Los cinco diseños en una lámina de elenco.
- Vista frontal y tres cuartos de cada uno.
- Hoja de expresiones.
- Paleta y contorno.
- Escenario principal.
- Una prueba de animación con dos personajes dialogando.
- Una prueba de render en 9:16.

Una vez aprobado, congelar versión de los modelos (por ejemplo, `character-design-v1`). Toda modificación posterior debe ser intencional y documentada.


## 10. Registro cromático de personajes — valores implementados

Los colores de personaje no deben aproximarse a ojo ni variar entre capítulos. Para la versión de rigs 2D existente, copiar exactamente los HEX de `02-personajes.md` y del código fuente `src/series2d/characters.ts`. La ficha de personajes es la referencia narrativa legible; el código es la referencia de render actual. Ante una diferencia, informar y resolverla antes de renderizar.

- Tinta/contorno base: `#473A34`.
- Blanco cálido: `#FFF8EF`.
- Los HEX de piel, pelo, prenda superior, pantalón y acento de cada protagonista están registrados en la tabla de identidad de [02 — Personajes](./02-personajes.md).
- No cambiar colores por iluminación, moda o composición. La iluminación puede modificar la percepción de una escena, pero no el valor base del modelo.
- El merchandising corporativo puede añadir gorras, remeras, buzos, botellas y credenciales; sus colores y logo deben seguir el manual vigente de Ingredora. No reemplaza el vestuario base salvo que la historia explique que el personaje eligió usar el kit.

## 11. Biblia de locaciones y sets reutilizables

### Regla general

Cada lugar que vuelva a aparecer debe tener un set maestro identificable, con una distribución fija, paleta, arquitectura, mobiliario, utilería fija y referencias de cámara. No reconstruir la misma habitación de memoria en cada episodio. Una locación nueva empieza como **propuesta**; después de aprobación se documenta y se convierte en set reutilizable.

### Prototipo alternativo PixiJS — no es el set de producción T1/T2

**Departamento — living/comedor (set de referencia del prepiloto)**

- Es el único fondo que acepta actualmente el paquete 2D: `background: "apartment-living-room"` en `src/series2d/types.ts`.
- El renderer lo dibuja mediante `drawLivingRoom()` en `src/series2d/renderer.ts`. El motor no selecciona todavía fondos alternativos.
- Lienzo de serie: 720 × 1280, vertical 9:16.
- Composición fija: pared crema `#F4E8D7`; piso terracota `#C78C68` con zócalo `#A96E54`; ventana con cortinas a la izquierda; cuadro y mueble bajo hacia la derecha; sofá verde azulado `#426E6C` con cojines `#58827D`; alfombra beige `#E3C6A6`; mesa baja de madera en primer plano.
- Mantener posición y proporciones relativas de ventana, cortinas, cuadro, mueble, sofá, alfombra y mesa. Para distintos encuadres, cambiar cámara/composición dentro del mismo set; no alterar la arquitectura.
- El rótulo de escena «EN EL DEPARTAMENTO» no sustituye una señalización diegética ni implica que la habitación pertenezca a un personaje específico. La propiedad del departamento debe definirse en continuidad narrativa.
- El set está implementado como dibujo de código; aún no existe una biblioteca editable completa de fondos SVG para cada zona.

### Registro de locaciones narrativas

| Locación | Uso en la historia | Estado del set |
|---|---|---|
| Departamento original / living de reunión | Reuniones y escenas del elenco original; referencia del prepiloto. | **Implementado parcialmente:** living/comedor únicamente. |
| Cocina y alacena | Escenas de comida y el apagón de la temporada 2, capítulo 1. | **Propuesto:** falta diseño maestro y soporte en renderer. |
| Supermercado | Temporada 1, capítulo 1: Bruno estudia etiquetas. | **Historia existente; set reutilizable pendiente de canonizar/implementar.** |
| Departamento de Valentina | Punto de encuentro antes de la mudanza en la temporada 2. | **Continuidad narrativa propuesta; confirmar relación exacta con el set de living existente.** |
| Nueva casa / base de creadores | Desde la mudanza de temporada 2, capítulo 5; grabaciones, streaming y podcast. | **Propuesto:** requiere plano maestro, distribución y zonas fijas. |
| Oficinas de Ingredora | Visita del grupo en temporada 2, capítulo 8; trabajo con marketing, producto y producción. | **Propuesto:** requiere recepción, oficinas, sala de reuniones y/o estudio definidos. |
| Escenario de evento Ingredora | Competencia en vivo de temporada 2, capítulo 4; puede evolucionar hacia el campeonato. | **Propuesto:** definir escenario, pantalla, accesos, público, backstage y marca. |
| Plaza / calle / comercios | Desafío de temporada 2, capítulo 7; entrevistas y contenido exterior. | **Propuesto:** definir una plaza base y variantes exteriores. |
| Estudios de streaming / podcast | Temporadas 4 y 5: formatos individuales y colaboraciones. | **Propuesto:** pueden ser zonas de la casa de creadores o estudios de Ingredora; decidir por guion. |
| Ruta, hoteles, aeropuertos y sedes de eventos | Viajes y encuentros de las temporadas 4–6. | **Propuesto:** diseñar los sets concretos solo cuando el capítulo y la ciudad estén definidos. |

### Continuidad espacial por locación

Antes de reutilizar un set, comprobar:
1. Que se está usando el mismo archivo/asset maestro y versión.
2. Que puertas, ventanas, pasillos, muebles y objetos fijos no se movieron.
3. Que la paleta, hora del día y fuentes de luz coinciden con la escena anterior o que el cambio está justificado.
4. Que los personajes mantienen escala y línea de suelo respecto del espacio.
5. Que los props nuevos son móviles y no alteran el plano arquitectónico.
6. Que las cámaras se construyen desde el mismo plano maestro; no espejar el set si eso cambia la ubicación de elementos reconocibles.

### Límite técnico actual

El renderer PixiJS de main solo implementa un living/comedor 2D y acepta `background: "apartment-living-room"`. Ese set pertenece a la prueba 2D alternativa y no es el escenario ni el motor de producción 3D de Entre Partidas. Para T2E1 se debe reutilizar/adaptar la línea de escenarios Three.js de T1 y crear la puesta nocturna con apagón, linternas de celulares y vela secundaria.
