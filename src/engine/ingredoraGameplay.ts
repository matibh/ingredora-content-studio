type CaptionSegment = { text: string; start: number; end: number };

const C = {
  paper: "#f5f4ec",
  ink: "#18251d",
  muted: "#718075",
  line: "#e1e6d9",
  lime: "#d9fa68",
  green: "#276b45",
  red: "#b94d43",
  card: "#fffefa",
  soft: "#eef0e7",
  dark: "#15251b",
};

const ROUND_ANSWERS = [
  { at: 4.4, text: "azúcar", good: true },
  { at: 9.5, text: "avellanas", good: true },
  { at: 14.3, text: "sal", good: false },
  { at: 20.0, text: "cacao", good: true },
  { at: 24.2, text: "leche", good: true },
] as const;

function summarizeRound(answers: readonly { at: number; text: string; good: boolean }[]) {
  let comboCount = 0;
  let score = 0;
  const found: string[] = [];
  answers.forEach((item) => {
    if (item.good) {
      comboCount += 1;
      score += 100 + (comboCount > 1 ? 50 : 0);
      found.push(item.text);
    } else {
      comboCount = 0;
    }
  });
  return { comboCount, score, found };
}

function rounded(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string, stroke?: string) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
}

function label(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, size: number, color = C.ink, weight = 500, align: CanvasTextAlign = "left", mono = false) {
  ctx.font = `${weight} ${Math.round(size * 1.14)}px ${mono ? "'DM Mono', monospace" : "'DM Sans', Arial, sans-serif"}`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = "middle"; ctx.fillText(value, x, y);
}

function drawLogo(ctx: CanvasRenderingContext2D, centerX: number, y: number, size: number, color = C.ink) {
  ctx.save();
  ctx.font = `900 ${size}px 'DM Sans', Arial, sans-serif`;
  const word = "Ingredora";
  const wordWidth = ctx.measureText(word).width;
  const checkSize = size * .42;
  const totalWidth = wordWidth + size * .2 + checkSize;
  const x = centerX - totalWidth / 2;
  ctx.textAlign = "left"; ctx.textBaseline = "middle";
  ctx.fillStyle = color; ctx.fillText(word, x, y);
  label(ctx, "✓", x + wordWidth + size * .2, y + size * .05, checkSize, C.green, 900);
  ctx.restore();
}

function drawCaption(ctx: CanvasRenderingContext2D, time: number, segments: CaptionSegment[]) {
  const cue = segments.find((item) => time >= item.start && time <= item.end);
  if (!cue) return;

  ctx.save();
  const maxWidth = 468;
  let fontSize = 28;
  let rows: string[] = [];
  const words = cue.text.trim().split(/\s+/);

  // Find a balanced one- or two-line layout that stays inside the safe area.
  while (fontSize >= 18) {
    ctx.font = "900 " + fontSize + "px 'DM Sans', Arial, sans-serif";
    const fullWidth = ctx.measureText(cue.text).width;
    if (fullWidth <= maxWidth) {
      rows = [cue.text];
      break;
    }

    let best: { lines: string[]; width: number; balance: number } | null = null;
    for (let splitAt = 1; splitAt < words.length; splitAt++) {
      const first = words.slice(0, splitAt).join(" ");
      const second = words.slice(splitAt).join(" ");
      const firstWidth = ctx.measureText(first).width;
      const secondWidth = ctx.measureText(second).width;
      const widest = Math.max(firstWidth, secondWidth);
      if (widest <= maxWidth) {
        const balance = Math.abs(firstWidth - secondWidth);
        if (!best || balance < best.balance) {
          best = { lines: [first, second], width: widest, balance };
        }
      }
    }

    if (best) {
      rows = best.lines;
      break;
    }
    fontSize -= 1;
  }

  // Very long future copy still remains bounded: choose the least-wide two-line split.
  if (rows.length === 0) {
    ctx.font = "900 18px 'DM Sans', Arial, sans-serif";
    let best: { lines: string[]; width: number } | null = null;
    for (let splitAt = 1; splitAt < words.length; splitAt++) {
      const lines = [words.slice(0, splitAt).join(" "), words.slice(splitAt).join(" ")];
      const width = Math.max(ctx.measureText(lines[0]).width, ctx.measureText(lines[1]).width);
      if (!best || width < best.width) best = { lines, width };
    }
    rows = best?.lines ?? [cue.text];
    fontSize = 18;
  }

  const lineHeight = fontSize * 1.28;
  const centerY = 842;
  const firstY = centerY - ((rows.length - 1) * lineHeight) / 2;
  ctx.font = "900 " + fontSize + "px 'DM Sans', Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.miterLimit = 2;
  ctx.lineWidth = 8;
  ctx.strokeStyle = "#080b09";
  ctx.fillStyle = "#ffffff";
  rows.forEach((row, index) => {
    const y = firstY + index * lineHeight;
    ctx.strokeText(row, 270, y);
    ctx.fillText(row, 270, y);
  });
  ctx.restore();
}

