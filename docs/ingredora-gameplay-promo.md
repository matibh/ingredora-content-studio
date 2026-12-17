# Ingredora — Presentación del juego

**Estado:** render automático generado el 17 de diciembre de 2026; revisión audiovisual humana pendiente.  
**Paquete:** `ingredora-gameplay-promo-v1` · **Formato:** 9:16 · 720 × 1280 · 30 FPS · 35 segundos.  
**Motor de salida:** Three.js renderer + Canvas 2D preset + Mediabunny.

La ficha técnica completa, los metadatos de publicación, el pipeline reproducible y los hallazgos que deben corregirse están en [Producción de videos de Ingredora — estándar y registro](PRODUCCION_Y_METADATA_DE_VIDEOS.md).

## Objetivo

Presentar Ingredora y explicar claramente sus tres espacios: **Modo práctica**, **desafío diario** y **ranking**. La pieza muestra el gameplay simulado del Modo práctica. El desafío diario se presenta solo como una sorpresa compartida; no se muestra su gameplay.

## Guion visual

| Tiempo | Contenido |
|---|---|
| 0–8.1 s | Logo de Ingredora y packshot de Nutella Argentina 350 g; apertura con locución. |
| 8.1–19.1 s | Mockup del Modo práctica: producto, temporizador, respuestas correctas/incorrectas, puntos y combo. |
| 19.1–21.8 s | Resultado de una ronda simulada del Modo práctica. |
| 21.8–30.4 s | Teaser del desafío diario: una sorpresa nueva cada día, el mismo producto para todos; 15 segundos iniciales y tiempo extra por aciertos según el nivel del ingrediente. Tarjeta explicativa, no gameplay. |
| 30.4–35 s | Logo y CTA «Jugá en Ingredora.com», con partículas y destellos. |

## Mensaje del juego

- **Modo práctica:** diez productos aleatorios, 30 segundos por producto, puntos por acierto y combos. Se puede saltar un producto o detener la práctica.
- **Desafío diario:** cada día aparece una sorpresa nueva. Todos los usuarios reciben el mismo producto para ese día.
- El desafío diario comienza con **15 segundos**. Cada ingrediente correcto puede sumar tiempo extra según el nivel/tier configurado para el ingrediente.
- **Ranking:** permite consultar y comparar posiciones entre jugadores.
- El teaser no muestra una partida del desafío diario ni promete que todos los desafíos tengan los bonus habilitados.
- El gameplay y la pantalla de resultado de esta pieza son una simulación visual: no consultan Supabase ni inician partidas reales.

## Bonos de tiempo

La configuración piloto verificada en `matibh/whats-inside`, documento `docs/DAILY_TIER_PILOT_2026-12-10.md`, define T1 +3 s, T2 +5 s, T3 +6 s, T4 +8 s y T5 +10 s. Los bonos se aplican solamente cuando el desafío tiene `time_rewards_enabled=true`, y cada ingrediente canónico puede recompensarse una sola vez por sesión.

El Modo práctica no recibe segundos extra por tier; sus 30 segundos por producto son fijos.

## Locución, subtítulos y música

La voz generada para esta versión es `es-AR-ElenaNeural` (Microsoft Edge TTS). El generador tiene eSpeak NG como alternativa local sin costo. La música se sintetiza dentro del motor mediante Web Audio, tema `game-show`, a 140 BPM.

Los subtítulos son blancos, en negrita, con contorno negro y sin caja; centrados horizontalmente, hasta dos líneas y con ancho máximo. Los tiempos se guardan en `public/studio/audio/ingredora-gameplay-captions.json`.

## Producto y datos de demostración

La imagen principal es el packshot argentino de Nutella 350 g descargado desde el sitio de Nutella. Mostrar un producto no implica patrocinio ni colaboración con su marca.

## Validación

El workflow de GitHub Actions terminó correctamente el 17 de diciembre de 2026: [run 50084068563](https://github.com/matibh/ingredora-content-studio/actions/runs/50084068563). El render y la conversión a MP4 se ejecutaron sin error y el workflow validó el rango de duración configurado.

La aprobación audiovisual sigue pendiente. La auditoría de código detectó diferencias entre el gameplay y el resultado de puntos, frases de voz solapadas y una entrada de la explicación del desafío diario adelantada respecto de su tarjeta visual. Consultar el documento de producción vinculado arriba antes de reutilizar esta versión como plantilla.
