import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import path from "node:path";

const baseUrl = process.env.RENDER_BASE_URL || "http://127.0.0.1:5173/ingredora-content-studio/";
const outputPath = process.env.RENDER_WEBM_PATH || "/tmp/ingredora-gameplay-promo-v1.webm";
const timeoutMs = Number(process.env.RENDER_TIMEOUT_MS || 25 * 60 * 1000);

const browser = await chromium.launch({
  headless: true,
  args: [
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--enable-unsafe-swiftshader",
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-webgl",
    "--ignore-gpu-blocklist",
    "--autoplay-policy=no-user-gesture-required",
  ],
});

try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
    acceptDownloads: true,
  });
  page.on("console", (message) => {
    if (message.type() === "error") process.stderr.write("[browser] " + message.text() + "\n");
  });
  page.on("pageerror", (error) => process.stderr.write("[pageerror] " + error.stack + "\n"));

  await page.goto(baseUrl + "render-ingredora.html", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(
    () => document.documentElement.dataset.renderStatus === "done"
      || document.documentElement.dataset.renderStatus === "error",
    null,
    { timeout: timeoutMs },
  );

  const state = await page.evaluate(() => ({
    error: window.__renderError,
    packageId: window.__renderedPackageId,
    hasBlob: !!window.__renderedWebM,
    mime: window.__renderedWebM?.type,
    size: window.__renderedWebM?.size,
    status: document.querySelector("#status")?.textContent,
  }));

  if (state.error || !state.hasBlob || !String(state.mime || "").toLowerCase().startsWith("video/webm") || !state.size) {
    throw new Error("Render del navegador fallido: " + (state.error || state.status || ("sin WebM · MIME " + state.mime + " · bytes " + state.size)));
  }

  await mkdir(path.dirname(outputPath), { recursive: true });
  const downloadPromise = page.waitForEvent("download");
  await page.evaluate(() => {
    const blob = window.__renderedWebM;
    if (!blob) throw new Error("No hay archivo WebM disponible para exportar.");
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "ingredora-gameplay-promo-v1.webm";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  });
  const download = await downloadPromise;
  await download.saveAs(outputPath);
  console.log(JSON.stringify({ packageId: state.packageId, mime: state.mime, size: state.size, outputPath }));
} finally {
  await browser.close();
}