function drawIntro(ctx: CanvasRenderingContext2D, time: number, productImage: HTMLImageElement | null) {
  const pulse = 1 + Math.sin(time * 1.5) * .012;
  const bg = ctx.createLinearGradient(0, 0, 540, 960);
  bg.addColorStop(0, "#f8f7f0"); bg.addColorStop(1, "#edf2e5");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 540, 960);

  // Soft decorative food-tech shapes stay behind the centered wordmark and product.
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6 + time * .035;
    const radius = 225 + Math.sin(time * .8 + i) * 8;
    ctx.beginPath();
    ctx.arc(270 + Math.cos(angle) * radius, 490 + Math.sin(angle) * radius, 3 + (i % 3), 0, Math.PI * 2);
    ctx.fillStyle = i % 2 ? "rgba(217,250,104,.55)" : "rgba(39,107,69,.13)";
    ctx.fill();
  }

  rounded(ctx, 132, 112, 276, 40, 20, "#e7efd9");
  label(ctx, "EL JUEGO DE LOS INGREDIENTES", 270, 132, 10.5, "#3f7049", 900, "center", true);

  ctx.save(); ctx.translate(270, 226); ctx.scale(pulse, pulse); ctx.translate(-270, -226);
  drawLogo(ctx, 270, 226, 76);
  ctx.restore();

  label(ctx, "¿QUÉ ESTÁS COMIENDO REALMENTE?", 270, 298, 15, C.muted, 800, "center");
  // White product stage gives the actual packshot a clean, legible home.
  rounded(ctx, 126, 344, 288, 356, 24, "rgba(255,255,255,.78)", "#e1e6d9");
  ctx.beginPath(); ctx.ellipse(270, 672, 86, 11, 0, 0, Math.PI * 2); ctx.fillStyle = "rgba(24,37,29,.09)"; ctx.fill();
  if (productImage && productImage.complete && productImage.naturalWidth > 0) {
    const ratio = Math.min(238 / productImage.naturalWidth, 310 / productImage.naturalHeight);
    const w = productImage.naturalWidth * ratio, h = productImage.naturalHeight * ratio;
    ctx.drawImage(productImage, 270 - w / 2, 510 - h / 2, w, h);
  } else {
    // Safe visual fallback in case a source host blocks CORS; never presented as the source photograph.
    rounded(ctx, 194, 398, 152, 245, 32, "#6a351d", "#482313");
    rounded(ctx, 190, 390, 160, 38, 11, "#f4f2ea", "#d8d5ca");
    rounded(ctx, 205, 466, 130, 112, 7, "#fff", "#ddd");
    label(ctx, "nutella", 270, 505, 34, "#d9252b", 900, "center");
    label(ctx, "350 g", 270, 552, 11, C.ink, 900, "center");
  }

  label(ctx, "NUTELLA · FRASCO DE 350 g", 270, 731, 13, C.ink, 900, "center", true);
  label(ctx, "UN PRODUCTO REAL. ¿CUÁNTOS INGREDIENTES RECORDÁS?", 270, 770, 11, C.muted, 800, "center");
}

