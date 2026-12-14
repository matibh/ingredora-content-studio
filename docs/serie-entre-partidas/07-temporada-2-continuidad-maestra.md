# Entre Partidas — Temporada 2: continuidad maestra

**Estado:** referencia de producción guardada el 12 de diciembre de 2026.  
**Autoridad:** decisiones visuales expresamente aprobadas por el usuario y estado técnico comprobado del capítulo 1.  
**Regla:** usar esta guía antes de producir cualquier capítulo nuevo de la temporada 2. Si una idea nueva contradice un elemento visual aprobado, mantener el elemento aprobado salvo nueva instrucción del usuario.

## 1. Set maestro aprobado

### Exterior del edificio
- La toma nocturna del edificio y su entorno queda guardada como opening reutilizable de temporada 2.
- Conservar fachada, escala, encuadre, perspectiva, edificios vecinos, calle, vereda, iluminación y luna/cielo nocturno tal como quedaron en el render aprobado.
- Las marcas de los carriles de la calle deben leerse horizontalmente, de izquierda a derecha en el encuadre. No volver al trazado vertical anterior.
- El farol de calle forma parte del exterior y su apagado durante el corte de luz fue un efecto puntual del capítulo 1. En escenas normales puede permanecer encendido como corresponda a la noche.

### Departamento
- El departamento del capítulo 1 queda como set interior maestro de temporada 2.
- Reutilizar la misma distribución, pared, ventana, cortinas, piso embaldosado, alfombra, mesa, sillas, cocina, mobiliario, utilería y escala.
- **Estado normal:** luces encendidas, incluidas las dos lámparas colgantes y la iluminación general del ambiente.
- El apagón del capítulo 1 es una excepción de la historia; no debe convertirse en el aspecto habitual del departamento.
- La franja/panel marrón horizontal que aparecía justo arriba de las lámparas fue identificada como un panel del techo y quedó removida del encuadre de forma permanente. No volver a mostrarla ni recrearla.
- El estante flotante y los libros retirados para este episodio tampoco deben reaparecer en la composición de referencia sin una nueva indicación.

### Regla principal de reutilización
No reconstruir, sustituir ni rediseñar el edificio ni el departamento para nuevos episodios. Reutilizar los mismos objetos/funciones del set maestro y cambiar únicamente cámara, iluminación, utilería narrativa o estado de la escena cuando el guion lo necesite.

## 2. Capítulo 1 — «Se cortó todo»

**Premisa del episodio:** el grupo se queda sin electricidad, internet y batería. En el departamento improvisan un juego casero con productos de la alacena: tienen que descubrir ingredientes y luego revisar el paquete. No es una partida oficial de la app ni se muestra puntaje oficial del juego.

### Elenco del episodio
- Bruno
- Martina
- Tomás
- Valentina
- Ernesto
- Mora

Mora trabaja en Ingredora. Durante la noche se le ocurre una idea relacionada con Ingredora y deja planteado que al día siguiente les contará algo mejor que un generador eléctrico. Este cierre funciona como puente narrativo para el siguiente episodio.

### Continuidad narrativa ya conversada
- Mora puede avanzar hacia la propuesta de sumar al grupo como creadores de contenido de Ingredora.
- La propuesta contempla merchandising de la marca (por ejemplo, gorras y remeras).
- Estos puntos son una dirección narrativa conversada, no una obligación de guion cerrado: confirmar el desarrollo al escribir los próximos capítulos.
- También se conversaron como ideas futuras un evento/competencia en vivo de Ingredora y una posible mudanza. Mantenerlas como ideas abiertas hasta que se aprueben sus guiones.

### Remates y diálogos que deben conservarse en la versión de audio del capítulo 1
- Bruno abre con: «Hoy les gano a todos. Cuando vuelva la luz, quiero que quede registrado.»
- Mora describe el juego casero: agarrar un producto, adivinar ingredientes y después dar vuelta el paquete.
- El juego improvisado no lleva puntaje oficial ni aplicación.
- Se conserva el remate de Bruno: «¡Volvió la luz! ¡Mi teléfono sigue muerto!»
- Respuesta de Martina: «Por lo menos uno de los dos descansó.»
- La línea de Ernesto «Eso no figura en ningún paquete.» se mantiene. La frase larga anterior sobre la letra chica fue retirada.

