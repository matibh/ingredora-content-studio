type Caption = { text: string; start: number; end: number };

const paper = "#f5f4ec", ink = "#18251d", muted = "#718075", green = "#276b45", lime = "#d9fa68", dark = "#15251b", card = "#fffefa";

function panel(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string, stroke?: string) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); }
}
function label(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, size: number, color = ink, weight = 700, align: CanvasTextAlign = "left", max?: number) {
  ctx.font = weight + " " + Math.round(size) + "px 'DM Sans', Arial, sans-serif";
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = "middle";
  ctx.fillText(value, x, y, max ?? 1000);
}
function logo(ctx: CanvasRenderingContext2D, y: number, size: number, color = ink) {
  label(ctx, "Ingredora ✓", 270, y, size, color, 900, "center");
}
function packshot(ctx: CanvasRenderingContext2D, image: HTMLImageElement | null, x: number, y: number, maxW: number, maxH: number) {
  if (image?.complete && image.naturalWidth > 0 && image.naturalHeight > 0) {
    const scale = Math.min(maxW / image.naturalWidth, maxH / image.naturalHeight);
    const w = image.naturalWidth * scale, h = image.naturalHeight * scale;
    ctx.save(); ctx.shadowColor = "rgba(24,37,29,.15)"; ctx.shadowBlur = 18; ctx.shadowOffsetY = 8;
    ctx.drawImage(image, x + (maxW - w) / 2, y + (maxH - h) / 2, w, h); ctx.restore();
  } else {
    panel(ctx, x + maxW * .31, y + 15, maxW * .38, maxH - 30, 18, "#f0dfc6", "#d8c4a7");
    label(ctx, "GUAYMALLÉN", x + maxW / 2, y + maxH * .47, 16, "#8e3027", 900, "center");
  }
}
function hero(ctx: CanvasRenderingContext2D, t: number, image: HTMLImageElement | null) {
  const bg = ctx.createLinearGradient(0, 0, 540, 960);
  bg.addColorStop(0, "#fbfaf4"); bg.addColorStop(1, "#e8efe2");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 540, 960);
  for (let i = 0; i < 14; i++) {
    const a = i * Math.PI / 7 + t * .07, r = 235 + Math.sin(t * 1.7 + i) * 8;
    ctx.beginPath(); ctx.arc(270 + Math.cos(a) * r, 450 + Math.sin(a) * r, 2 + i % 3, 0, Math.PI * 2);
    ctx.fillStyle = i % 2 ? "rgba(39,107,69,.13)" : "rgba(217,250,104,.5)"; ctx.fill();
  }
  panel(ctx, 145, 53, 250, 35, 18, "#e4eddc");
  label(ctx, "EL JUEGO DE LOS INGREDIENTES", 270, 70, 9.5, green, 900, "center");
  logo(ctx, 142, 42);
  label(ctx, t < 3.1 ? "LO CONOCÉS DE TODA LA VIDA" : "PERO... ¿SABÉS QUÉ TIENE?", 270, 220, 24, ink, 900, "center", 510);
  panel(ctx, 54, 270, 432, 382, 26, "rgba(255,255,255,.92)", "#dfe7dc");
  ctx.save(); const pulse = 1 + Math.sin(t * 2) * .012; ctx.translate(270, 455); ctx.scale(pulse, pulse); ctx.translate(-270, -455);
  packshot(ctx, image, 76, 294, 388, 332); ctx.restore();
  panel(ctx, 115, 677, 310, 42, 21, "#173d2a");
  label(ctx, "ALFAJOR GUAYMALLÉN", 270, 698, 13, paper, 900, "center");
  label(ctx, "DULCE DE LECHE · 38 g", 270, 750, 10, muted, 800, "center");
  label(ctx, "¿CUÁNTOS INGREDIENTES PODÉS DESCUBRIR?", 270, 791, 10, green, 900, "center", 500);
  label(ctx, "Imagen: Mbulig · Wikimedia Commons · CC BY-SA 4.0", 270, 820, 7.5, muted, 700, "center", 500);
}
function header(ctx: CanvasRenderingContext2D) {
  label(ctx, "Ingredora ✓", 86, 40, 22, ink, 900, "center");
  label(ctx, "INVITADO", 510, 40, 8, muted, 800, "right");
  ctx.beginPath(); ctx.moveTo(16, 72); ctx.lineTo(524, 72); ctx.strokeStyle = "#e1e6d9"; ctx.stroke();
  panel(ctx, 16, 88, 508, 44, 11, "#e8ecdf");
  panel(ctx, 188, 92, 164, 36, 8, card);
  label(ctx, "DESAFÍO DIARIO", 100, 110, 8, muted, 900, "center");
  label(ctx, "MODO PRÁCTICA", 270, 110, 9, ink, 900, "center");
  label(ctx, "RANKING", 440, 110, 8, muted, 900, "center");
}
function gameplay(ctx: CanvasRenderingContext2D, t: number, image: HTMLImageElement | null) {
  ctx.fillStyle = paper; ctx.fillRect(0, 0, 540, 960); header(ctx);
  label(ctx, "PRODUCTO 1/10", 270, 158, 9, muted, 900, "center");
  panel(ctx, 16, 181, 508, 178, 16, card, "#e1e6d9");
  panel(ctx, 16, 181, 176, 178, 16, "#eef1e7");
  packshot(ctx, image, 25, 194, 158, 150);
  label(ctx, "PRODUCTO REAL", 211, 223, 8, muted, 800);
  label(ctx, "Alfajor Guaymallén", 211, 260, 18, ink, 900, "left", 300);
  label(ctx, "Dulce de leche · 38 g", 211, 290, 10, muted, 600);
  label(ctx, "ARGENTINA", 211, 331, 8, green, 900);
  label(ctx, "Nombrá los ingredientes", 17, 405, 19, ink, 900);
  panel(ctx, 16, 428, 508, 82, 12, card, "#82927f");
  label(ctx, "Escribí un ingrediente...", 34, 468, 14, "#9aa195", 600);
  if (Math.floor(t * 2) % 2 === 0) { ctx.fillStyle = green; ctx.fillRect(242, 451, 2, 30); }
  const elapsed = Math.max(0, Math.min(30, (t - 7.0) * (30 / 3.5)));
  const remaining = Math.max(0, Math.ceil(30 - elapsed));
  ctx.beginPath(); ctx.arc(64, 583, 31, 0, Math.PI * 2); ctx.fillStyle = "#e2eade"; ctx.fill();
  ctx.beginPath(); ctx.arc(64, 583, 26, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * remaining / 30);
  ctx.strokeStyle = remaining <= 8 ? "#b94d43" : green; ctx.lineWidth = 5; ctx.stroke();
  label(ctx, String(remaining), 64, 584, 18, ink, 900, "center");
  label(ctx, "TIEMPO RESTANTE", 111, 570, 9, muted, 900);
  label(ctx, "30 SEGUNDOS POR PRODUCTO", 111, 594, 11, green, 900);
  panel(ctx, 16, 654, 508, 88, 14, "#e8efe2");
  label(ctx, "ENTRENÁ. PROBÁ. DESCUBRÍ.", 270, 686, 15, green, 900, "center");
  label(ctx, "Una práctica para conocer mejor lo que comés.", 270, 714, 9, muted, 600, "center", 470);
  label(ctx, "SIN REVELAR LAS RESPUESTAS", 270, 790, 8, muted, 800, "center");
}
function practiceBridge(ctx: CanvasRenderingContext2D, t: number) {
  const bg = ctx.createLinearGradient(0, 0, 540, 960);
  bg.addColorStop(0, "#173d2a"); bg.addColorStop(1, "#0d2118");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 540, 960);
  for (let i = 0; i < 28; i++) {
    const x = (i * 83 + 31) % 540, y = (i * 127 + 65) % 960;
    ctx.beginPath(); ctx.arc(x, y, 2 + i % 3, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(217,250,104," + (.18 + .24 * (.5 + .5 * Math.sin(t * 2 + i))).toFixed(3) + ")"; ctx.fill();
  }
  logo(ctx, 180, 46, paper);
  panel(ctx, 150, 258, 240, 38, 19, "rgba(217,250,104,.16)", "rgba(217,250,104,.55)");
  label(ctx, "MODO PRÁCTICA", 270, 277, 12, lime, 900, "center");
  label(ctx, "ENTRENÁ Y", 270, 385, 40, "#fffdf7", 900, "center");
  label(ctx, "DESCUBRÍ", 270, 438, 43, lime, 900, "center");
  label(ctx, "INGREDIENTES", 270, 491, 39, "#fffdf7", 900, "center");
  panel(ctx, 66, 566, 408, 104, 20, "rgba(255,255,255,.09)", "rgba(255,255,255,.16)");
  label(ctx, "PREPARATE PARA LOS", 270, 600, 12, "#cbd8cc", 800, "center");
  label(ctx, "DESAFÍOS DIARIOS", 270, 636, 24, "#fffdf7", 900, "center");
  label(ctx, "Productos reales. Una nueva oportunidad para mejorar.", 270, 741, 10, "#bdcfbf", 600, "center", 490);
}
function daily(ctx: CanvasRenderingContext2D, t: number) {
  ctx.fillStyle = paper; ctx.fillRect(0, 0, 540, 960);
  for (let i = 0; i < 18; i++) {
    const a = i * Math.PI / 9 + t * .12, r = 205 + Math.sin(t + i) * 7;
    ctx.beginPath(); ctx.arc(270 + Math.cos(a) * r, 392 + Math.sin(a) * r, 2 + i % 3, 0, Math.PI * 2);
    ctx.fillStyle = i % 2 ? "rgba(39,107,69,.13)" : "rgba(217,250,104,.6)"; ctx.fill();
  }
  logo(ctx, 110, 43);
  label(ctx, "DESAFÍO DIARIO", 270, 205, 25, green, 900, "center");
  label(ctx, "UNA SORPRESA NUEVA CADA DÍA", 270, 249, 11, muted, 900, "center");
  panel(ctx, 164, 303, 212, 194, 24, "#e8efe2", "#d7e4d2");
  panel(ctx, 190, 284, 160, 32, 10, "#dce8d5");
  ctx.beginPath(); ctx.moveTo(270, 314); ctx.lineTo(270, 481); ctx.strokeStyle = "#c9d8c5"; ctx.lineWidth = 5; ctx.stroke();
  label(ctx, "?", 270, 410, 95, green, 900, "center");
  label(ctx, "EL MISMO PRODUCTO", 270, 553, 17, ink, 900, "center");
  label(ctx, "PARA TODOS", 270, 583, 17, ink, 900, "center");
  label(ctx, "Todos los días, un desafío sorpresa.", 270, 640, 11, muted, 600, "center");
  ctx.save(); ctx.shadowColor = "rgba(217,250,104,.9)"; ctx.shadowBlur = 10 + (.5 + .5 * Math.sin(t * 5)) * 14;
  panel(ctx, 73, 710, 394, 72, 18, lime); ctx.restore();
  label(ctx, "JUGÁ EN INGREDORA.COM", 270, 746, 19, ink, 900, "center");
  label(ctx, "DESCUBRÍ LOS INGREDIENTES.", 270, 835, 10, green, 900, "center");
}
function captions(ctx: CanvasRenderingContext2D, t: number, items: Caption[]) {
  const cue = items.find(item => t >= item.start && t <= item.end);
  if (!cue) return;
  const words = cue.text.trim().split(/\s+/);
  ctx.save();
  let size = 26, rows: string[] = [];
  while (size >= 19 && rows.length === 0) {
    ctx.font = "900 " + size + "px 'DM Sans', Arial, sans-serif";
    if (ctx.measureText(cue.text).width <= 492) { rows = [cue.text]; break; }
    let best: { lines: string[]; balance: number } | null = null;
    for (let i = 1; i < words.length; i++) {
      const a = words.slice(0, i).join(" "), b = words.slice(i).join(" ");
      const aw = ctx.measureText(a).width, bw = ctx.measureText(b).width;
      if (Math.max(aw, bw) <= 492) {
        const balance = Math.abs(aw - bw);
        if (!best || balance < best.balance) best = { lines: [a, b], balance };
      }
    }
    if (best) rows = best.lines; else size--;
  }
  if (!rows.length) { rows = [cue.text]; size = 19; }
  const lh = size * 1.2, center = 878, h = rows.length * lh + 22;
  panel(ctx, 17, center - h / 2, 506, h, 12, "rgba(10,20,14,.88)");
  ctx.font = "900 " + size + "px 'DM Sans', Arial, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#fff";
  rows.forEach((row, i) => ctx.fillText(row, 270, center + (i - (rows.length - 1) / 2) * lh, 480));
  ctx.restore();
}
export function drawGuaymallenProductPromoOverlay(ctx: CanvasRenderingContext2D, time: number, width: number, height: number, image: HTMLImageElement | null, words: Caption[] = []) {
  ctx.save(); ctx.scale(width / 540, height / 960);
  if (time < 7.0) hero(ctx, time, image);
  else if (time < 10.5) gameplay(ctx, time, image);
  else if (time < 16.4) practiceBridge(ctx, time);
  else daily(ctx, time);
  captions(ctx, time, words);
  ctx.restore();
}
