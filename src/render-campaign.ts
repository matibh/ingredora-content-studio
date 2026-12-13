import { renderEntrePartidasCampaignToMP4, type CampaignPackage } from "./engine/entrePartidasCampaign";
const status=document.querySelector<HTMLElement>("#status")!;
const progress=document.querySelector<HTMLProgressElement>("#progress")!;
try{
  const path="/ingredora-content-studio/studio/packages/entre-partidas-campaign.v1.json";
  const response=await fetch(path+"?nocache="+Date.now(),{cache:"no-store"});
  if(!response.ok)throw new Error("No se pudo cargar el paquete T2E6: "+response.status);
  const pkg=await response.json() as CampaignPackage;
  let last=-1;
  const blob=await renderEntrePartidasCampaignToMP4(pkg,value=>{
    progress.value=value.percent;
    status.textContent="Renderizando "+pkg.title+" · fotograma "+value.frame+" / "+value.totalFrames+" ("+value.percent+"%)";
    if(value.percent>=last+5){last=value.percent;console.log("PROGRESS T2E6 "+value.percent+"% ("+value.frame+"/"+value.totalFrames+")");}
  });
  if(!blob.size)throw new Error("El renderer devolvió un MP4 vacío.");
  (window as Window & {__renderedMp4?:Blob}).__renderedMp4=blob;
  status.textContent="RENDER COMPLETADO";document.title="RENDER COMPLETADO";
}catch(error){
  status.textContent="ERROR: "+(error instanceof Error?error.stack||error.message:String(error));
  document.title="ERROR DE RENDER";
}
