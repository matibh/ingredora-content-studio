# Ingredora — Así se juega

**Estado:** nueva edición de 35 segundos; render automático pendiente y revisión audiovisual posterior.  
**Paquete:** `ingredora-gameplay-promo-v1` · **Formato:** 9:16 · 720 × 1280 · 30 FPS · 35 segundos.  
**Motor:** renderer vigente de Three.js + Mediabunny.

## Objetivo

Presentar la marca con una apertura breve y pasar inmediatamente a la jugabilidad. La promo prioriza Practice, y reserva un segmento corto para explicar que Daily tiene un desafío compartido con bonos de tiempo por tier.

## Guion visual

| Tiempo | Contenido |
|---|---|
| 0–8.1 s | Logo Ingredora y packshot oficial Nutella Argentina 350 g. Locución de presentación continua; sin pausa vacía. |
| 8.1–22.1 s | Practice, producto 1/10, temporizador visual acelerado de 30 a 0, ingredientes correctos e incorrectos, feedback, combo y puntaje. |
| 22.1–26.1 s | Resultado: 4 de 7 ingredientes, 500 puntos. |
| 26.1–31.1 s | Daily: mismo desafío para todos, 15 segundos base, un intento oficial y cuadro de bonos por tier. |
| 31.1–35 s | Logo y CTA: “Jugá en Ingredora.com”, con partículas y destellos. |

Se eliminó el tramo que antes quedaba sin acción entre 0:08 y 0:15. El juego real mantiene 30 segundos por producto en Practice; el montaje comprime el temporizador para explicar la experiencia en menos tiempo.

## Reglas del juego representadas

- Practice: 10 productos aleatorios, 30 segundos por producto.
- Cada ingrediente correcto suma 100 puntos; los aciertos consecutivos suman 50 puntos adicionales de combo.
- Las respuestas incorrectas cortan la racha.
- Se puede saltar el producto o detener Practice.
- **Practice no recibe segundos extra por tier.**
- Daily arranca con 15 segundos. En los Daily que tienen habilitado `time_rewards_enabled`, cada ingrediente canónico correcto puede otorgar su bono una sola vez:
  - T1: +3 segundos.
  - T2: +5 segundos.
  - T3: +6 segundos.
  - T4: +8 segundos.
  - T5: +10 segundos.
- El tiempo y las recompensas son calculados y persistidos por el servidor. La promo usa una visualización explicativa de los tiers; no crea una sesión Daily ni otorga recompensas reales.

## Fuente de la configuración de tiers

La tabla de valores está documentada en la rama `feature/daily-tier-pilot-20261210` del repositorio `matibh/whats-inside`, documento `docs/DAILY_TIER_PILOT_2026-12-10.md` y migración `supabase/migrations/20261210172151_daily_tier_pilot_and_30_second_practice.sql`.

La migración define los valores exactos, el mapa de ingredientes canónicos por producto, el flag por desafío y la validación server-side. Los bonos se aplican solamente cuando el desafío Daily tiene `time_rewards_enabled=true`; no hay que presentar el bonus como universal para todo Daily. La migración registra un máximo teórico de 107 segundos extra para el piloto de Mayonesa Natura, pero ese máximo depende de los ingredientes asignados a ese producto.

## Locución y subtítulos

La locución argentina femenina se genera con `es-AR-ElenaNeural` mediante Edge TTS, con eSpeak NG como alternativa local sin costo. El generador alinea cada frase y su subtítulo al tiempo exacto.

Los subtítulos son más grandes (objetivo 28 px en el lienzo base), blancos, en negrita y con contorno negro grueso. No llevan caja, banda ni fondo de color y se mantienen en un máximo de dos líneas.

## Música y cierre

La banda sonora conserva 140 BPM, progresión, melodía, notas y patrón rítmico; mantiene los timbres mejorados de metales, teclas eléctricas, bajo y batería. El CTA usa partículas animadas, destellos y brillo pulsante.

## Producto y datos de demostración

La imagen principal es el packshot oficial argentino de Nutella 350 g, reservado para Practice. El render es una simulación visual: no consulta Supabase, no inicia partidas ni registra respuestas o resultados reales.

## Validación

El workflow de GitHub Actions vuelve a generar voz, subtítulos, render WebM y MP4; comprueba una duración final cercana a 35 segundos. El PR continúa en borrador y sin merge ni despliegue. La salida nueva queda pendiente de revisión visual y auditiva.
