import { chromium } from "playwright";
import { createWriteStream } from "node:fs";
import { once } from "node:events";

const browser=await chromium.launch({
  headless:true,
  args:[
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--enable-webgl",
    "--ignore-gpu-blocklist",
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--disable-features=VizDisplayCompositor"
  ]
});

try{
  const page=await browser.newPage();
  page.on("console",message=>{
    if(message.text().startsWith("PROGRESS ")||message.type()==="error")
      console.log("[browser]",message.text());
  });
  page.on("pageerror",error=>console.error("[pageerror]",error.stack||error.message));
  page.on("response",response=>{
    if(response.status()>=400)console.error("[http]",response.status(),response.url());
  });
  page.on("requestfailed",request=>
    console.error("[requestfailed]",request.url(),request.failure()?.errorText)
  );

  await page.goto("http://127.0.0.1:4173/ingredora-content-studio/render-season3-episode1.html",{
    waitUntil:"networkidle",timeout:120000
  });
  await page.waitForFunction(
    ()=>document.title==="RENDER COMPLETADO"||document.title==="ERROR DE RENDER",
    undefined,
    {timeout:105*60*1000}
  );
  if(await page.title()==="ERROR DE RENDER")
    throw new Error("Falló T3E1: "+await page.locator("#status").innerText());

  const destination="/tmp/ingredora-entre-partidas-t3e01-la-humillacion-video.mp4";
  const stream=createWriteStream(destination);
  let totalBytes=0;
  await page.exposeFunction("__writeT3E1Mp4Chunk",async base64=>{
    const chunk=Buffer.from(base64,"base64");
    totalBytes+=chunk.length;
    if(!stream.write(chunk))await once(stream,"drain");
  });
  await page.evaluate(async()=>{
    const blob=(window as Window & {__renderedSeason3Episode1Mp4?:Blob}).__renderedSeason3Episode1Mp4;
    if(!(blob instanceof Blob)||blob.size===0)
      throw new Error("El MP4 T3E1 no quedó disponible en la página.");
    const chunkSize=512*1024;
    for(let offset=0;offset<blob.size;offset+=chunkSize){
      const bytes=new Uint8Array(await blob.slice(offset,offset+chunkSize).arrayBuffer());
      let binary="";
      for(let i=0;i<bytes.length;i+=0x8000)
        binary+=String.fromCharCode(...bytes.subarray(i,Math.min(i+0x8000,bytes.length)));
      await window.__writeT3E1Mp4Chunk(btoa(binary));
    }
  });
  stream.end();
  await once(stream,"finish");
  console.log("MP4_BYTES_T3E1="+totalBytes);
  console.log("RENDER_FILE_T3E1="+destination);
  await page.close();
}finally{
  if(browser.isConnected())await browser.close();
}