function drawHeader(ctx: CanvasRenderingContext2D) {
  drawLogo(ctx, 82, 38, 23);
  label(ctx, "INVITADO", 340, 38, 10, C.muted, 800, "center", true);
  rounded(ctx, 379, 24, 83, 28, 14, C.card, C.line);
  label(ctx, "INGRESAR", 420.5, 38, 8.5, C.ink, 900, "center");
  rounded(ctx, 468, 24, 34, 28, 14, C.card, C.line);
  label(ctx, "ES", 485, 38, 9.5, C.ink, 900, "center");
  ctx.beginPath(); ctx.moveTo(15, 69); ctx.lineTo(525, 69); ctx.strokeStyle = C.line; ctx.stroke();
}

function drawTabs(ctx: CanvasRenderingContext2D, active: "MODO PRÁCTICA" | "DESAFÍO DIARIO") {
  rounded(ctx, 15, 83, 510, 47, 12, "#e8ecdf", "#dfe5d7");
  const tabs = [{x:20,w:165,t:"DESAFÍO DIARIO"},{x:190,w:160,t:"MODO PRÁCTICA"},{x:355,w:165,t:"RANKING"}];
  for (const tab of tabs) {
    if (tab.t === active) rounded(ctx, tab.x, 88, tab.w, 37, 9, C.card);
    ctx.save(); ctx.globalAlpha = tab.t !== active ? .34 : 1;
    label(ctx, tab.t, tab.x + tab.w / 2, 106.5, 9.2, tab.t === active ? "#1c3524" : "#53665a", 900, "center");
    ctx.restore();
  }
}

function drawProductCard(ctx: CanvasRenderingContext2D, productImage: HTMLImageElement | null, top: number, height: number) {
  rounded(ctx, 15, top, 510, height, 15, C.card, C.line);
  ctx.save(); ctx.beginPath(); ctx.roundRect(15, top, 178, height, 15); ctx.clip();
  ctx.fillStyle = C.soft; ctx.fillRect(15, top, 178, height); ctx.restore();
  if (productImage && productImage.complete && productImage.naturalWidth > 0) {
    const ratio = Math.min(155 / productImage.naturalWidth, (height - 16) / productImage.naturalHeight);
    const w = productImage.naturalWidth * ratio, h = productImage.naturalHeight * ratio;
    ctx.drawImage(productImage, 104 - w / 2, top + height / 2 - h / 2, w, h);
  } else {
    rounded(ctx, 55, top + 13, 98, height - 25, 20, "#703a20", "#512818");
    rounded(ctx, 51, top + 7, 106, 20, 6, "#f3f1e8", "#d6d1c4");
    label(ctx, "nutella", 104, top + height / 2, 24, "#d9252b", 900, "center");
  }
  label(ctx, "PRODUCTO REAL", 211, top + 37, 7, C.muted, 700, "left", true);
  label(ctx, "Nutella", 211, top + 66, 24, C.ink, 900);
  label(ctx, "Crema de cacao y avellanas · 350 g", 211, top + 91, 8.6, C.muted, 500);
  label(ctx, "ARGENTINA", 211, top + height - 23, 7, C.green, 800, "left", true);
}

