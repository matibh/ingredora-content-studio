import { renderEntrePartidasBlackoutToMP4, type BlackoutPackage } from "./engine/entrePartidasBlackout";

const status = document.querySelector<HTMLElement>("#status")!;
const progress = document.querySelector<HTMLProgressElement>("#progress")!;

try {
  const base = "/ingredora-content-studio/";
  const response = await fetch(base + "studio/packages/entre-partidas-blackout.v1.json?nocache=" + Date.now(), {
    cache: "no-store",
  });
  if (!response.ok) throw new Error("No se pudo cargar el paquete T2E1: " + response.status);
  const pkg = await response.json() as BlackoutPackage;
  let last = -1;
  const blob = await renderEntrePartidasBlackoutToMP4(pkg, value => {
    progress.value = value.percent;
    status.textContent = "Renderizando T2E1 · fotograma " + value.frame + " / " + value.totalFrames + " (" + value.percent + "%)";
    if (value.percent >= last + 5) {
      last = value.percent;
      console.log("PROGRESS " + value.percent + "% (" + value.frame + "/" + value.totalFrames + ")");
    }
  });
  if (!blob.size) throw new Error("El renderer devolvió un MP4 vacío.");
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "ingredora-entre-partidas-t2e01-se-corto-todo-video.mp4";
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 120000);
  status.textContent = "RENDER COMPLETADO";
  document.title = "RENDER COMPLETADO";
} catch (error) {
  status.textContent = "ERROR: " + (error instanceof Error ? error.stack || error.message : String(error));
  document.title = "ERROR DE RENDER";
}
