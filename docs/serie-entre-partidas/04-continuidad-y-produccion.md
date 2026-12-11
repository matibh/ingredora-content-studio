# 04 — Continuidad y protocolo de producción

## Propósito

Evitar que cada episodio parezca una producción aislada. Este documento establece cómo escribir, producir y revisar capítulos manteniendo coherencia narrativa y visual.

## 1. Antes de escribir

Para cada nuevo episodio:
1. Leer la biblia de la serie y las fichas de los personajes que participen.
2. Revisar los episodios anteriores y las historias pendientes.
3. Definir quién protagoniza el conflicto y qué quiere.
4. Identificar qué rasgo o relación produce la comedia.
5. Decidir si Ingredora aporta realmente a la historia.
6. Comprobar que el episodio no contradice reglas del juego ni continuidad.
7. Elegir un remate claro.

No incluir a los cinco personajes por obligación. El elenco puede dividirse en dúos, tríos o escenas individuales.

## 1.1 Consulta obligatoria de canon antes de cada capítulo

Antes de escribir o producir un episodio, consultar la última versión en GitHub de:
- [Índice y autoridad](./README.md).
- [Biblia narrativa](./01-biblia-de-la-serie.md).
- [Personajes, aspecto, paleta y casting](./02-personajes.md).
- [Arte, colores y locaciones](./03-direccion-de-arte.md).
- [Arco de temporadas 2 a 6](./06-biblia-temporadas-2-a-6.md).

No confiar en una conversación anterior como única fuente: los cambios aprobados pueden haber actualizado el repositorio.

### Bloqueo de continuidad de personajes

- Mantener exactamente el modelo, rostro, pelo, silueta, altura, proporciones, ropa característica, paleta HEX y accesorios definidos.
- Mantener el Voice ID, región, velocidad, pitch, volumen, ritmo y dirección interpretativa asignados.
- Nunca intercambiar voces, variar el acento, cambiar el color de una prenda ni modificar la apariencia por conveniencia de una toma.
- La ropa alternativa o el merchandising se agrega como variante explicada; no borra el diseño base.
- Si un personaje no tiene diseño o voz aprobado, marcar esos elementos como pendientes y proponer una ficha antes del render definitivo. Mora ya tiene dirección visual y un rig inicial implementado; su casting vocal continúa como audición provisional y aún requiere validación de escena.

**Compatibilidad del elenco y continuidad del motor:** main contiene una prueba PixiJS 2D con los cinco protagonistas y un rig experimental de Mora. Pero los capítulos producidos de Entre Partidas en T1 se renderizaron con Three.js y personajes cúbicos/voxel. Esa es la línea visual que debe conservarse en T2 salvo cambio explícito aprobado. Los módulos Three.js de T1 están en `feature/entre-partidas-ad-engine` y su continuación `feature/entre-partidas-la-parada-night`; hay que integrarlos/adaptarlos a la rama de producción. Mora requiere un sexto rig Three.js y su pista de voz. La líder rival y cualquier otro creador invitado también necesitarán ficha aprobada y ampliación de modelo, rig, renderer y casting.

### Bloqueo de continuidad de escenarios

- Reutilizar el set maestro exacto cada vez que vuelva una locación.
- Mantener paredes, pisos, puertas, ventanas, mobiliario, carteles, props fijos, colores, orientación y distribución espacial.
- Un cambio de estación, hora, decoración o estado del lugar debe tener justificación narrativa y quedar indicado en el paquete del episodio.
- Si no existe un set maestro o el renderer todavía no lo soporta, documentar la locación como nueva y preparar su asset/soporte; no improvisar un fondo que luego se trate como canónico.

### Checklist obligatorio previo al guion/render