function drawTimer(ctx: CanvasRenderingContext2D, elapsed: number, score: number) {
  const safeElapsed = Number.isFinite(elapsed) ? Math.max(0, Math.min(30, elapsed)) : 0;
  const remaining = Math.max(0, Math.min(30, Math.ceil(30 - safeElapsed)));
  const safeScore = Number.isSafeInteger(score) && score >= 0 ? score : 0;
  ctx.beginPath(); ctx.arc(45, 365, 28, 0, Math.PI * 2); ctx.fillStyle = "#e4eadf"; ctx.fill();
  ctx.beginPath(); ctx.arc(45, 365, 25, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * remaining / 30);
  ctx.strokeStyle = remaining <= 7 ? C.red : C.green; ctx.lineWidth = 4; ctx.stroke();
  ctx.beginPath(); ctx.arc(45, 365, 20, 0, Math.PI * 2); ctx.fillStyle = C.paper; ctx.fill();
  label(ctx, String(remaining).padStart(2, "0"), 45, 365, 16, C.ink, 700, "center", true);
  label(ctx, "Tiempo restante", 91, 352, 12, C.ink, 800);
  label(ctx, "Escribí un ingrediente y después una coma", 91, 374, 7.2, C.muted, 500);
  label(ctx, String(safeScore).padStart(3, "0"), 521, 352, 18, C.ink, 700, "right", true);
  label(ctx, "PUNTOS", 521, 374, 6.5, C.muted, 700, "right", true);
}

function drawChip(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, text: string, good: boolean) {
  rounded(ctx, x, y, w, 30, 8, good ? "#e5f0d9" : "#f7e5e2", good ? "#9ac7a0" : "#dfa8a1");
  label(ctx, text, x + 10, y + 15, 12, good ? C.green : "#9b3028", 800);
  label(ctx, good ? "✓" : "×", x + w - 12, y + 15, 13, good ? C.green : "#9b3028", 900, "center");
}

function drawGameplay(ctx: CanvasRenderingContext2D, time: number, productImage: HTMLImageElement | null) {
  ctx.fillStyle = C.paper; ctx.fillRect(0, 0, 540, 960);
  drawHeader(ctx); drawTabs(ctx, "MODO PRÁCTICA");
  const safeTime = Number.isFinite(time) ? time : 15;
  const elapsed = Math.max(0, Math.min(30, (safeTime - 8.1) * (30 / 11)));
  label(ctx, "PRODUCTO 1/10", 270, 151, 10, C.muted, 800, "center", true);
  drawProductCard(ctx, productImage, 166, 145);
  label(ctx, "Nombrá un ingrediente", 15, 419, 19, C.ink, 900);
  rounded(ctx, 15, 436, 510, 75, 12, C.card, C.ink);

  const visible = ROUND_ANSWERS.filter((item) => elapsed >= item.at);
  const summary = summarizeRound(visible);
  const score = summary.score;
  if (visible.length === 0) label(ctx, "azúcar, avellanas, cacao...", 28, 474, 14, "#a4a49a", 500);
  drawTimer(ctx, elapsed, score);
  let x = 27, y = 447;
  visible.forEach((item) => {
    const width = item.text.length * 7.2 + 30;
    if (x + width > 513) { x = 27; y += 34; }
    drawChip(ctx, x, y, width, item.text, item.good); x += width + 7;
  });

  const last = visible[visible.length - 1];
  if (last) {
    const feedback = last.good ? (last.text === "azúcar" ? "¡Correcto! +100 puntos" : last.text === "avellanas" ? "¡Correcto! +150 puntos" : last.text === "cacao" ? "¡Correcto! +100 puntos" : "¡Correcto! +150 puntos") : "No es un ingrediente. Probá otra vez.";
    label(ctx, feedback, 270, 536, 16, last.good ? C.green : C.red, 900, "center");
  }

  label(ctx, "TUS RESPUESTAS", 270, 578, 13, C.muted, 900, "center", true);
  const foundLabels = summary.found;
  if (foundLabels.length === 0) label(ctx, "Todavía no encontraste ingredientes", 270, 611, 12, "#a3a398", 500, "center");
  else {
    let xx = 270 - (foundLabels.length * 88) / 2;
    foundLabels.forEach((item) => { rounded(ctx, xx, 594, 80, 30, 8, "#e5f0d9"); label(ctx, item, xx + 40, 609, 11.5, C.green, 800, "center"); xx += 88; });
  }

  const combo = summary.comboCount;
  rounded(ctx, 350, 674, 175, 50, 12, C.card, C.line);
  label(ctx, "COMBO", 370, 690, 9, C.muted, 800, "left", true);
  label(ctx, "×" + combo, 370, 708, 18, C.green, 900);
  label(ctx, score + " PTS", 505, 700, 14, C.ink, 900, "right");
  rounded(ctx, 15, 674, 322, 50, 12, C.card, C.line);
  label(ctx, "10 PRODUCTOS ALEATORIOS", 176, 699, 11, C.muted, 800, "center", true);

  rounded(ctx, 15, 748, 246, 43, 9, C.card, C.line);
  label(ctx, "SALTAR PRODUCTO →", 138, 769.5, 10, C.muted, 900, "center");
  rounded(ctx, 276, 748, 249, 43, 9, C.card, C.line);
  label(ctx, "DETENER PRÁCTICA", 400.5, 769.5, 10, C.muted, 900, "center");
}