## 3. Producción audiovisual y assets

- Motor de la serie: Three.js, con rigs de personajes cúbicos/low-poly propios.
- Formato de episodio: vertical 9:16, 720×1280, 24 FPS según el protocolo vigente del proyecto.
- Exportación: MP4 directo. No generar WebM como paso intermedio.
- Audio: voces generadas con Edge TTS; música original de apertura reutilizada del capítulo 4 de la temporada 1; risas y outro reutilizadas desde los assets existentes de la serie.
- El script principal de generación de audio del episodio es `scripts/generate-entre-partidas-blackout-audio.py`.
- El set interior reutiliza `createDinnerRoom` de `src/engine/entrePartidasDinner.ts`; la lógica de apagón, visibilidad, cámara y luces está en `src/engine/entrePartidasBlackout.ts`.
- La voz de Mora documentada en el script de este episodio estaba marcada como casting provisional pendiente de escucha; no considerarla una aprobación definitiva de casting para el resto de la temporada.
- Mantener el presupuesto de producción en USD 0 y no agregar APIs o servicios pagos sin autorización expresa.

## 4. Fuente técnica y render aprobado

- Repositorio: `matibh/ingredora-content-studio`
- Rama donde está el trabajo de temporada 2: `feature/entre-partidas-t2e01-se-corto-todo`
- Commit de código aprobado para el set y la corrección final del panel: `fd209874adff875d4f7d789522b59a1dba4ed504`
- Archivos principales:
  - `src/engine/entrePartidasDinner.ts`
  - `src/engine/entrePartidasBlackout.ts`
  - `scripts/generate-entre-partidas-blackout-audio.py`
  - `docs/entre-partidas/temporada-2-set-y-opening-preservados.md`
