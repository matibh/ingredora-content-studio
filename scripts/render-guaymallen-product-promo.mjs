import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import path from "node:path";
const baseUrl = process.env.RENDER_BASE_URL || "http://127.0.0.1:5173/ingredora-content-studio/";
const outputPath = process.env.RENDER_WEBM_PATH || "/tmp/ingredora-guaymallen-product-promo.webm";
const timeoutMs = Number(process.env.RENDER_TIMEOUT_MS || 900000);
const browser = await chromium.launch({ headless: true, args: ["--no-sandbox","--disable-dev-shm-usage","--enable-unsafe-swiftshader","--use-gl=angle","--use-angle=swiftshader","--enable-webgl","--ignore-gpu-blocklist","--autoplay-policy=no-user-gesture-required"] });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true });
  page.on("console", message => { if (message.type() === "error") process.stderr.write("[browser] " + message.text() + "\n"); });
  page.on("pageerror", error => process.stderr.write("[pageerror] " + error.stack + "\n"));
  await page.goto(baseUrl + "render-guaymallen.html", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => document.documentElement.dataset.renderStatus === "done" || document.documentElement.dataset.renderStatus === "error", null, { timeout: timeoutMs });
  const state = await page.evaluate(() => {
    const blob = window.__renderedWebM;
    return {
      error: window.__renderError,
      id: window.__renderedPackageId,
      size: blob?.size ?? 0,
      type: blob?.type ?? "",
      status: document.querySelector("#status")?.textContent
    };
  });
  if (state.error || !state.size || !state.type.toLowerCase().startsWith("video/webm")) {
    throw new Error("Render fallido: " + (state.error || state.status || "WebM ausente") + " · MIME=" + state.type + " · bytes=" + state.size);
  }
  await mkdir(path.dirname(outputPath), { recursive: true });
  const downloadPromise = page.waitForEvent("download");
  await page.evaluate(() => { const blob = window.__renderedWebM; if (!blob) throw new Error("No hay WebM."); const url = URL.createObjectURL(blob); const link = document.createElement("a"); link.href = url; link.download = "ingredora-guaymallen-product-promo.webm"; document.body.appendChild(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); });
  const download = await downloadPromise;
  await download.saveAs(outputPath);
  console.log(JSON.stringify({ packageId: state.id, size: state.size, mimeType: state.type, outputPath }));
} finally { await browser.close(); }