- [ ] Consulté la versión actual de los documentos de continuidad en GitHub.
- [ ] Verifiqué el vestuario, paleta, voz y acento de cada personaje que aparece.
- [ ] Verifiqué el set maestro y su versión para cada locación.
- [ ] Identifiqué personajes, voces, colores o sets que todavía están pendientes.
- [ ] Marqué como propuesta todo elemento nuevo no aprobado.
- [ ] Comprobé que el episodio no contradice capítulos, relaciones ni cliffhangers anteriores.

## 2. Paquete de episodio

Cada producción debería documentar:

- ID y título del episodio.
- Ubicación dentro de la temporada.
- Sinopsis de una línea.
- Personajes presentes.
- Continuidad previa relevante.
- Guion completo con diálogos.
- Storyboard y duración por plano.
- Acciones, expresiones y posiciones de personajes.
- Fondos y props requeridos.
- Audio, voces, música y efectos.
- Subtítulos.
- Capturas o validación de gameplay si aparece Ingredora.
- CTA y copy adaptados a cada red.
- Checklist de calidad y estado de aprobación.

Guardar los paquetes y recursos del episodio dentro de la estructura de la serie o en la ubicación de producción acordada, y mantener un enlace desde el índice de esta carpeta.

## 3. Ritmo de los videos

La duración inicial sugerida es 35–50 segundos, pero la historia manda. Para redes verticales:
- Abrir con una situación o frase que genere curiosidad en los primeros segundos.
- Evitar introducciones largas y placas de presentación.
- Mantener cambios de plano y reacciones cuando aporten al chiste.
- Dejar respirar un silencio si el timing lo necesita.
- Terminar con un remate reconocible.
- No añadir un CTA hablado si arruina el remate; puede ir en el texto de publicación.

## 4. Dirección de actores animados

Cada diálogo debe indicar intención, no solo texto. Por ejemplo:
- Quién habla y a quién mira.
- Estado emocional.
- Gesto o pose principal.
- Reacción del resto.
- Pausa y timing del remate.

Evitar que todos gesticulen al mismo tiempo. Las reacciones de escucha son parte esencial de la comedia.

## 5. Continuidad narrativa

Mantener un registro de:
- Relaciones y cambios entre personajes.
- Apuestas, promesas y deudas.
- Rivalidades y resultados que se mencionen después.
- Frases recurrentes.
- Objetos o props con historia.
- Información personal revelada.
- Escenarios y acontecimientos anteriores.
- Preguntas o cliffhangers pendientes.

Una broma recurrente debe evolucionar, no repetirse exactamente hasta agotarse.

## 6. Consistencia técnica y visual

- Usar exclusivamente los diseños maestros aprobados.
- Mantener el mismo set y distribución espacial.
- Usar la paleta y contornos documentados.
- Verificar escala, proporciones y articulaciones.
- Revisar legibilidad en móvil y en tamaño real de publicación.
- Comprobar que el audio y los subtítulos coincidan.
- Usar recursos musicales originales o con licencia adecuada.
- No imitar voces ni música de series existentes.

### Actuación, apoyo y voces

- Mantener los pies apoyados y una línea de suelo consistente; no usar bobbing vertical continuo.
- Las miradas se dirigen al personaje que habla y solo pasan a cámara cuando el guion lo indica.
- Los gestos son breves y motivados por la frase; no hacer que todos muevan los brazos al mismo tiempo.
- Cada personaje tiene una identidad vocal y pista de audio independiente.
- El paquete debe incluir pista maestra, stems por personaje y word timings para animar la boca.
- Si una voz cambia, actualizar el registro de casting en `02-personajes.md` y volver a generar las pistas afectadas.

La documentación del Content Studio describe un renderer y escenas específicas. No asumir que ya existe un motor genérico de sitcom 2D. La implementación debe auditarse y probarse antes de prometer capacidades.

