# Ingredora — Presentación del juego

**Estado:** edición de presentación de 35 segundos; render automático y revisión audiovisual pendientes.  
**Paquete:** `ingredora-gameplay-promo-v1` · **Formato:** 9:16 · 720 × 1280 · 30 FPS · 35 segundos.  
**Motor:** Three.js + Mediabunny.

## Objetivo

Presentar Ingredora y explicar claramente sus tres espacios: **Modo práctica**, **desafío diario** y **ranking**. La pieza muestra el gameplay del Modo práctica. El desafío diario se presenta solo como una sorpresa compartida; no se muestra su gameplay.

## Guion visual

| Tiempo | Contenido |
|---|---|
| 0–8.1 s | Logo de Ingredora y packshot oficial de Nutella Argentina 350 g; apertura con locución continua. |
| 8.1–19.1 s | Gameplay del **Modo práctica**: producto real, temporizador, respuestas correctas/incorrectas, puntos y combo. La navegación muestra Desafío diario, Modo práctica y Ranking. |
| 19.1–21.8 s | Resultado de una ronda de Modo práctica. |
| 21.8–30.4 s | Teaser del **desafío diario**: una sorpresa nueva cada día, el mismo producto para todos; 15 segundos iniciales y tiempo extra por aciertos según el tier. Es una tarjeta explicativa, no gameplay. |
| 30.4–35 s | Logo y CTA “Jugá en Ingredora.com”, con partículas y destellos. |

## Mensaje del juego

- **Modo práctica:** diez productos aleatorios, 30 segundos por producto, puntos por acierto y combos. Se puede saltar un producto o detener la práctica.
- **Desafío diario:** cada día aparece una sorpresa nueva. Todos los usuarios reciben el mismo producto para ese día.
- El desafío diario comienza con **15 segundos**. Cada ingrediente correcto puede sumar tiempo extra según el tier del ingrediente.
- **Ranking:** permite consultar y comparar posiciones entre jugadores.
- El teaser no muestra una partida del desafío diario ni promete que todos los desafíos tengan los bonus habilitados.

## Bonos de tiempo

La configuración piloto verificada en `matibh/whats-inside`, documento `docs/DAILY_TIER_PILOT_2026-12-10.md`, define T1 +3 s, T2 +5 s, T3 +6 s, T4 +8 s y T5 +10 s. Los bonos se aplican solamente cuando el desafío tiene `time_rewards_enabled=true`, y cada ingrediente canónico puede recompensarse una sola vez por sesión. Por ese motivo, esta promo explica el mecanismo sin mostrar cifras fijas ni sugerir que el bono está habilitado en todos los desafíos diarios.

Practice no recibe segundos extra por tier; sus 30 segundos por producto son fijos.

## Locución y subtítulos

La locución argentina femenina se genera con `es-AR-ElenaNeural` mediante Edge TTS, con eSpeak NG como alternativa local sin costo. El generador alinea cada frase y su subtítulo al tiempo exacto.

Los subtítulos son blancos, en negrita, con contorno negro y sin caja. Se centran horizontalmente, se dividen en hasta dos líneas equilibradas y respetan márgenes de seguridad para evitar recortes.

## Música y cierre

La banda sonora conserva 140 BPM y la composición de la versión previa, con metales, teclas eléctricas, bajo y batería. El CTA usa partículas animadas y destellos.

## Producto y datos de demostración

La imagen principal es el packshot oficial argentino de Nutella 350 g. El render es una simulación visual: no consulta Supabase ni inicia partidas o registra resultados reales.

## Validación

El workflow de GitHub Actions genera voz, subtítulos, render WebM y MP4, y comprueba una duración final cercana a 35 segundos. La salida queda pendiente de revisión visual y auditiva humana; el PR continúa en borrador, sin merge ni despliegue.
