const COLORS = {
  paper: "#f7f5ef",
  ink: "#20231f",
  muted: "#77796f",
  line: "#deded4",
  lime: "#d7f36a",
  limeEdge: "#b6d24e",
  green: "#2e7049",
  card: "#fffefa",
  soft: "#f0eee5",
  locked: "#9ba99b",
};

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
  fill: string,
  stroke?: string,
  lineWidth = 1,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

function drawText(
  ctx: CanvasRenderingContext2D,
  value: string,
  x: number,
  y: number,
  size: number,
  color = COLORS.ink,
  weight: number | string = 400,
  mono = false,
  align: CanvasTextAlign = "left",
) {
  ctx.font = `${weight} ${Math.round(size * 1.16)}px ${mono ? "'DM Mono', 'DejaVu Sans Mono', monospace" : "'DM Sans', Arial, sans-serif"}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(value, x, y);
}

function drawBrand(ctx: CanvasRenderingContext2D, x = 18, y = 34) {
  ctx.font = "900 22px 'DM Sans', Arial, sans-serif";
  ctx.fillStyle = COLORS.ink;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("Ingredora", x, y);
  const width = ctx.measureText("Ingredora").width;
  drawText(ctx, "✓", x + width + 9, y + 1, 12, "#245d36", 900);
  ctx.save();
  ctx.translate(x + width + 26, y - 8);
  ctx.rotate(0.6);
  ctx.beginPath();
  ctx.ellipse(0, 0, 6, 3.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#276b45";
  ctx.fill();
  ctx.restore();
}

function drawHeader(ctx: CanvasRenderingContext2D) {
  drawBrand(ctx);
  drawText(ctx, "INVITADO", 350, 34, 8, COLORS.muted, 700, true, "center");
  roundedRect(ctx, 385, 23, 66, 23, 12, "rgba(255,255,255,.72)", COLORS.line);
  drawText(ctx, "INGRESAR", 418, 34, 7, COLORS.ink, 900, false, "center");
  roundedRect(ctx, 458, 23, 24, 23, 12, "rgba(255,255,255,.72)", COLORS.line);
  ctx.beginPath();
  ctx.arc(470, 34.5, 6, 0, Math.PI * 2);
  ctx.fillStyle = COLORS.ink;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(473, 31.5, 6, 0, Math.PI * 2);
  ctx.fillStyle = COLORS.paper;
  ctx.fill();
  roundedRect(ctx, 489, 23, 34, 23, 12, "rgba(255,255,255,.72)", COLORS.line);
  drawText(ctx, "EN", 506, 34, 8, COLORS.ink, 900, false, "center");
  ctx.beginPath();
  ctx.moveTo(15, 68);
  ctx.lineTo(525, 68);
  ctx.strokeStyle = COLORS.line;
  ctx.lineWidth = 1;
  ctx.stroke();
}

function drawTabs(ctx: CanvasRenderingContext2D, locked = false) {
  roundedRect(ctx, 15, 82, 510, 50, 12, "#e9ecdf", "#dfe5d7");
  const tabs = [
    { label: "DESAFÍO DIARIO", x: 20, width: 167, active: false },
    { label: "PRÁCTICA", x: 190, width: 162, active: true },
    { label: "RANKINGS", x: 355, width: 165, active: false },
  ];
  for (const tab of tabs) {
    if (tab.active) roundedRect(ctx, tab.x, 87, tab.width, 40, 9, COLORS.card);
    const alpha = locked && !tab.active ? 0.34 : 1;
    ctx.save();
    ctx.globalAlpha = alpha;
    drawText(ctx, tab.label, tab.x + tab.width / 2, 107, 10, tab.active ? "#1c3524" : "#53665a", 900, false, "center");
    ctx.restore();
  }
}

function drawFooter(ctx: CanvasRenderingContext2D) {
  ctx.beginPath();
  ctx.moveTo(15, 908);
  ctx.lineTo(525, 908);
  ctx.strokeStyle = COLORS.line;
  ctx.lineWidth = 1;
  ctx.stroke();
  drawText(ctx, "© INGREDORA", 55, 927, 6.5, COLORS.muted, 400, true, "center");
  drawText(ctx, "PRIVACIDAD · TÉRMINOS · CONTACTO", 270, 927, 6.2, COLORS.muted, 400, true, "center");
  drawText(ctx, "HECHO PARA LOS CURIOSOS.", 487, 927, 6.2, COLORS.muted, 400, true, "center");
}

function drawPracticeMenu(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = COLORS.paper;
  ctx.fillRect(0, 0, 540, 960);
  drawHeader(ctx);

  roundedRect(ctx, 175, 99, 190, 21, 10, "#e9f1dc");
  drawText(ctx, "EL JUEGO DE COMIDA DE 15 SEGUNDOS", 270, 109.5, 6.5, "#3f7049", 500, true, "center");

  ctx.textBaseline = "alphabetic";
  ctx.font = "900 66px 'DM Sans', Arial, sans-serif";
  const prefix = "Ingred";
  const suffix = "ora";
  const prefixWidth = ctx.measureText(prefix).width;
  const suffixWidth = ctx.measureText(suffix).width;
  const startX = (540 - prefixWidth - suffixWidth) / 2;
  ctx.fillStyle = "#17281d";
  ctx.textAlign = "left";
  ctx.fillText(prefix, startX, 215);
  ctx.fillStyle = "#78a62d";
  ctx.fillText(suffix, startX + prefixWidth, 215);

  drawText(ctx, "Un producto real. Quince segundos.", 270, 222, 14, "#69796d", 400, false, "center");
  drawText(ctx, "¿Cuántos ingredientes podés nombrar?", 270, 244, 14, "#69796d", 400, false, "center");

  drawTabs(ctx, false);

  roundedRect(ctx, 15, 347, 510, 225, 20, "rgba(255,255,255,.92)", "#e2e8dc");
  drawText(ctx, "10 productos. Una sesión de práctica.", 35, 386, 18, COLORS.ink, 900);
  drawText(ctx, "Una selección aleatoria de todo el catálogo.", 35, 424, 10.5, COLORS.muted);
  drawText(ctx, "30 segundos por producto. Podés saltar productos", 35, 446, 10.5, COLORS.muted);
  drawText(ctx, "o detenerte cuando quieras.", 35, 468, 10.5, COLORS.muted);
  roundedRect(ctx, 35, 495, 207, 47, 9, COLORS.lime, COLORS.limeEdge);
  drawText(ctx, "EMPEZAR A PRACTICAR", 138.5, 518.5, 9.5, COLORS.ink, 900, false, "center");

  drawFooter(ctx);
}

function drawIllustrativePack(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.fillStyle = "#ded9cf";
  ctx.beginPath();
  ctx.ellipse(x + 66, y + 139, 58, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  roundedRect(ctx, x + 27, y + 3, 78, 20, 5, "#c8bda7", "#b4a78e");
  roundedRect(ctx, x + 25, y + 17, 82, 123, 5, "#e4d1af", "#c7b48f");
  roundedRect(ctx, x + 31, y + 32, 70, 98, 4, "#efe4cf", "#d3c1a0");
  roundedRect(ctx, x + 36, y + 43, 60, 21, 3, "#6b4a2d");
  drawText(ctx, "CACAO", x + 66, y + 53.5, 9, "#fff4dd", 900, false, "center");
  drawText(ctx, "GALLETITAS", x + 66, y + 76, 7, "#6c5235", 900, false, "center");
  drawText(ctx, "DE PRÁCTICA", x + 66, y + 88, 5.2, "#8d7556", 700, true, "center");

  ctx.beginPath();
  ctx.arc(x + 66, y + 111, 15, 0, Math.PI * 2);
  ctx.fillStyle = "#9a6037";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#6e4529";
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + 66, y + 111, 12, 0, Math.PI * 2);
  ctx.fillStyle = "#bc814d";
  ctx.fill();
  ctx.strokeStyle = "#d7a16c";
  ctx.lineWidth = 1;
  ctx.stroke();
  for (const [dx, dy, radius] of [[-5, -5, 2], [4, -6, 2.2], [1, 4, 2], [-5, 7, 1.5], [7, 5, 1.5]] as const) {
    ctx.beginPath();
    ctx.arc(x + 66 + dx, y + 111 + dy, radius, 0, Math.PI * 2);
    ctx.fillStyle = "#6e4027";
    ctx.fill();
  }
  ctx.restore();
}

function drawPracticeRound(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = COLORS.paper;
  ctx.fillRect(0, 0, 540, 960);
  drawHeader(ctx);
  drawTabs(ctx, true);

  drawText(ctx, "PRODUCTO 1/10", 270, 150, 8, COLORS.muted, 700, true, "center");

  roundedRect(ctx, 15, 166, 510, 145, 14, COLORS.card, COLORS.line);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(15, 166, 175, 145, 14);
  ctx.clip();
  ctx.fillStyle = COLORS.soft;
  ctx.fillRect(15, 166, 175, 145);
  ctx.restore();
  drawIllustrativePack(ctx, 60, 171);

  drawText(ctx, "PRODUCTO DE PRÁCTICA", 207, 205, 7, COLORS.muted, 700, true);
  drawText(ctx, "Galletitas de cacao", 207, 231, 17, COLORS.ink, 900);
  drawText(ctx, "Producto ilustrativo para", 207, 255, 9, COLORS.muted);
  drawText(ctx, "mostrar la interfaz.", 207, 271, 9, COLORS.muted);

  ctx.beginPath();
  ctx.arc(45.5, 361.5, 26.5, 0, Math.PI * 2);
  ctx.fillStyle = "#dce6d9";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(45.5, 361.5, 24.5, -Math.PI / 2, Math.PI * 1.5);
  ctx.strokeStyle = COLORS.green;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(45.5, 361.5, 20.5, 0, Math.PI * 2);
  ctx.fillStyle = COLORS.paper;
  ctx.fill();
  drawText(ctx, "30", 45.5, 361.5, 16, COLORS.ink, 700, true, "center");

  drawText(ctx, "Tiempo restante", 90, 350, 13, COLORS.ink, 700);
  drawText(ctx, "Escribí un ingrediente y después una coma", 90, 371, 7.6, COLORS.muted);
  drawText(ctx, "000", 521, 350, 18, COLORS.ink, 700, true, "right");
  drawText(ctx, "PUNTOS", 521, 371, 6.5, COLORS.muted, 700, true, "right");

  drawText(ctx, "Nombrá un ingrediente", 15, 415, 16, COLORS.ink, 900);
  roundedRect(ctx, 15, 429, 510, 64, 11, COLORS.card, COLORS.ink);
  drawText(ctx, "azúcar, leche, aceite...", 26, 461, 9.5, "#a4a49a");
  drawText(ctx, "Separá cada ingrediente con una coma. Podés usar español o inglés.", 17, 509, 7.4, COLORS.muted);

  drawText(ctx, "TUS RESPUESTAS", 270, 548, 7.2, COLORS.muted, 700, true, "center");
  roundedRect(ctx, 15, 584, 249, 43, 8, COLORS.card, COLORS.line);
  drawText(ctx, "SALTAR PRODUCTO  →", 139.5, 605.5, 8, COLORS.muted, 900, false, "center");
  roundedRect(ctx, 276, 584, 249, 43, 8, COLORS.card, COLORS.line);
  drawText(ctx, "DETENER PRÁCTICA", 400.5, 605.5, 8, COLORS.muted, 900, false, "center");
  drawText(ctx, "SIN PAUSAS. SOLO INSTINTO.", 270, 650, 7.1, COLORS.muted, 700, true, "center");

  drawFooter(ctx);
}

function clamp(value: number, min = 0, max = 1) {
  return Math.max(min, Math.min(max, value));
}

function smoothstep(value: number) {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
}

/**
 * Draws a safe, non-interactive visual reproduction of Ingredora's Practice UI.
 * It deliberately contains no catalog records, answer keys, Supabase calls, or official scores.
 */
export function drawIngredoraInterfaceOverlay(
  ctx: CanvasRenderingContext2D,
  time: number,
  width: number,
  height: number,
) {
  ctx.save();
  ctx.scale(width / 540, height / 960);

  const transitionStart = 3.0;
  const transitionDuration = 0.58;
  const transition = smoothstep((time - transitionStart) / transitionDuration);

  if (time < transitionStart) {
    drawPracticeMenu(ctx);
  } else if (time < transitionStart + transitionDuration) {
    drawPracticeMenu(ctx);
    ctx.save();
    ctx.globalAlpha = transition;
    ctx.translate(0, (1 - transition) * 10);
    drawPracticeRound(ctx);
    ctx.restore();
  } else {
    const focus = smoothstep((time - 7.1) / 1.4);
    ctx.translate(270, 480);
    ctx.scale(1 + focus * 0.012, 1 + focus * 0.012);
    ctx.translate(-270, -480);
    drawPracticeRound(ctx);
  }

  ctx.restore();
}
