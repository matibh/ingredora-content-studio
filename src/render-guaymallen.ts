import { renderPackageToWebM } from "./engine/renderer";
import type { ProductionPackage } from "./engine/types";

declare global {
  interface Window {
    __renderedWebM?: Blob;
    __renderError?: string;
    __renderedPackageId?: string;
  }
}
const status = document.querySelector<HTMLElement>("#status");
const progress = document.querySelector<HTMLProgressElement>("#progress");
function update(message: string, percent?: number) {
  if (status) status.textContent = message;
  if (progress && typeof percent === "number") progress.value = percent;
}
try {
  const url = import.meta.env.BASE_URL + "studio/packages/ingredora-guaymallen-product-promo.v1.json";
  update("Cargando el paquete de Guaymallén…");
  const response = await fetch(url + "?render=" + Date.now(), { cache: "no-store" });
  if (!response.ok) throw new Error("No se pudo cargar el paquete (" + response.status + ").");
  const pkg = await response.json() as ProductionPackage;
  if (pkg.id !== "ingredora-guaymallen-product-promo-v1") throw new Error("El paquete no corresponde a Guaymallén.");
  const frames = Math.max(...pkg.scenes.map(scene => scene.startFrame + scene.durationFrames));
  if (frames / pkg.fps !== 22 || pkg.width !== 720 || pkg.height !== 1280 || pkg.fps !== 30) {
    throw new Error("El paquete debe ser vertical 720×1280, 30 FPS y 22 segundos.");
  }
  const started = performance.now();
  update("Renderizando la promo de Guaymallén…", 0);
  const blob = await renderPackageToWebM(pkg, item => {
    const elapsed = Math.round((performance.now() - started) / 1000);
    update("Renderizando · " + item.percent + "% · fotograma " + item.frame + "/" + item.totalFrames + " · " + elapsed + " s", item.percent);
  });
  if (!blob.size || !blob.type.toLowerCase().startsWith("video/webm")) throw new Error("El motor no devolvió un WebM válido.");
  window.__renderedWebM = blob;
  window.__renderedPackageId = pkg.id;
  document.documentElement.dataset.renderStatus = "done";
  update("RENDER COMPLETADO · " + (blob.size / 1024 / 1024).toFixed(2) + " MB", 100);
} catch (error) {
  const message = error instanceof Error ? (error.stack || error.message) : String(error);
  window.__renderError = message;
  document.documentElement.dataset.renderStatus = "error";
  update("ERROR DE RENDER\n" + message);
}
