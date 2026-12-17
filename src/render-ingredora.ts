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
  const packageUrl = import.meta.env.BASE_URL + "studio/packages/ingredora-gameplay-promo.v1.json";
  update("Cargando el paquete de producción…");
  const response = await fetch(packageUrl + "?render=" + Date.now(), { cache: "no-store" });
  if (!response.ok) throw new Error("No se pudo cargar el paquete de Ingredora (" + response.status + ").");
  const pkg = await response.json() as ProductionPackage;

  if (pkg.id !== "ingredora-gameplay-promo-v1") {
    throw new Error("El paquete cargado no corresponde a la promo de jugabilidad.");
  }
  const renderDuration = Math.max(...pkg.scenes.map((scene) => scene.startFrame + scene.durationFrames)) / pkg.fps;
  if (renderDuration !== 35 || pkg.width !== 720 || pkg.height !== 1280) {
    throw new Error("El paquete no coincide con el formato vertical esperado de 35 segundos.");
  }

  const started = performance.now();
  update("Renderizando la promo de Ingredora…", 0);
  const webm = await renderPackageToWebM(pkg, (item) => {
    const elapsed = Math.round((performance.now() - started) / 1000);
    update(
      "Renderizando · " + item.percent + "% · fotograma " + item.frame + "/" + item.totalFrames + " · " + elapsed + " s",
      item.percent,
    );
  });

  if (!webm.size || !webm.type.toLowerCase().startsWith("video/webm")) {
    throw new Error("El motor no devolvió un WebM válido (MIME: " + webm.type + ", tamaño: " + webm.size + ").");
  }
  window.__renderedWebM = webm;
  window.__renderedPackageId = pkg.id;
  document.documentElement.dataset.renderStatus = "done";
  update("RENDER COMPLETADO · " + (webm.size / 1024 / 1024).toFixed(2) + " MB", 100);
  document.title = "Ingredora · Render completado";
} catch (error) {
  const message = error instanceof Error ? (error.stack || error.message) : String(error);
  window.__renderError = message;
  document.documentElement.dataset.renderStatus = "error";
  update("ERROR DE RENDER\n" + message);
  document.title = "Ingredora · Error de render";
}
