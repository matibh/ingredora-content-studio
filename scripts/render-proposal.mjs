import { chromium } from "playwright";
import { writeFile } from "node:fs/promises";
const browser = await chromium.launch({ headless:true, args:["--no-sandbox","--disable-dev-shm-usage","--enable-webgl","--ignore-gpu-blocklist","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-features=VizDisplayCompositor"] });
try {
  const context = await browser.newContext({ acceptDownloads:true });
  for (const chapter of [2,3]) {
    const page = await context.newPage();
    page.on("console", message => { if (message.text().startsWith("PROGRESS ") || message.type()==="error") console.log("[browser]",message.text()); });
    page.on("pageerror", error => console.error("[pageerror]",error.stack || error.message));
    page.on("response", response => { if(response.status()>=400) console.error("[http]",response.status(),response.url()); });
    page.on("requestfailed", request => console.error("[requestfailed]",request.url(),request.failure()?.errorText));
    await page.goto("http://127.0.0.1:4173/ingredora-content-studio/render-proposal.html?chapter="+chapter,{waitUntil:"networkidle",timeout:120000});
    await page.waitForFunction(()=>document.title==="RENDER COMPLETADO" || document.title==="ERROR DE RENDER",undefined,{timeout:90*60*1000});
    if(await page.title()==="ERROR DE RENDER") throw new Error("Falló el render del capítulo "+chapter+": "+await page.locator("#status").innerText());
    const bytes = await page.evaluate(async () => {
      const blob = (window).__renderedMp4;
      if (!(blob instanceof Blob) || blob.size === 0) throw new Error("El MP4 no quedó disponible en la página.");
      return Array.from(new Uint8Array(await blob.arrayBuffer()));
    });
    const destination=chapter===2
      ? "/tmp/ingredora-entre-partidas-t2e02-la-propuesta-video.mp4"
      : "/tmp/ingredora-entre-partidas-t2e03-el-primer-video-video.mp4";
    await writeFile(destination, Buffer.from(bytes));
    console.log("MP4_BYTES_T2E"+chapter+"="+bytes.length);
    console.log("RENDER_FILE_T2E"+chapter+"="+destination);
    await page.close();
  }
} finally { if(browser.isConnected()) await browser.close(); }