function drawRoundResult(ctx: CanvasRenderingContext2D, time: number) {
  ctx.fillStyle = C.paper; ctx.fillRect(0, 0, 540, 960);
  drawHeader(ctx);
  rounded(ctx, 34, 150, 472, 580, 24, C.card, C.line);
  label(ctx, "RESULTADO DE LA RONDA", 270, 207, 9, C.muted, 800, "center", true);
  label(ctx, "¡Buen trabajo!", 270, 270, 32, C.ink, 900, "center");
  const summary = summarizeRound(ROUND_ANSWERS);
  label(ctx, summary.found.length + " INGREDIENTES DESCUBIERTOS", 270, 340, 11, C.green, 900, "center", true);
  label(ctx, String(summary.score), 270, 440, 82, C.ink, 900, "center");
  label(ctx, "PUNTOS", 270, 493, 10, C.muted, 800, "center", true);
  rounded(ctx, 82, 551, 376, 70, 12, "#e7f0dd");
  label(ctx, summary.found.join("  ·  "), 270, 586, 11, C.green, 900, "center");
  label(ctx, "La próxima ronda te espera.", 270, 674, 11, C.muted, 600, "center");
  if (time > 24) {
    rounded(ctx, 93, 759, 354, 44, 10, C.lime);
    label(ctx, "SEGUÍ DESCUBRIENDO INGREDIENTES", 270, 781, 8.5, C.ink, 900, "center");
  }
}

function drawDailyInfo(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = C.paper; ctx.fillRect(0, 0, 540, 960);
  drawHeader(ctx);
  drawLogo(ctx, 270, 145, 52);
  label(ctx, "UNA SORPRESA NUEVA CADA DÍA", 270, 203, 11, C.muted, 900, "center");
  rounded(ctx, 28, 232, 484, 472, 23, C.card, C.line);

  rounded(ctx, 76, 253, 388, 58, 14, "#e5f0d9");
  label(ctx, "DESAFÍO DIARIO", 270, 282, 21, C.green, 900, "center");

  // A mystery product symbol teases the shared daily challenge without showing gameplay.
  ctx.save();
  ctx.shadowColor = "rgba(39,107,69,.12)";
  ctx.shadowBlur = 18;
  rounded(ctx, 205, 341, 130, 132, 20, "#f0f4e9", "#d7e4d2");
  ctx.restore();
  rounded(ctx, 225, 330, 90, 20, 7, "#dce8d5", "#d7e4d2");
  ctx.beginPath();
  ctx.moveTo(270, 341); ctx.lineTo(270, 473);
  ctx.strokeStyle = "#c9d8c5"; ctx.lineWidth = 5; ctx.stroke();
  label(ctx, "?", 270, 411, 68, C.green, 900, "center");

  label(ctx, "EL MISMO PRODUCTO PARA TODOS", 270, 523, 12, C.ink, 900, "center");
  label(ctx, "15", 270, 594, 40, C.ink, 900, "center");
  label(ctx, "SEGUNDOS INICIALES", 270, 629, 10, C.muted, 900, "center", true);
  rounded(ctx, 60, 665, 420, 54, 12, "#eaf1e3", "#d7e4d2");
  label(ctx, "Cada acierto suma tiempo extra según el nivel", 270, 692, 10, C.green, 900, "center");
  label(ctx, "Tu puntaje también cuenta para el ranking diario.", 270, 755, 10, C.muted, 700, "center");
}