- Usar exclusivamente los diseños maestros aprobados.
- Mantener el mismo set y distribución espacial.
- Usar la paleta y contornos documentados.
- Verificar escala, proporciones y articulaciones.
- Revisar legibilidad en móvil y en tamaño real de publicación.
- Comprobar que el audio y los subtítulos coincidan.
- Usar recursos musicales originales o con licencia adecuada.
- No imitar voces ni música reconocible de series existentes.

La documentación del Content Studio describe un renderer y escenas específicas. No asumir que ya existe un motor genérico de sitcom 2D. La implementación debe auditarse y probarse antes de prometer capacidades.

## 7. Gameplay y exactitud

Si un episodio muestra Ingredora:
- Utilizar captura auténtica o una recreación comprobada.
- Verificar producto, ingredientes, temporizador, estados y resultados.
- Confirmar el comportamiento de combos en el código vigente.
- No filtrar la respuesta del Desafío Diario.
- No inventar resultados de un personaje y presentarlos como reales.
- Diferenciar claramente una escena dramatizada de una captura real si puede haber confusión.

## 8. Checklist de aprobación

### Narrativa
- [ ] El conflicto se entiende sin contexto excesivo.
- [ ] Las reacciones corresponden a la personalidad de cada uno.
- [ ] El remate tiene timing y claridad.
- [ ] La historia no contradice capítulos anteriores.
- [ ] Ingredora aparece de forma orgánica, si aparece.

### Visual
- [ ] Los modelos coinciden con los diseños maestros.
- [ ] Vestuario, pelo, proporciones y colores son consistentes.
- [ ] Las expresiones son legibles en móvil.
- [ ] Los fondos respetan continuidad espacial.
- [ ] No hay deformaciones ni errores de capas.

### Producto y audio
- [ ] Las mecánicas de Ingredora son correctas.
- [ ] No se revela la respuesta del Desafío Diario.
- [ ] Los textos de interfaz son legibles y exactos.
- [ ] Diálogo, voz, efectos y subtítulos están sincronizados.
- [ ] Música y recursos tienen derechos de uso adecuados.

### Publicación
- [ ] Video vertical 9:16.
- [ ] Copy y CTA revisados.
- [ ] Portada/thumbnail coherente con la serie.
- [ ] Se incluye el episodio en el registro de continuidad.
- [ ] La aprobación y publicación siguen siendo procesos separados.

## 9. Presupuesto y herramientas

Mantener el principio operativo del Content Studio: presupuesto permanente de USD 0. No incorporar servicios, APIs, voces, música, assets o renderizados pagos. Antes de activar un workflow o proveedor externo, verificar límites gratuitos, condiciones de uso y licencias; detenerse si existe riesgo de cargos.

## 10. Registro de continuidad por episodio

Al cerrar cada capítulo, añadir una entrada con:
- ID / título / fecha.
- Personajes presentes.
- Resumen de acontecimientos.
- Nuevos datos canónicos.
- Running gags introducidos.
- Cambios en relaciones.
- Props o escenarios nuevos.
- Historias abiertas para retomar.


## 11. Actualización del canon después de aprobar un capítulo

Al aprobar una historia o render, no alcanza con guardar el MP4. Actualizar los documentos de referencia cuando el capítulo establezca algo que deba persistir:

- Cambio de relación, rasgo, profesión, historia personal o dato biográfico: actualizar `02-personajes.md` o `01-biblia-de-la-serie.md`.
- Cambio de modelo, vestuario, paleta, voz o accesorio permanente: actualizar la ficha del personaje y sus assets maestros, con versión.
- Nueva locación recurrente o cambio de distribución: actualizar `03-direccion-de-arte.md` y el set maestro.
- Nuevo running gag, objeto con historia, promesa, rivalidad, secreto o cliffhanger: actualizar `06-biblia-temporadas-2-a-6.md` y el registro de continuidad.
- Una idea mencionada durante brainstorming no es canon hasta que el usuario la apruebe explícitamente.

Toda actualización debe conservar la versión anterior en el historial de GitHub y señalar brevemente qué cambió.