- Render MP4 exitoso: [GitHub Actions run #48961114266](https://github.com/matibh/ingredora-content-studio/actions/runs/48961114266)
- Artefacto MP4 del run: `ingredora-entre-partidas-t2e01-se-corto-todo-mp4`, ID `16612975228`.
- Artefacto de audio/revisión: `ingredora-entre-partidas-t2e01-audio-review`, ID `16612705713`.

**Nota sobre artefactos:** los archivos de código y documentos de esta rama son la referencia persistente. Los artefactos de GitHub Actions están sujetos a la retención configurada en GitHub y pueden vencer; no depender de ellos como única copia de la escenografía. El código fuente es lo que permite volver a renderizarla.

## 5. Reglas para abrir un nuevo episodio

1. Leer esta guía, la biblia de la serie y el registro visual canónico.
2. Reutilizar los mismos rigs de Bruno, Martina, Tomás, Valentina, Ernesto y Mora, sin cambiar rasgos, escala o vestuario aprobados.
3. Partir del edificio nocturno y del departamento con luces encendidas ya aprobados.
4. Mantener eliminada la franja marrón del techo.
5. No convertir el juego casero del capítulo 1 en gameplay oficial de la aplicación.
6. Preparar guion, storyboard y cobertura de cámara antes de renderizar.
7. Renderizar directamente a MP4; no generar WebM.
8. Verificar fotogramas del exterior y del departamento, además de escenas con diálogo, antes de aprobar el capítulo.
9. Trabajar en una rama dedicada. No modificar ni fusionar a `main` sin autorización explícita.

## 6. Documentos relacionados

- [Set y opening de temporada 2 preservados](../entre-partidas/temporada-2-set-y-opening-preservados.md)
- [Biblia de la serie](./01-biblia-de-la-serie.md)
- [Personajes](./02-personajes.md)
- [Continuidad y producción](./04-continuidad-y-produccion.md)
- [Registro visual canónico](./06-registro-visual-canonico.md)

## 7. Capítulo 4 — «El evento» · revisión aplicada

**Estado:** versión revisada del guion y la puesta en escena para T2E4.

- El primer bloque muestra a una persona del público que ganó una ronda anterior y recibe una gorra y una campera oficiales de Ingredora. Los protagonistas no son presentados como ganadores ni reciben un trofeo.
- Después del premio, la historia retoma al equipo y salta directamente a la intervención de Ernesto: «Disculpen, ¿el descanso también es en vivo?». Se elimina la secuencia de presentación y juego de la concursante.
- El diálogo de Mora queda corregido a «Todavía ni empezamos, ¿ya tenés hambre?».
- El cierre usa «¡Todos al centro para la foto!» y bromas sobre la posición para la foto y el catering; no se habla de «foto de ganadores» ni de trofeos.
- Martina debe estar visible. Martina y Valentina llevan musculosas sin mangas con hombros y brazos superiores descubiertos, sin modificar sus rostros ni peinados canónicos.
- El antiguo extra con remera celeste a la derecha del escenario se elimina. El público nuevo combina mujeres, hombres y niños, con diferencias de altura, ropa, peinados y tonos de piel, además de movimientos idle y aplausos.
- El escenario se enriquece con truss, luces, pantallas, parlantes y escalones. El departamento y el edificio aprobados de T2E01 no se modifican.
- La cámara corta directamente al personaje que habla. No hace zoom out ni interpola a un plano general entre diálogos.
- Guion y storyboard: [EP-T2E04 — El evento](./episodes/11-el-evento.md).
- Rama de trabajo: \`feature/entre-partidas-t2e04-el-evento\`. No fusionar a \`main\` sin autorización expresa.

## 8. Capítulo 5 — «La mudanza» · nueva locación maestra

**Estado:** guion y locación brutalista revisados; render actualizado pendiente de validación visual.

- Los cinco protagonistas se mudan juntos a un departamento-loft brutalista enorme. Es su casa, no una oficina ni un espacio prestado.
- Arquitectura obligatoria: hormigón visto, columnas y vigas expuestas, techos muy altos, ventanales enormes, piso continuo de concreto y amplias zonas vacías alrededor del mobiliario. No llenar el espacio ni reducirlo a un living convencional.
- Colores saturados y alegres en sofá, almohadones, plantas, arcade y detalles de utilería, siempre respetando el hormigón como protagonista visual.
- El living con sofá amplio es el escenario recurrente para charlas de los cinco. El arcade de Ingredora queda como elemento permanente del living y puede usarse tanto de adorno como para nuevas historias.
- Una habitación completa pasa a ser el estudio de grabación de Ingredora. Mora aporta merchandising, cartel luminoso, luces, micrófonos, cámara, soportes y elementos de decoración/equipamiento para ese estudio.
- La marca fuerte queda concentrada en el estudio; el resto del loft se siente como una casa habitada, no como un local comercial.
- Zonas reutilizables: living, arcade, cocina/comedor, estudio vidriado, pasillos/habitaciones y balcón/terraza.
- La casa empieza relativamente vacía y puede incorporar muebles, recuerdos y decoración a medida que avanza la temporada, sin perder la escala brutalista.
- El departamento anterior sigue preservado como una locación distinta; no modificarlo ni sustituirlo.
- Narrativamente, la mudanza es alegre y el grupo está genuinamente contento. La primera discusión pequeña aparece al final por quién inaugura el arcade; Ernesto empieza a jugar y Valentina remata «Duramos un día».
- Guion y storyboard: [EP-T2E05 — La mudanza](./episodes/12-la-mudanza.md).


### Revisión visual y continuidad de vestuario

- El living no lleva televisor gigante; el sofá mantiene sus almohadones decorativos, pero no el cojín claro independiente de la superficie de asiento.
- El arcade debe quedar completamente despejado, sin la columna frontal que antes lo ocultaba.
- El estudio conserva su cartel y equipamiento, sin el rectángulo negro opaco del frente; la planta interior se coloca un poco más hacia el centro para no atravesar el muro izquierdo.
- La ventana interior muestra cielo celeste soleado; se elimina el panel/cuadro amarillo.
- Las modelos femeninas siguen siempre el diseño aprobado: hombros totalmente descubiertos, sin mangas, sin hombreras y con los brazos desnudos. No agregar mangas cortas, largas ni piezas que cubran los hombros. Esta regla se aplica a Martina, Valentina, Mora y futuras personajes femeninas, salvo cambio explícito de vestuario escrito y aprobado.
- El cierre revisado de T2E5 queda: Ernesto «Muchachos, no peleemos el primer día. Mejor juego yo»; Bruno «¡Ernesto!»; Ernesto «¿Qué? Hay que ser ordenados»; Valentina «Duramos un día».


### Regla general de proporciones de los modelos

- Mantener coherencia de ancho entre torso, pelvis/cadera y piernas: la cadera no puede quedar más angosta que el torso y el conjunto de las dos piernas debe continuar esa misma silueta.
- En especial, las poses sentadas deben tener pelvis y muslos de ancho equivalente al torso. Evitar torso ancho con caderas pequeñas, entrepierna estrecha o piernas desproporcionadamente finas/gruesas.
- Esta proporción debe conservarse en todos los personajes y en futuros rigs reutilizados, no solo en una toma o episodio.

### Pared panorámica del loft T2E5

- Toda la pared posterior se construye como un ventanal panorámico de piso a techo, no como pared de hormigón con ventanas aisladas.
- La vista exterior es un cielo celeste, soleado y abierto: sin skyline, edificios ni filas de ventanas de otros edificios.
- Debe verse un único sol en toda la imagen panorámica. No duplicar el sol en diferentes paneles ni añadir discos luminosos que parezcan otros soles.
- Los montantes del ventanal se mantienen mínimos y finos; el cristal y el cielo deben dominar el fondo.


### Ajuste fino de proporciones y living — revisión T2E5

- Martina y Valentina usan un ancho de referencia de 0.88 para torso, pelvis y conjunto de piernas, igual al ancho corporal de Mora. Mantener hombros y brazos exactamente como están: no estrechar, escalar ni reubicar hombros, brazos o manos.
- Bruno, Tomás y Ernesto usan un ancho de referencia de 0.96 para torso, pelvis y conjunto de piernas. Es una reducción leve y uniforme respecto de la versión anterior; no modificar hombros ni brazos.
- Mora conserva su ancho de torso y falda; las piernas tienen una separación mínima entre sí, sin ensanchar la silueta general.
- El sofá del loft tiene respaldo más bajo y apoyabrazos laterales más delgados. No debe volver a incorporarse la mesa ratona ni objetos sobre ella: el piso delante del sofá queda libre para evitar intersecciones con Valentina y Mora.

## 9. Capítulo 7 — «Ingredora sale a la calle»

**Estado:** episodio producido en una rama de trabajo; pendiente de revisión humana final.

- Mora lleva al equipo desde el loft a una avenida urbana soleada, con edificios de distintas alturas, autos y un colectivo en movimiento; después el grupo instala una dinámica especial en una plaza pública rodeada de edificios, árboles, bancos, senderos y una fuente.
- La actividad con el público es un desafío puntual filmado para el episodio. No se representa como un nuevo modo de la app ni como una partida oficial de Ingredora. Todos usan el mismo producto y las mismas reglas; el paquete aparece genérico y no se inventan ingredientes, puntajes ni porcentajes en pantalla.
- Una participante adulta supera a Bruno y recibe una gorra de Ingredora. El público crece mientras avanza la grabación.
- Mora recibe una invitación de la oficina para que el equipo vaya al día siguiente. Es el puente narrativo al T2E08 y no adelanta todavía el anuncio del Creator Championship.
- Se reutilizan los seis personajes, voces y diseños de temporada 2; la participante es un personaje episódico.
- El guion y storyboard completos están en [EP-T2E07 — Ingredora sale a la calle](./episodes/14-sale-a-la-calle.md).

## 10. Capítulo 8 — «Ingredora Creators Championship»

**Estado:** guion y storyboard revisados; diseño de oficina y continuidad narrativa establecidos en rama dedicada.

- La historia continúa al día siguiente de T2E7: Mora lleva al grupo a conocer la sede de Ingredora.
- El episodio presenta una sede corporativa de seis niveles, con fachada de vidrio y hormigón, remate superior con marca y una entrada central monumental de arco alto, columnas sencillas, puertas dobles verdes y escalones anchos.
- La arquitectura de la sede es geométrica low-poly, con grandes volúmenes y pocos detalles. No convertirla en un castillo medieval recargado.
- La primera línea de Mora («Bueno, llegamos…») comienza directamente con un plano general de los seis protagonistas juntos, de cuerpo entero, y la fachada detrás. No usar primero un plano aislado del edificio mientras ella habla.
- La recepción y la sala de presentaciones tienen techos sólidos y cerrados; nunca debe verse el cielo desde el interior. La recepción incorpora una galería superior sencilla.
- El creador de Ingredora aparece en un cameo breve: hombre adulto con pelo negro bajo una gorra verde con insignia frontal INGREDORA legible, barba blocky con patillas y laterales pintados debajo de las orejas, y camisa azul. Entra caminando al lobby; no pasa a formar parte del elenco fijo.
- El nombre oficial del torneo es **Ingredora Creators Championship**. El cartel principal debe mostrar exactamente «INGREDORA CREATORS CHAMPIONSHIP», en dos líneas, con identidad verde, marfil y dorada.
- La competencia reúne equipos de creadores de contenido de Ingredora. Cada equipo participa con un nombre propio que elige por sí mismo.
- El creador invita a los cinco a formar un equipo, pero les pide que inventen el nombre. Martina propone «Entre Partidas» y los cinco lo acuerdan; el creador solo confirma la inscripción. No debe asignarles el nombre.
- Bruno, Martina, Tomás, Valentina y Ernesto quedan inscriptos como **Entre Partidas**, equipo creado por ellos mismos dentro de la competencia. No son empleados ni representantes de Ingredora.
- El modelo del creador debe mantener torso, pelvis y muslos unidos visualmente; no dejar huecos entre torso y piernas.
- El reglamento completo, los rivales, la estructura de las pruebas y los premios quedan abiertos para desarrollarse en capítulos posteriores.
- Guion y storyboard: [T2E8 — Ingredora Creators Championship](./episodes/15-el-creator-championship.md).
- Rama de trabajo: `feature/entre-partidas-t2e08-creator-championship`. No fusionar a `main` sin autorización expresa.

## 11. Capítulo 9 — «La gran rivalidad» (final de temporada 2)

**Estado:** guion y storyboard preparados; render T2E9 en rama dedicada.

- T2E9 cierra la temporada 2 y continúa la historia del Ingredora Creators Championship presentado en T2E8.
- La nueva locación es el Creator Arena: exterior de sede de campeonato, hall con paneles de equipos y escenario principal interior, techo cerrado y pantalla LED grande.
- La rivalidad principal de la temporada 3 queda establecida entre **Entre Partidas** y **Modo Pro**.
- Modo Pro es un equipo de cinco creadores con indumentaria coordinada azul marino, grafito y cian. Su capitán recurrente es **Damián**: seguro, metódico, competitivo y provocador, pero no un villano ni un tramposo.
- La provocación que origina el conflicto es la derrota de Bruno contra la vecina en el desafío de la plaza de T2E7. Modo Pro la recuerda y la usa para subestimar a Entre Partidas.
- Entre Partidas no debe copiar la disciplina ni el uniforme de Modo Pro. Su fortaleza está en que sus cinco integrantes tienen personalidades distintas y se cubren cuando uno se equivoca.
- El gag de la vecina vuelve como supuesta «palabra clave» que Tomás propone para ayudarse, para desesperación de Bruno.
- El sorteo oficial confirma **Entre Partidas vs Modo Pro** como primer enfrentamiento de la primera ronda de T3.
- T2E9 no muestra la primera prueba ni decide quién es mejor. El campeonato real empieza en T3E1.
- El cierre debe tener un momento genuino de unión del equipo y la placa: **FIN DE TEMPORADA 2 / TEMPORADA 3 · EL CAMPEONATO / CONTINUARÁ…**.
- Guion y storyboard: [T2E9 — La gran rivalidad](./episodes/16-la-gran-rivalidad.md).
- Rama de trabajo: `feature/entre-partidas-t2e09-season2-finale`. No fusionar a `main` sin autorización expresa.