function drawOutro(ctx: CanvasRenderingContext2D, time: number) {
  ctx.fillStyle = C.dark; ctx.fillRect(0, 0, 540, 960);
  for (let i = 0; i < 36; i++) {
    const x = (i * 71 + 23) % 540, y = (i * 113 + 47) % 960;
    const twinkle = .45 + .35 * Math.sin(time * 3 + i * 1.7);
    ctx.beginPath(); ctx.arc(x, y, 1.5 + (i % 3), 0, Math.PI * 2);
    ctx.fillStyle = "rgba(217,250,104," + twinkle.toFixed(3) + ")"; ctx.fill();
  }
  const elapsed = Math.max(0, time - 30.4);
  for (let i = 0; i < 52; i++) {
    const angle = i * 2.399963 + elapsed * .12, progress = (elapsed * .72 + i * .031) % 1;
    const radius = 86 + progress * 178, x = 270 + Math.cos(angle) * radius;
    const y = 577 + Math.sin(angle) * radius * .42 - progress * 42;
    const alpha = Math.max(0, 1 - progress) * .9, size = 1.8 + (i % 4) * .75;
    ctx.save(); ctx.globalAlpha = alpha; ctx.shadowColor = "#d9fa68"; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fillStyle = i % 3 === 0 ? "#ffffff" : "#d9fa68"; ctx.fill(); ctx.restore();
  }
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6 + elapsed * .28, radius = 118 + (i % 3) * 26;
    const x = 270 + Math.cos(angle) * radius, y = 577 + Math.sin(angle) * radius * .38;
    const alpha = .42 + .48 * (.5 + .5 * Math.sin(elapsed * 4 + i));
    ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = "#efffb3"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - 5, y); ctx.lineTo(x + 5, y); ctx.moveTo(x, y - 5); ctx.lineTo(x, y + 5); ctx.stroke(); ctx.restore();
  }
  drawLogo(ctx, 270, 350, 80, "#f5f4ec");
  label(ctx, "¿CREÉS QUE SABÉS LO QUE COMÉS?", 270, 453, 15, "#c6d1c6", 800, "center");
  const pulse = .5 + .5 * Math.sin(elapsed * 4.6);
  ctx.save(); ctx.shadowColor = "rgba(217,250,104,.92)"; ctx.shadowBlur = 14 + pulse * 15;
  rounded(ctx, 88, 535, 364, 86, 20, C.lime); ctx.restore();
  label(ctx, "JUGÁ EN INGREDORA.COM", 270, 578, 20, C.ink, 900, "center");
  label(ctx, "DESCUBRÍ LOS INGREDIENTES.", 270, 682, 13, "#b3c2b6", 800, "center", true);
}

export function drawIngredoraGameplayOverlay(
  ctx: CanvasRenderingContext2D,
  time: number,
  width: number,
  height: number,
  productImage: HTMLImageElement | null,
  captions: CaptionSegment[] = [],
) {
  ctx.save();
  ctx.scale(width / 540, height / 960);
  if (time < 8.1) drawIntro(ctx, time, productImage);
  else if (time < 19.1) drawGameplay(ctx, time, productImage);
  else if (time < 21.8) drawRoundResult(ctx, time);
  else if (time < 30.4) drawDailyInfo(ctx);
  else drawOutro(ctx, time);
  drawCaption(ctx, time, captions);
  ctx.restore();
}
