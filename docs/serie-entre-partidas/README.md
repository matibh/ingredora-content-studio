# Serie animada de Ingredora — Entre Partidas

> **Documento central de referencia de la etapa 2D.** Esta carpeta conserva la biblia narrativa, los cinco protagonistas, la dirección de arte vectorial y las reglas de continuidad de la versión sitcom 2D.

> **Producción vigente de la temporada 3 en 3D:** la referencia obligatoria para guionar y producir los nueve capítulos de T3 es la [Biblia narrativa de la Temporada 3](../entre-partidas/temporada-3-biblia-narrativa.md), junto con el [índice de continuidad 3D](../entre-partidas/README.md). No usar esta documentación histórica 2D para sustituir las reglas técnicas y visuales 3D de T3.

## Estado del proyecto 2D

- **Nombre de trabajo:** Entre Partidas (provisional; pendiente de aprobación definitiva).
- **Formato documentado aquí:** sitcom animada 2D para redes sociales.
- **Elenco de esta etapa:** cinco protagonistas fijos.
- **Tono:** humor mixto: cotidiano, sarcástico y absurdo.
- **Universo:** contemporáneo y argentino.
- **Dirección visual documentada aquí:** 2D vectorial moderno, contorno medio y paleta cálida/colorida.

## Documentos

1. [Biblia de la serie](./01-biblia-de-la-serie.md) — premisa, tono, universo, dinámica y reglas narrativas de la etapa 2D.
2. [Personajes principales](./02-personajes.md) — fichas de Martina, Bruno, Tomás, Valentina y Ernesto.
3. [Dirección de arte](./03-direccion-de-arte.md) — estilo 2D, paleta, contornos, diseño maestro y consistencia.
4. [Continuidad y producción](./04-continuidad-y-produccion.md) — reglas para guiones, episodios, animación y control de calidad.
5. [Prototipo visual y prepiloto v0](./05-prototipo-visual-v0.md) — primer render de prueba, alcance, decisiones pendientes y archivos fuente.

## Reglas de autoridad de la etapa 2D

- Esta carpeta es la fuente de verdad creativa de la etapa 2D.
- Los nombres, edades, personalidades y relaciones aquí descritos son la versión inicial propuesta para aquella etapa. Los cambios aprobados deben reflejarse aquí antes de usarse en nuevos episodios 2D.
- Las referencias visuales o imágenes de inspiración no son diseños finales. Los diseños maestros aprobados (SVG, archivos fuente o sprites) tienen prioridad.
- No rediseñar ni reinterpretar a los protagonistas entre episodios.
- No copiar personajes, diseños, chistes, escenarios icónicos, tramas ni música de otras sitcoms.
- El juego debe representarse con sus mecánicas reales. Nunca inventar resultados, ingredientes, puntuaciones o funciones.

## Mecánicas reales de Ingredora que pueden aparecer

- **Práctica:** catálogo de más de 200 productos para practicar.
- **Desafío Diario:** un producto nuevo por día, el mismo para todos los jugadores globalmente y distinto de los productos de Práctica.
- El Desafío Diario permite un solo intento, sin revancha.
- La partida dura 15 segundos.
- El jugador escribe ingredientes; cada acierto y error recibe su indicador correspondiente.
- Puntaje: 100 puntos por acierto y bonus de combo de +50 por cada palabra consecutiva, según la implementación vigente del juego. Verificar el cálculo exacto antes de mostrar un puntaje en pantalla.
- Al terminar se muestran resultados, respuestas correctas/incorrectas, porcentaje de precisión y puntuación final.
- No revelar en contenidos promocionales la respuesta del Desafío Diario vigente.

## Referencias de producción disponibles

- [Lámina maestra preliminar v1](../../public/studio/series/entre-partidas/characters/lineup-v1.svg).
- [Paquete del prepiloto v1](../../public/studio/series/entre-partidas/episodes/prepiloto-v1.json).
- [Registro del prototipo y estado técnico](./05-prototipo-visual-v0.md).

La lámina v1 es una propuesta editable, no un diseño definitivo. El motor 2D y los paquetes de episodios viven en una rama separada hasta superar build, render y aprobación.

## Cómo usar esta carpeta para episodios 2D

Antes de producir un capítulo 2D:
1. Leer esta guía y la ficha de cada personaje que aparezca.
2. Comprobar continuidad con episodios anteriores.
3. Usar exclusivamente los diseños maestros aprobados.
4. Confirmar que cualquier gameplay o interfaz coincide con la versión real del juego.
5. Entregar guion, storyboard, assets, audio, subtítulos y metadatos según el protocolo general del Studio.

La guía general del Content Studio sigue en [docs/GUIA_MAESTRA_PRODUCCION_VIDEO.md](../GUIA_MAESTRA_PRODUCCION_VIDEO.md).

## Continuidad vigente — Temporada 2

El opening exterior nocturno y el departamento del EP-T2E01 quedaron aprobados como sets maestros para reutilizar en toda la temporada 2. El estado normal del departamento es **con luz encendida** y la franja marrón del techo permanece eliminada.

- [07 — Temporada 2: continuidad maestra](./07-temporada-2-continuidad-maestra.md): historia, set aprobado, casting/sonido, referencias del render y reglas de reutilización.
- [Set y opening preservados](../entre-partidas/temporada-2-set-y-opening-preservados.md): referencia breve de aprobación visual.
- [T2E8 — Ingredora Creators Championship](./episodes/15-el-creator-championship.md): guion y storyboard de la visita a la sede de Ingredora, la elección del nombre Entre Partidas y la revelación del campeonato.
- [T2E9 — La gran rivalidad](./episodes/16-la-gran-rivalidad.md): final de temporada 2; presenta a Modo Pro, establece a Damián como rival de Bruno y deja confirmado el primer enfrentamiento de la temporada 3.

Leer estos documentos antes de producir el siguiente episodio. No tocar `main` sin autorización explícita.

## Enlace a la producción 3D actual

Para la temporada 3 y los capítulos 3D posteriores, continuar desde [docs/entre-partidas/README.md](../entre-partidas/README.md). La biblia de T3 se debe consultar **en cada capítulo** antes de escribir el guion o preparar el render.
