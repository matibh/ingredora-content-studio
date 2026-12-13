import { renderEntrePartidasStreetToMP4, type StreetPackage } from "./engine/entrePartidasStreet";
const status=document.querySelector<HTMLElement>("#status")!;
const progress=document.querySelector<HTMLProgressElement>("#progress")!;
try{
  const path="/ingredora-content-studio/studio/packages/entre-partidas-street.v1.json";
  const response=await fetch(path+"?nocache="+Date.now(),{cache:"no-store"});
  if(!response.ok)throw new Error("No se pudo cargar el paquete T2E7: "+response.status);
  const pkg=await response.json() as StreetPackage;
  let last=-1;
  const blob=await renderEntrePartidasStreetToMP4(pkg,value=>{
    progress.value=value.percent;
    status.textContent="Renderizando "+pkg.title+" · fotograma "+value.frame+" / "+value.totalFrames+" ("+value.percent+"%)";
    if(value.percent>=last+5){last=value.percent;console.log("PROGRESS T2E7 "+value.percent+"% ("+value.frame+"/"+value.totalFrames+")");}
  });
  if(!blob.size)throw new Error("El renderer devolvió un MP4 vacío.");
  (window as Window & {__renderedStreetMp4?:Blob}).__renderedStreetMp4=blob;
  status.textContent="RENDER COMPLETADO";document.title="RENDER COMPLETADO";
}catch(error){
  status.textContent="ERROR: "+(error instanceof Error?error.stack||error.message:String(error));
  document.title="ERROR DE RENDER";
}
