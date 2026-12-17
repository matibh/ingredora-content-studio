# Ingredora Content Studio

## 📘 Guía principal: cómo producir videos

**[Abrir la Guía Maestra de Producción de Video](docs/GUIA_MAESTRA_PRODUCCION_VIDEO.md)**

Incluye el flujo completo desde la idea hasta el MP4 aprobado, storyboard, paquetes versionados, Three.js para publicidad 3D y para la continuidad 3D de Entre Partidas, más una ruta PixiJS 2D experimental e independiente, audio/subtítulos, control de calidad, metadatos y aprobación.

**[Estándar de producción y registro de promos de Ingredora](docs/PRODUCCION_Y_METADATA_DE_VIDEOS.md)**

Documento operativo para replicar las promos, con la auditoría de la primera promo de gameplay, pipeline real, tiempos, metadatos, hallazgos y plantilla obligatoria para los próximos videos. Cada nuevo MP4 debe acompañarse de su TXT de metadatos y de su ficha en ese registro.

---

## Series originales

**[Biblia de la sitcom 2D — Entre Partidas](docs/serie-entre-partidas/README.md)**

Documentación central y fuente de continuidad: premisa, protagonistas, paletas HEX, vestuario, casting de voces, locaciones maestras, consistencia visual y protocolo obligatorio para cada capítulo. Antes de escribir o renderizar un episodio, consultar la última versión de esta biblia y de sus documentos enlazados.

---

## Operación del estudio: producción desde ChatGPT

Ingredora Content Studio combina la preparación creativa desde ChatGPT con la ejecución y revisión en la aplicación. El usuario no tiene que completar briefs, prompts ni storyboards manualmente dentro de la web.

- La dirección creativa, guiones, storyboards, escenas, assets, audio, subtítulos y metadatos se preparan desde la conversación y se entregan como paquetes versionados.
- Entre Partidas T1 se produjo mediante una ruta Three.js específica: rigs cúbicos, escenarios por capítulo, Chromium/Playwright/WebGL para renderizar WebM y FFmpeg para finalizar MP4 H.264/AAC. T2 debe conservar esa estética y ese flujo.
- PixiJS está integrado como una ruta 2D experimental separada en main; no fue el motor de los capítulos producidos de T1 ni debe usarse como destino de T2E1.
- El render base genera WebM. La conversión a MP4 es un paso adicional y conserva el WebM original.
- Supabase se utiliza para persistir datos y recursos; no es el motor de render.
- GitHub mantiene el código y la documentación. La carpeta `Contenido a subir` es el destino acordado para los archivos aprobados.
- La aprobación es manual y requiere la contraseña en la aplicación. No se guardan secretos en el frontend ni se comparten por chat.
- La función de aprobación actual sube el MP4 y verifica la existencia del TXT asociado; comprobar su implementación antes de asumir que también sube el TXT.
- No hay publicación automática en redes sociales. Aprobar y subir a GitHub no equivale a publicar.

### Manifiesto de producciones

El manifiesto `public/studio/productions.json` conecta las producciones preparadas con la aplicación de exhibición. El esquema inicial es `schemaVersion: 1`. Cada elemento incluye `id`, `title` y `status` (`planned`, `rendering` o `ready`). Para que aparezca como video listo debe tener `status: "ready"` y una URL `videoUrl` reproducible. Los campos opcionales incluyen `description`, `posterUrl`, `durationSeconds`, `aspectRatio`, `language`, `platforms`, `version`, `createdAt` y `caption`.

Si la documentación y el comportamiento del código difieren, manda el código vigente: actualizar la guía en el mismo cambio.

## Biblioteca de videos y publicación

La biblioteca central se alimenta desde `public/studio/productions.json`. Los MP4 finales aprobados se guardan en `Contenido a subir/` y cada registro apunta al archivo reproducible. En la sección **Series originales → Capítulos** hay nueve fichas para *Entre Partidas*: se puede seleccionar el capítulo y cargar un MP4 final, con autorización, para que el archivo quede vinculado a su número y aparezca en el reproductor.

Los cinco MP4 históricos que ya estaban en el repositorio (Nutella, Cindor, Coca-Cola, Oreo y Operación Etiqueta) se muestran como entregas terminadas. Los renders que existan únicamente en IndexedDB del navegador no se pueden reconstruir desde el servidor: deben subirse o renderizarse de nuevo para formar parte de la biblioteca central.

Desde el reproductor, **Distribución** permite descargar el MP4, copiar el copy y abrir YouTube Studio, Instagram, Meta Business Suite, TikTok o X. La confirmación de publicación sigue siendo manual en cada plataforma; abrir sus sitios no publica contenido por sí mismo. No se guardan contraseñas ni tokens sociales en el navegador.
