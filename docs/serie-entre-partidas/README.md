# Serie animada de Ingredora — Entre Partidas

> **Documento central de referencia.** Esta carpeta concentra la biblia narrativa, los cinco protagonistas, la dirección de arte y las reglas de continuidad para producir episodios consistentes.

## Estado del proyecto

- **Nombre de trabajo:** Entre Partidas (provisional; pendiente de aprobación definitiva).
- **Formato:** sitcom animada 3D estilizada para redes sociales, con personajes cúbicos/voxel en Three.js, siguiendo la producción de T1.
- **Elenco central original:** Martina, Bruno, Tomás, Valentina y Ernesto; Mora se incorpora como personaje recurrente clave desde la temporada 2. El equipo rival y el cameo del creador se mantienen pendientes de ficha definitiva.
- **Tono:** humor mixto: cotidiano, sarcástico y absurdo.
- **Relaciones iniciales:** mixtas; algunos personajes ya tienen vínculos y otros se incorporan a través de Ingredora.
- **Universo:** contemporáneo y argentino, con diversidad de edades y situaciones.
- **Dirección visual de producción vigente:** 3D estilizada cúbica/voxel, paleta cálida y cámara cinematográfica. El SVG/PixiJS se conserva como prototipo 2D independiente, no como la línea visual de T1/T2.
- **Objetivo:** construir personajes y una serie que la audiencia quiera seguir; Ingredora forma parte orgánica de sus vidas, no es una interrupción publicitaria.

## Documentos

1. [Biblia de la serie](./01-biblia-de-la-serie.md) — premisa, tono, universo, dinámica, reglas narrativas y primera temporada.
2. [Personajes principales](./02-personajes.md) — fichas de Martina, Bruno, Tomás, Valentina y Ernesto.
3. [Dirección de arte](./03-direccion-de-arte.md) — estilo 2D, paleta, contornos, diseño maestro y consistencia.
4. [Continuidad y producción](./04-continuidad-y-produccion.md) — reglas para guiones, episodios, animación y control de calidad.
5. [Prototipo visual y prepiloto v0](./05-prototipo-visual-v0.md) — primer render de prueba, alcance, decisiones pendientes y archivos fuente.
6. [Biblia de continuidad — temporadas 2 a 6](./06-biblia-temporadas-2-a-6.md) — arcos de temporada, 40 capítulos, personajes, gags, locaciones, secretos, revelaciones y cliffhangers.
7. [Dossier T2E1 — Se cortó todo](./t2e01-se-corto-todo.md) — guion, storyboard, planos, dirección actoral, audio, risas, intro, outro, utilería y estado técnico.

## Fuente de verdad para continuidad visual y narrativa

Para producir cada episodio, consultar la última versión de los documentos 01, 02, 03, 04 y 06. La información de personajes (apariencia, paleta HEX, vestuario, voz y acento) se mantiene en `02-personajes.md`; las reglas visuales y los sets reutilizables se mantienen en `03-direccion-de-arte.md`; el proceso obligatorio está en `04-continuidad-y-produccion.md`. La guía operativa general del Content Studio exige esta lectura antes de cualquier producción de Entre Partidas.

## Reglas de autoridad

- Esta carpeta es la fuente de verdad creativa de la serie.
- Ningún episodio puede improvisar o cambiar el aspecto, colores, voz, acento, vestuario, proporciones o escenarios recurrentes de un personaje.
- Los valores implementados en el código 2D se documentan como referencia operativa mientras el diseño maestro definitivo siga pendiente. Cualquier cambio permanente requiere aprobación y actualización coordinada de documentos, assets y código.
- Los personajes y escenarios sin ficha aprobada se consideran pendientes, no diseños libres para variar en cada capítulo.
- Los nombres, edades, personalidades y relaciones aquí descritos son la **versión inicial propuesta**. Los cambios aprobados deben reflejarse aquí antes de usarse en nuevos episodios.
- Las referencias visuales o imágenes de inspiración no son diseños finales. Los diseños maestros aprobados (SVG, archivos fuente o sprites) tendrán prioridad sobre cualquier descripción textual.
- No rediseñar ni reinterpretar a los protagonistas entre episodios.
- No copiar personajes, diseños, chistes, escenarios icónicos, tramas ni música de otras sitcoms. Las referencias de género solo orientan el principio de elenco coral y comedia de situación.
- El juego debe representarse con sus mecánicas reales. Nunca inventar resultados, ingredientes, puntuaciones o funciones.

## Mecánicas reales de Ingredora que pueden aparecer

- **Práctica:** catálogo de más de 200 productos para practicar.
- **Desafío Diario:** un producto nuevo por día, el mismo para todos los jugadores globalmente y distinto de los productos de Práctica.
- El Desafío Diario permite **un solo intento**, sin revancha.
- La partida dura **15 segundos**.
- El jugador escribe ingredientes; cada acierto y error recibe su indicador correspondiente.
- Puntaje: 100 puntos por acierto y bonus de combo de +50 por cada palabra consecutiva, según la implementación vigente del juego. Verificar el cálculo exacto antes de mostrar un puntaje en pantalla.
- Al terminar se muestran resultados, respuestas correctas/incorrectas, porcentaje de precisión y puntuación final.
- No revelar en contenidos promocionales la respuesta del Desafío Diario vigente.

## Referencias de producción disponibles

- [Lámina maestra preliminar v1](../../public/studio/series/entre-partidas/characters/lineup-v1.svg).
- [Paquete del prepiloto v1](../../public/studio/series/entre-partidas/episodes/prepiloto-v1.json).
- [Storyboard estructurado T2E1](../../public/studio/series/entre-partidas/episodes/t2e01-se-corto-todo.production.json) — plan editorial no renderizable por sí solo.
- [Registro del prototipo y estado técnico](./05-prototipo-visual-v0.md).

La lámina SVG v1 y el motor PixiJS representan una exploración 2D, no el modelo ni el motor de los capítulos 3D producidos de T1. La continuidad de Entre Partidas debe reutilizar la línea Three.js de producción existente en las ramas históricas del repositorio y adaptarla a la rama activa antes de renderizar un nuevo episodio.

## Cómo usar esta carpeta

Antes de producir un capítulo nuevo:
1. Leer esta guía y la ficha de cada personaje que aparezca.
2. Comprobar continuidad con episodios anteriores.
3. Usar exclusivamente los diseños maestros aprobados.
4. Confirmar que cualquier gameplay o interfaz coincide con la versión real del juego.
5. Entregar guion, storyboard, assets, audio, subtítulos y metadatos según el protocolo general del Studio.

La guía general del Content Studio sigue en [docs/GUIA_MAESTRA_PRODUCCION_VIDEO.md](../GUIA_MAESTRA_PRODUCCION_VIDEO.md).
