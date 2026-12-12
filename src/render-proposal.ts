import { renderEntrePartidasProposalToMP4, type ProposalPackage } from "./engine/entrePartidasProposal";
const status = document.querySelector<HTMLElement>("#status")!;
const progress = document.querySelector<HTMLProgressElement>("#progress")!;
const chapterNumber = new URLSearchParams(location.search).get("chapter") === "3" ? 3 : 2;
const packagePath = chapterNumber === 3
  ? "/ingredora-content-studio/studio/packages/entre-partidas-first-video.v1.json"
  : "/ingredora-content-studio/studio/packages/entre-partidas-proposal.v1.json";
try {
  const response = await fetch(packagePath + "?nocache=" + Date.now(), { cache: "no-store" });
  if (!response.ok) throw new Error("No se pudo cargar el paquete T2E" + chapterNumber + ": " + response.status);
  const pkg = await response.json() as ProposalPackage;
  let last = -1;
  const blob = await renderEntrePartidasProposalToMP4(pkg, value => {
    progress.value = value.percent;
    status.textContent = "Renderizando " + pkg.title + " · fotograma " + value.frame + " / " + value.totalFrames + " (" + value.percent + "%)";
    if (value.percent >= last + 5) { last = value.percent; console.log("PROGRESS T2E" + chapterNumber + " " + value.percent + "% (" + value.frame + "/" + value.totalFrames + ")"); }
  });
  if (!blob.size) throw new Error("El renderer devolvió un MP4 vacío.");
  const url = URL.createObjectURL(blob), anchor = document.createElement("a");
  anchor.href = url; anchor.download = pkg.outputFileName;
  document.body.append(anchor); anchor.click(); anchor.remove(); setTimeout(() => URL.revokeObjectURL(url), 120000);
  status.textContent = "RENDER COMPLETADO";
  document.title = "RENDER COMPLETADO";
} catch (error) {
  status.textContent = "ERROR: " + (error instanceof Error ? error.stack || error.message : String(error));
  document.title = "ERROR DE RENDER";
}
