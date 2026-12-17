import * as THREE from "three";
import {
  BufferTarget, CanvasSource, Output, Quality, Mp4OutputFormat, getFirstEncodableVideoCodec,
} from "mediabunny";
import { createDiner, type DinnerSpeaker, type DinerRig } from "./entrePartidasDinner";

export type Season3Episode4Speaker = DinnerSpeaker | "mora" | "mili" | "meli" | "abuela";
export type Season3Episode4Zone = "intro" | "studio" | "arena" | "kitchen";
export type Season3Episode4Cue = {
  id:string; speaker:Season3Episode4Speaker; text:string; start:number; end:number;
  zone:Season3Episode4Zone; shot:string; look?:Season3Episode4Speaker|"group"; laugh?:boolean; round?:number;
};
export type Season3Episode4Round = {
  roundIndex:number; productId:string; productName:string;
  start:number; end:number; rivalPoints:number; teamPoints:number;
  rivalTotal:number; teamTotal:number;
};
export type Season3Episode4Package = {
  schemaVersion:1; engineVersion:"entre-partidas-season3-episode4-1.0.0";
  id:string; title:string; chapterNumber:4; chapterTitle:"Las Gemelas del Sabor";
  outputFileName:string; createdAt:string; fps:number; width:number; height:number;
  durationSeconds:number; endCardStart:number; revealAt:number;
  rounds:Season3Episode4Round[]; dialogue:Season3Episode4Cue[];
};
export type Season3Episode4Progress={frame:number;totalFrames:number;percent:number};

type ExtraName="mora"|"mili"|"meli"|"abuela";
type ExtraRig={
  name:ExtraName;root:THREE.Group;head:THREE.Group;mouth:THREE.Mesh;
  leftArm:THREE.Group;rightArm:THREE.Group;leftLeg:THREE.Group;rightLeg:THREE.Group;
  x:number;z:number;
};
type CastRig=DinerRig|ExtraRig;
type Station={
  root:THREE.Group;canvas:HTMLCanvasElement;context:CanvasRenderingContext2D;
  texture:THREE.CanvasTexture;team:"ENTRE PARTIDAS"|"LAS GEMELAS DEL SABOR";
};
type ArenaScreenSurface={mesh:THREE.Mesh;canvas:HTMLCanvasElement;context:CanvasRenderingContext2D;texture:THREE.CanvasTexture};
type EpisodeSet={
  scene:THREE.Scene;intro:THREE.Group;studio:THREE.Group;arena:THREE.Group;kitchen:THREE.Group;
  actors:DinerRig[];extras:ExtraRig[];stations:Station[];products:THREE.Group;memoryProps:THREE.Group;
  arenaScreen:ArenaScreenSurface;trainingBlindfold:THREE.Mesh;
  memoryChild:DinerRig;memoryGrandma:ExtraRig;
};

const mat=(color:string,roughness=.82,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
const box=(parent:THREE.Object3D,size:[number,number,number],material:THREE.Material,
  pos:[number,number,number],cast=true)=>{
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(...size),material);
  mesh.position.set(...pos);mesh.castShadow=cast;mesh.receiveShadow=true;parent.add(mesh);return mesh;
};
const plane=(parent:THREE.Object3D,w:number,h:number,material:THREE.Material,pos:[number,number,number])=>{
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),material);mesh.position.set(...pos);parent.add(mesh);return mesh;
};
function makeTexture(draw:(ctx:CanvasRenderingContext2D,w:number,h:number)=>void,w=900,h=420){
  const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext("2d");if(!ctx)throw new Error("No se pudo crear una textura T3E4.");
  draw(ctx,w,h);const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;return texture;
}
function textTexture(lmili:string[],background:string,accent:string,fontSize=72){
  return makeTexture((ctx,w,h)=>{
    const gradient=ctx.createLinearGradient(0,0,w,h);gradient.addColorStop(0,background);gradient.addColorStop(1,"#101f29");
    ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);ctx.strokeStyle=accent;ctx.lineWidth=12;ctx.strokeRect(15,15,w-30,h-30);
    ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#fffaf0";
    const size=Math.min(fontSize,(h*.72)/Math.max(1,lmili.length));
    lmili.forEach((line,i)=>{ctx.font="900 "+size+"px Arial Black,Arial,sans-serif";ctx.fillText(line,w/2,h*(i+1)/(lmili.length+1),w*.88);});
  },1200,500);
}
function createExtra(name:ExtraName,x:number,z:number):ExtraRig{
  const root=new THREE.Group();root.position.set(x,-1.92,z);
  const palette={
    mora:{skin:"#925d47",hair:"#211915",shirt:"#783f98",pants:"#423449"},
    mili:{skin:"#d49a79",hair:"#241b18",shirt:"#d35b83",pants:"#3d4651"},
    meli:{skin:"#e1b28f",hair:"#30241f",shirt:"#586fa7",pants:"#303e50"},
    abuela:{skin:"#c99070",hair:"#a7aaa5",shirt:"#819079",pants:"#66574c"},
  }[name];
  const skin=mat(palette.skin),hair=new THREE.MeshStandardMaterial({color:palette.hair,roughness:.98,flatShading:true});
  const shirt=mat(palette.shirt),pants=mat(palette.pants),shoe=mat("#252b30");
  box(root,[.92,1.28,.58],shirt,[0,2.08,-.04]);
  box(root,[.92,.43,.62],pants,[0,1.34,.02]);
  if(name==="abuela"){
    box(root,[.54,.88,.075],mat("#f1e4cb",.96),[0,2.02,.285],false);
    box(root,[.30,.22,.085],mat("#d1c3a8",.94),[0,1.53,.33],false);
  }
  const makeLeg=(side:number)=>{
    const leg=new THREE.Group();leg.position.set(side*.24,.82,.025);root.add(leg);
    box(leg,[.45,.75,.40],pants,[0,0,0]);box(leg,[.43,.56,.35],pants,[0,-.42,.03]);box(leg,[.47,.17,.48],shoe,[0,-.91,.13]);return leg;
  };
  const leftLeg=makeLeg(-1),rightLeg=makeLeg(1);
  const head=new THREE.Group();head.position.set(0,3.02,.02);root.add(head);
  box(head,[.78,.84,.70],skin,[0,0,0]);
  const cap=new THREE.Mesh(new THREE.SphereGeometry(.49,10,7,0,Math.PI*2,0,Math.PI*.66),hair);
  cap.scale.set(1,.84,.94);cap.position.set(0,.20,-.025);head.add(cap);
  const backHair=box(head,[.80,.56,.30],hair,[0,-.06,-.285],false);
  backHair.rotation.x=-.04;
  const sideLock=(side:number,length=.62)=>{
    const lock=box(head,[.16,length,.46],hair,[side*.395,-.06,-.055],false);
    lock.rotation.z=side*.035;return lock;
  };
  const fringe=(side:number,y:number,z=.425)=>{
    const piece=box(head,[.22,.13,.13],hair,[side*.15,y,z],false);
    piece.rotation.z=side*-.16;return piece;
  };
  if(name==="mora"){
    // Mora keeps her familiar rounded curls, concentrated on the crown and outer silhouette.
    // No curls or fringe sit in front of her forehead, eyebrows or eyes.
    sideLock(-1,.70);sideLock(1,.70);
    for(const [cx,cy,cz,size] of [
      [-.43,.35,-.05,.15],[-.30,.49,-.10,.14],[-.10,.58,-.12,.14],
      [.13,.58,-.12,.14],[.34,.45,-.08,.15],[.45,.20,-.10,.14],
      [-.45,.03,-.12,.13],[.42,-.16,-.13,.13],
      [-.35,.69,-.13,.14],[-.12,.76,-.15,.15],
      [.14,.75,-.14,.15],[.36,.64,-.12,.14],
    ] as [number,number,number,number][]){
      const curl=new THREE.Mesh(new THREE.IcosahedronGeometry(size,1),hair);
      curl.position.set(cx,cy,cz);head.add(curl);
    }
    box(head,[.13,.48,.40],hair,[.405,-.12,-.14],false);
  }else if(name==="mili"||name==="meli"){
    // Both twins have long, straight hair with complete crown and rear coverage.
    // Distinct side partings; nothing crosses the forehead or eyes.
    head.scale.setScalar(.92);
    box(head,[.84,.25,.68],hair,[0,.39,-.06],false);
    box(head,[.83,1.16,.32],hair,[0,-.48,-.28],false);
    for(const side of [-1,1]){
      const curtain=box(head,[.19,1.22,.38],hair,[side*.37,-.39,-.11],false);
      curtain.rotation.z=side*(name==="mili"?.025:.06);
      const outer=box(head,[.14,.92,.30],hair,[side*.43,-.48,-.24],false);
      outer.rotation.z=side*.04;
    }
    if(name==="mili"){
      const part=box(head,[.38,.09,.20],hair,[-.12,.47,-.015],false);part.rotation.z=-.08;
      const sweep=box(head,[.40,.13,.18],hair,[-.26,.39,.005],false);sweep.rotation.z=-.16;
    }else{
      const part=box(head,[.30,.075,.18],hair,[.16,.48,-.015],false);part.rotation.z=.10;
      const sweep=box(head,[.36,.12,.18],hair,[.27,.40,.0],false);sweep.rotation.z=.15;
    }
  }else{
    // Grandma: short silver bob, low back bun and a clear hairline.
    sideLock(-1,.54);sideLock(1,.54);
    fringe(-1,.34,.43);
    const bun=new THREE.Mesh(new THREE.SphereGeometry(.22,8,6),hair);
    bun.position.set(0,.08,-.43);bun.scale.set(1,1.05,.82);head.add(bun);
    const glasses=mat("#8f7855",.38,.5);
    for(const side of [-1,1]){
      const rim=new THREE.Mesh(new THREE.TorusGeometry(.105,.012,6,16),glasses);
      rim.position.set(side*.18,.035,.38);head.add(rim);
    }
    box(head,[.13,.025,.025],glasses,[0,.035,.38],false);
  }
  const ivory=mat("#fff8ec"),pupil=mat("#221c19");
  for(const side of [-1,1]){
    box(head,[.14,.085,.025],ivory,[side*.17,.04,.355],false);
    box(head,[.052,.066,.018],pupil,[side*.17,.035,.375],false);
    box(head,[.16,.026,.018],hair,[side*.17,.15,.35],false);
  }
  const mouth=box(head,[.23,.075,.035],mat("#a52642"),[0,-.25,.366],false);
  const arm=(side:number)=>{
    const p=new THREE.Group();p.position.set(side*.54,2.52,.02);root.add(p);
    box(p,[.20,.54,.20],skin,[side*.02,-.22,.03]);
    box(p,[.18,.54,.18],skin,[side*.04,-.72,.075]);return p;
  };
  return {name,root,head,mouth,leftArm:arm(-1),rightArm:arm(1),leftLeg,rightLeg,x,z};
}

function createStation(team:"ENTRE PARTIDAS"|"LAS GEMELAS DEL SABOR",x:number):Station{
  const root=new THREE.Group();root.position.set(x,0,.65);
  const rival=team==="LAS GEMELAS DEL SABOR";
  const wood=mat(rival?"#384b55":"#17583d",.7),trim=mat(rival?"#c9a66a":"#d7b76e",.5,.18);
  const dark=mat("#17262d",.45,.08),metal=mat("#aeb9be",.42,.42),key=mat("#e6e8df",.72);
  box(root,[6.2,.16,1.95],wood,[0,-.65,.48],false);
  for(const sx of [-2.88,2.88])for(const sz of [-.26,1.20]){
    box(root,[.15,1.35,.15],metal,[sx,-1.35,sz],false);
    box(root,[.27,.08,.24],dark,[sx,-2.00,sz],false);
  }
  box(root,[6.1,.72,.10],dark,[0,-1.12,1.43],false);
  box(root,[6.1,.045,.12],trim,[0,-.75,1.43],false);
  const badge=textTexture([team],rival?"#243c49":"#174632",rival?"#c9a66a":"#d7b76e",72);
  plane(root,4.7,.42,new THREE.MeshBasicMaterial({map:badge,toneMapped:false}),[0,-1.10,1.49]);
  box(root,[2.3,1.4,.16],dark,[0,.16,-.18],false);
  box(root,[.16,.60,.15],metal,[0,-.23,-.27],false);
  box(root,[.8,.08,.40],metal,[0,-.45,-.04],false);
  const canvas=document.createElement("canvas");canvas.width=960;canvas.height=600;
  const context=canvas.getContext("2d");if(!context)throw new Error("No se pudo crear la pantalla de estación.");
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  const monitor=new THREE.MeshBasicMaterial({map:texture,toneMapped:false,side:THREE.DoubleSide});
  plane(root,2.1,1.18,monitor,[0,.16,-.09]);
  box(root,[2.0,.07,.58],dark,[0,-.46,.80],false);
  for(let row=0;row<4;row++)for(let col=0;col<14;col++)
    box(root,[.10,.022,.09],key,[-.91+col*.135,-.415,.59+row*.13],false);
  box(root,[.20,.06,.24],dark,[1.28,-.46,.83],false);
  const station={root,canvas,context,texture,team};drawStation(station,"Esperando producto",0);
  return station;
}
function drawStation(station:Station,productName:string,progress:number){
  const {context:ctx,canvas,texture}=station;const rival=station.team==="LAS GEMELAS DEL SABOR";
  const bg=ctx.createLinearGradient(0,0,canvas.width,canvas.height);
  bg.addColorStop(0,rival?"#203846":"#12382b");bg.addColorStop(1,"#08151c");
  ctx.fillStyle=bg;ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.textAlign="left";ctx.textBaseline="middle";ctx.fillStyle="#e6c87d";
  ctx.font="900 34px Arial";ctx.fillText("INGREDORA",42,42);
  ctx.textAlign="right";ctx.fillStyle="#fff";ctx.font="800 28px Arial";ctx.fillText(station.team,918,42);
  ctx.strokeStyle="rgba(220,231,223,.3)";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(40,80);ctx.lineTo(920,80);ctx.stroke();
  ctx.textAlign="left";ctx.fillStyle="#fff";ctx.font="800 34px Arial";ctx.fillText(productName.toUpperCase(),42,133,680);
  const seconds=Math.max(0,Math.ceil(30*(1-progress)));
  ctx.textAlign="right";ctx.fillStyle=seconds<=6?"#ffca66":"#8de3b7";
  ctx.font="900 "+(seconds===0?"48px":"58px")+" Arial";
  ctx.fillText(seconds===0?"TIEMPO":"00:"+String(seconds).padStart(2,"0"),918,133);
  ctx.textAlign="left";ctx.fillStyle="#c7d4d4";ctx.font="700 24px Arial";
  ctx.fillText("LISTA PRIVADA · SOLO ESTE EQUIPO",42,190);
  for(let i=0;i<5;i++){
    const y=250+i*62;ctx.fillStyle=i<Math.min(5,Math.floor(progress*6)+1)?(rival?"#355769":"#246749"):"rgba(255,255,255,.055)";
    ctx.fillRect(42,y,876,44);ctx.fillStyle="#fff";ctx.font="700 22px Arial";
    ctx.fillText("RESPUESTA REGISTRADA",62,y+23);
  }
  ctx.fillStyle="#b6c7c7";ctx.font="700 20px Arial";ctx.fillText("ENTER PARA ENVIAR",42,575);
  texture.needsUpdate=true;
}
function productLabelTexture(product:"pritty"|"saladix"|"havanna"){
  return makeTexture((ctx,w,h)=>{
    ctx.clearRect(0,0,w,h);ctx.textAlign="center";ctx.textBaseline="middle";
    const octagon=(cx:number,cy:number,r:number,top:string,bottom:string)=>{
      ctx.save();ctx.beginPath();
      for(let i=0;i<8;i++){const a=Math.PI/8+i*Math.PI/4,x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}
      ctx.closePath();ctx.fillStyle="#090b0d";ctx.fill();ctx.strokeStyle="#fff";ctx.lineWidth=Math.max(4,r*.11);ctx.stroke();
      ctx.fillStyle="#fff";ctx.font="900 "+Math.round(r*.38)+"px Arial";ctx.fillText(top,cx,cy-r*.19);
      ctx.font="900 "+Math.round(r*.43)+"px Arial";ctx.fillText(bottom,cx,cy+r*.23);ctx.restore();
    };
    if(product==="pritty"){
      const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,"#f2dc42");g.addColorStop(.5,"#f6e64c");g.addColorStop(1,"#d8bf27");
      ctx.fillStyle=g;ctx.fillRect(0,0,w,h);ctx.fillStyle="#1b7542";ctx.fillRect(0,0,w,32);ctx.fillRect(0,h-34,w,34);
      ctx.fillStyle="#e9f0be";ctx.fillRect(0,36,w,15);ctx.fillRect(0,h-52,w,12);
      ctx.fillStyle="#267a43";ctx.font="900 italic 172px Arial Black,Arial";ctx.fillText("Pritty",w*.46,h*.47);
      ctx.strokeStyle="#fff8a3";ctx.lineWidth=5;ctx.strokeText("Pritty",w*.46,h*.47);
      ctx.fillStyle="#17693c";ctx.font="900 italic 66px Arial";ctx.fillText("limón",w*.46,h*.72);
      ctx.fillStyle="#1e673d";ctx.font="800 25px Arial";ctx.fillText("GASEOSA CON 5% DE JUGO DE LIMÓN",w*.46,h*.89);
      octagon(w*.83,h*.23,60,"EXCESO EN","AZÚCARES");octagon(w*.83,h*.49,60,"EXCESO EN","CALORÍAS");
      ctx.fillStyle="#fff8c4";ctx.font="900 26px Arial";ctx.fillText("1,5 L",w*.17,h*.88);
      ctx.strokeStyle="#287243";ctx.lineWidth=8;ctx.strokeRect(9,9,w-18,h-18);
    }else if(product==="saladix"){
      const blue=ctx.createLinearGradient(0,0,0,h*.65);blue.addColorStop(0,"#0876bb");blue.addColorStop(.58,"#0562a9");blue.addColorStop(1,"#064b91");
      ctx.fillStyle=blue;ctx.fillRect(0,0,w,h);
      const lower=ctx.createLinearGradient(0,h*.52,0,h);lower.addColorStop(0,"#f28aa4");lower.addColorStop(.45,"#ed6689");lower.addColorStop(1,"#d93465");
      ctx.fillStyle=lower;ctx.fillRect(0,h*.54,w,h*.46);
      ctx.save();ctx.globalAlpha=.20;ctx.strokeStyle="#b9e5f5";ctx.lineWidth=5;
      for(let i=0;i<8;i++){ctx.beginPath();ctx.moveTo(w*.02,h*(.06+i*.045));ctx.lineTo(w*.76,h*(.02+i*.045));ctx.stroke();}ctx.restore();
      ctx.fillStyle="#f6f7eb";ctx.font="800 26px Arial";ctx.textAlign="left";ctx.fillText("ARCOR",w*.06,h*.09);
      ctx.font="700 15px Arial";ctx.fillText("GALLETITAS SNACKS SABOR JAMÓN",w*.06,h*.14);
      ctx.beginPath();ctx.ellipse(w*.40,h*.34,w*.36,h*.205,-.055,0,Math.PI*2);ctx.fillStyle="#e92538";ctx.fill();ctx.strokeStyle="#fff";ctx.lineWidth=7;ctx.stroke();
      ctx.textAlign="center";ctx.fillStyle="#fff";ctx.font="italic 900 "+Math.round(h*.115)+"px Arial Black,Arial";ctx.fillText("Saladix",w*.40,h*.345,w*.66);
      ctx.font="900 27px Arial";ctx.fillText("HORNEADOS",w*.40,h*.49,w*.55);
      // Layered ham slices with folded, curved edges reproduce the printed package illustration.
      for(let i=0;i<4;i++){
        const x=w*(.15+i*.125),y=h*(.685+(i%2)*.028);ctx.save();ctx.translate(x,y);ctx.rotate((i-1.5)*.045);
        ctx.beginPath();ctx.moveTo(-w*.10,-h*.055);
        ctx.bezierCurveTo(-w*.17,-h*.19,-w*.015,-h*.18,w*.12,-h*.06);
        ctx.bezierCurveTo(w*.18,h*.01,w*.09,h*.10,-w*.015,h*.09);
        ctx.bezierCurveTo(-w*.10,h*.08,-w*.17,h*.015,-w*.10,-h*.055);
        ctx.fillStyle=["#f7b4c4","#f9c8d0","#f1a4b7","#ffd0d8"][i];ctx.fill();
        ctx.strokeStyle="#dc829b";ctx.lineWidth=4;ctx.stroke();
        ctx.beginPath();ctx.moveTo(-w*.085,-h*.045);ctx.bezierCurveTo(-w*.02,-h*.085,w*.045,-h*.035,w*.095,-h*.055);
        ctx.strokeStyle="rgba(255,245,240,.62)";ctx.lineWidth=4;ctx.stroke();ctx.restore();
      }
      octagon(w*.855,h*.23,Math.round(h*.067),"EXCESO EN","AZÚCARES");
      octagon(w*.855,h*.47,Math.round(h*.067),"EXCESO EN","SODIO");
      octagon(w*.855,h*.71,Math.round(h*.067),"EXCESO EN","CALORÍAS");
      ctx.fillStyle="#fff";ctx.textAlign="left";ctx.font="700 "+Math.round(h*.027)+"px Arial";ctx.fillText("CONTENIDO NETO 100 g",w*.055,h*.95);
      ctx.textAlign="right";ctx.font="800 "+Math.round(h*.045)+"px Arial";ctx.fillText("sabor",w*.78,h*.865);
      ctx.font="900 "+Math.round(h*.075)+"px Arial Black,Arial";ctx.fillText("JAMÓN",w*.78,h*.94);
    }else{
      const g=ctx.createLinearGradient(0,0,w,h);g.addColorStop(0,"#e7efce");g.addColorStop(.50,"#d2e4b2");g.addColorStop(1,"#b7cf91");
      ctx.fillStyle=g;ctx.fillRect(0,0,w,h);ctx.strokeStyle="#f7f3df";ctx.lineWidth=17;ctx.strokeRect(16,16,w-32,h-32);
      ctx.strokeStyle="#91aa70";ctx.lineWidth=3;ctx.strokeRect(31,31,w-62,h-62);
      ctx.fillStyle="rgba(255,255,255,.22)";ctx.fillRect(w*.035,h*.08,w*.025,h*.84);
      ctx.fillStyle="#8a9563";ctx.font="500 106px Georgia";ctx.fillText("HAVANNA",w*.36,h*.25);
      ctx.fillStyle="#5f704d";ctx.font="500 48px Georgia";ctx.fillText("GALLETITAS DE LIMÓN",w*.36,h*.43);
      ctx.fillStyle="#6e7959";ctx.font="500 22px Georgia";ctx.fillText("Galletitas dulces rellenas con sabor a limón",w*.36,h*.52);
      for(const [x,y,turn] of [[w*.33,h*.72,-.10],[w*.54,h*.74,.06]] as [number,number,number][]){
        ctx.save();ctx.translate(x,y);ctx.rotate(turn);ctx.fillStyle="#b98e58";ctx.fillRect(-92,-57,184,114);
        ctx.fillStyle="#dfbd87";ctx.fillRect(-84,-51,168,102);ctx.fillStyle="#fff0c8";ctx.fillRect(-81,-17,162,34);
        ctx.strokeStyle="#a77e4f";ctx.lineWidth=6;ctx.strokeRect(-84,-51,168,102);
        ctx.fillStyle="rgba(255,255,255,.30)";ctx.fillRect(-66,-42,132,8);
        for(const [dx,dy] of [[-48,-30],[0,-30],[48,-30],[-48,30],[0,30],[48,30]]){ctx.beginPath();ctx.arc(dx,dy,6,0,Math.PI*2);ctx.fillStyle="#9b7549";ctx.fill();}
        ctx.restore();
      }
      ctx.fillStyle="#d0b63b";ctx.beginPath();ctx.ellipse(w*.79,h*.72,78,64,-.28,0,Math.PI*2);ctx.fill();
      ctx.fillStyle="#f8e9a0";ctx.beginPath();ctx.arc(w*.80,h*.69,59,0,Math.PI*2);ctx.fill();
      for(let i=0;i<8;i++){const a=i*Math.PI/4;ctx.strokeStyle="#d7b83d";ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(w*.80,h*.69);ctx.lineTo(w*.80+Math.cos(a)*53,h*.69+Math.sin(a)*53);ctx.stroke();}
      ctx.fillStyle="#557c4d";ctx.beginPath();ctx.ellipse(w*.88,h*.85,52,15,-.35,0,Math.PI*2);ctx.fill();
      ctx.fillStyle="#756144";ctx.font="700 28px Arial";ctx.fillText("6 UNIDADES · 150 g",w*.36,h*.94);
    }
  },product==="saladix"?820:1200,product==="saladix"?1100:620);
}

function createProduct(product:"pritty"|"saladix"|"havanna"):THREE.Group{
  const root=new THREE.Group(),texture=productLabelTexture(product);
  if(product==="pritty"){
    const pet=new THREE.MeshPhysicalMaterial({color:"#dff6ed",roughness:.14,metalness:.02,transparent:true,opacity:.32,transmission:.32,flatShading:true});
    const soda=new THREE.MeshPhysicalMaterial({color:"#ead23a",roughness:.30,transparent:true,opacity:.92,flatShading:true});
    const profile=[
      new THREE.Vector2(0,.02),new THREE.Vector2(.30,.02),new THREE.Vector2(.45,.08),
      new THREE.Vector2(.50,.22),new THREE.Vector2(.52,.42),new THREE.Vector2(.52,1.48),
      new THREE.Vector2(.49,1.78),new THREE.Vector2(.43,1.94),new THREE.Vector2(.28,2.10),
      new THREE.Vector2(.19,2.20),new THREE.Vector2(.18,2.46),new THREE.Vector2(.21,2.50),
      new THREE.Vector2(.21,2.56),new THREE.Vector2(.17,2.59),new THREE.Vector2(0,2.59)
    ];
    const bottle=new THREE.Mesh(new THREE.LatheGeometry(profile,12),pet);root.add(bottle);
    const drinkProfile=[
      new THREE.Vector2(0,.12),new THREE.Vector2(.29,.12),new THREE.Vector2(.45,.17),
      new THREE.Vector2(.47,.35),new THREE.Vector2(.47,1.46),new THREE.Vector2(.44,1.76),
      new THREE.Vector2(.39,1.88),new THREE.Vector2(.22,2.04),new THREE.Vector2(0,2.04)
    ];
    root.add(new THREE.Mesh(new THREE.LatheGeometry(drinkProfile,12),soda));
    const neckRing=new THREE.Mesh(new THREE.TorusGeometry(.19,.035,6,12),pet);neckRing.rotation.x=Math.PI/2;neckRing.position.y=2.48;root.add(neckRing);
    const cap=new THREE.Mesh(new THREE.CylinderGeometry(.205,.205,.19,12),mat("#f2d32f",.48));cap.position.y=2.64;root.add(cap);
    for(let i=0;i<12;i++){
      const rib=box(root,[.018,.11,.018],mat("#d8e9df",.38),[Math.cos(i*Math.PI/6)*.207,2.64,Math.sin(i*Math.PI/6)*.207],false);
      rib.rotation.y=i*Math.PI/6;
    }
    const label=new THREE.Mesh(
      new THREE.CylinderGeometry(.523,.523,.88,12,1,true),
      new THREE.MeshStandardMaterial({map:texture,roughness:.58,metalness:0,side:THREE.DoubleSide})
    );label.position.y=.98;label.rotation.y=Math.PI;root.add(label);
    // A clean frontal print panel keeps the Pritty wordmark readable from the hero camera.
    plane(root,.82,.84,new THREE.MeshBasicMaterial({map:texture,toneMapped:false,transparent:true}),[0,.98,.529]);
    // Five molded feet make the PET base recognizably different from a smooth soda cylinder.
    for(let i=0;i<5;i++){
      const a=i*Math.PI*2/5;
      const foot=new THREE.Mesh(new THREE.SphereGeometry(.15,6,4),pet);
      foot.scale.set(1,.55,.88);foot.position.set(Math.cos(a)*.34,.10,Math.sin(a)*.34);root.add(foot);
    }
  }else if(product==="saladix"){
    const blue=mat("#095caa",.66),red=mat("#d83f60",.72),paper=mat("#f4e8dc",.9);
    const cartonBlue=mat("#0866a8",.66),cartonRed=mat("#d83f60",.72),cartonPaper=mat("#f4e8dc",.9);
    // Tall rectangular cardboard estuche, matching the portrait retail carton.
    box(root,[1.55,2.02,.42],cartonBlue,[0,0,0],false);
    box(root,[1.53,.18,.43],cartonRed,[0,-.91,.012],false);
    box(root,[1.51,.075,.44],cartonPaper,[0,.985,0],false);
    box(root,[.045,1.94,.44],mat("#e2d9d3",.80),[-.755,0,0],false);
    box(root,[.045,1.94,.44],mat("#e2d9d3",.80),[.755,0,0],false);
    plane(root,1.49,1.96,new THREE.MeshBasicMaterial({map:texture,toneMapped:false}),[0,0,.216]);
    const side=box(root,[.22,1.90,.42],mat("#07508e",.66),[.885,0,-.01],false);side.rotation.y=-.08;
  }else{
    const carton=mat("#b5d08e",.76),edge=mat("#829e68",.78);
    box(root,[2.48,.90,.70],carton,[0,0,0],false);
    box(root,[2.42,.06,.72],edge,[0,.45,0],false);
    box(root,[2.42,.06,.72],edge,[0,-.45,0],false);
    box(root,[.07,.84,.72],edge,[-1.205,0,0],false);
    box(root,[.07,.84,.72],edge,[1.205,0,0],false);
    box(root,[2.30,.035,.66],mat("#e3edcc",.82),[0,.47,-.01],false);
    plane(root,2.42,.84,new THREE.MeshBasicMaterial({map:texture,toneMapped:false}),[0,0,.356]);
    // Two real square sandwich cookies are shown beside the box: lemon cream remains visible between biscuits.
    const cookieMat=mat("#d6b57f",.96),creamMat=mat("#fff0cf",.92);
    const cookie=(x:number,z:number,open:boolean)=>{
      const sandwich=new THREE.Group();sandwich.position.set(x,-.47,z);root.add(sandwich);
      box(sandwich,[.46,.075,.42],cookieMat,[0,0,0],false);
      box(sandwich,[.40,.055,.36],creamMat,[0,.055,0],false);
      box(sandwich,[.46,.075,.42],cookieMat,[0,.11,0],false);
      for(const xx of [-.15,.15])for(const zz of [-.12,.12]){
        const dot=new THREE.Mesh(new THREE.SphereGeometry(.025,5,4),mat("#a98454",.9));dot.position.set(xx,.15,zz);sandwich.add(dot);
      }
      if(open){
        sandwich.children[2].visible=false;
        box(sandwich,[.40,.025,.36],creamMat,[0,.11,0],false);
      }
    };
    cookie(-.70,.63,false);cookie(-.12,.68,true);
    const lemon=new THREE.Mesh(new THREE.IcosahedronGeometry(.22,1),mat("#e7ce42",.7));lemon.scale.set(1.3,.66,.86);lemon.position.set(.75,-.39,.66);root.add(lemon);
  }
  root.traverse(obj=>{if(obj instanceof THREE.Mesh)obj.castShadow=true;});
  return root;
}

function createProducts():THREE.Group{
  const group=new THREE.Group();group.position.set(0,-1.55,-8.7);
  const pritty=createProduct("pritty");pritty.position.set(0,0,0);pritty.scale.setScalar(.86);
  const saladix=createProduct("saladix");saladix.position.set(0,.70,0);saladix.scale.setScalar(.98);
  const havanna=createProduct("havanna");havanna.position.set(0,.46,0);havanna.scale.setScalar(.98);
  group.add(pritty,saladix,havanna);return group;
}

function createIntroSet(intro:THREE.Group){
  const concrete=mat("#d6d8cf",.95),white=mat("#f0eee3",.9),dark=mat("#263b3c",.82);
  const green=mat("#17613f",.88),gold=mat("#d7b76e",.78),navy=mat("#213b51",.82);
  const wood=mat("#a97850",.9);
  const glass=new THREE.MeshStandardMaterial({color:"#a8d8e8",roughness:.28,metalness:.02,transparent:true,opacity:.72,flatShading:true});
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(60,56),mat("#c0c9c1",.98));
  ground.rotation.x=-Math.PI/2;ground.position.set(0,-2.12,1);ground.receiveShadow=true;intro.add(ground);

  // Exact T3E1 Ingredora headquarters: six floors, horizontal window bands and monumental arched entrance.
  box(intro,[19.4,27.6,3.2],concrete,[0,12.0,-13.5],false);
  box(intro,[20.8,.8,4.1],dark,[0,-1.72,-13.25],false);
  box(intro,[20.6,.62,4.0],white,[0,26.15,-13.35],false);
  box(intro,[19.8,.42,3.5],gold,[0,26.72,-13.45],false);
  for(const x of [-9.3,9.3]){
    box(intro,[.42,26.0,.62],white,[x,11.9,-11.76],false);
    box(intro,[.62,26.4,.72],concrete,[x*1.035,11.8,-12.35],false);
  }
  for(let floor=0;floor<5;floor++){
    const y=7.0+floor*3.75;
    box(intro,[19.65,.22,3.45],white,[0,y+1.58,-13.05],false);
    for(const x of [-6.45,-2.15,2.15,6.45]){
      box(intro,[3.25,2.35,.10],dark,[x,y,-11.77],false);
      box(intro,[3.02,2.12,.07],glass,[x,y,-11.69],false);
      box(intro,[.075,2.14,.08],white,[x,y,-11.62],false);
    }
  }
  const signTexture=makeTexture((ctx,w,h)=>{
    const grad=ctx.createLinearGradient(0,0,w,h);grad.addColorStop(0,"#102d24");grad.addColorStop(.55,"#1d5940");grad.addColorStop(1,"#0d251e");
    ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);ctx.strokeStyle="#d8bd7b";ctx.lineWidth=12;ctx.strokeRect(12,12,w-24,h-24);
    ctx.fillStyle="#fffaf0";ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="900 160px Arial Black,Arial,sans-serif";ctx.fillText("INGREDORA",w/2,h/2,w*.88);
  },1000,260);
  box(intro,[10.2,1.55,.42],green,[0,24.68,-11.00],false);
  plane(intro,9.25,1.05,new THREE.MeshBasicMaterial({map:signTexture,toneMapped:false}),[0,24.68,-10.76]);

  const portal=new THREE.Shape();
  portal.moveTo(-3.25,-1.9);portal.lineTo(-3.25,4.45);
  portal.quadraticCurveTo(-3.25,6.65,0,7.05);portal.quadraticCurveTo(3.25,6.65,3.25,4.45);
  portal.lineTo(3.25,-1.9);portal.closePath();
  const portalHole=new THREE.Path();
  portalHole.moveTo(-2.58,-1.9);portalHole.lineTo(2.58,-1.9);portalHole.lineTo(2.58,4.35);
  portalHole.quadraticCurveTo(2.58,6.0,0,6.42);portalHole.quadraticCurveTo(-2.58,6.0,-2.58,4.35);portalHole.closePath();
  portal.holes.push(portalHole);
  const portalMesh=new THREE.Mesh(new THREE.ExtrudeGeometry(portal,{depth:.58,bevelEnabled:false,steps:1}),white);
  portalMesh.position.set(0,0,-10.95);portalMesh.castShadow=true;intro.add(portalMesh);
  box(intro,[5.12,6.10,.16],dark,[0,1.12,-10.68],false);
  for(const side of [-1,1]){
    box(intro,[2.50,5.75,.20],green,[side*1.24,1.00,-10.48],false);
    box(intro,[.10,4.9,.06],gold,[side*1.24,1.00,-10.34],false);
    box(intro,[.08,.56,.10],gold,[side*.18,1.0,-10.30],false);
    const column=new THREE.Mesh(new THREE.CylinderGeometry(.36,.42,6.2,8),white);
    column.position.set(side*3.65,1.15,-10.48);intro.add(column);
    const plinth=new THREE.Mesh(new THREE.CylinderGeometry(.55,.58,.42,8),concrete);
    plinth.position.set(side*3.65,-1.75,-10.48);intro.add(plinth);
    box(intro,[1.05,.38,1.05],gold,[side*3.65,4.45,-10.48],false);
  }
  box(intro,[8.7,.48,1.2],white,[0,5.1,-10.48],false);
  const crest=new THREE.Shape();crest.moveTo(-4.3,0);crest.lineTo(0,2.35);crest.lineTo(4.3,0);crest.closePath();
  const crestMesh=new THREE.Mesh(new THREE.ExtrudeGeometry(crest,{depth:.42,bevelEnabled:false}),green);
  crestMesh.position.set(0,5.15,-10.45);intro.add(crestMesh);
  plane(intro,4.3,.82,new THREE.MeshBasicMaterial({map:signTexture,toneMapped:false}),[0,6.28,-9.98]);
  box(intro,[13.8,.22,3.1],white,[0,-1.88,-7.95],false);
  box(intro,[11.8,.22,2.1],concrete,[0,-1.66,-8.72],false);
  box(intro,[9.8,.20,1.35],white,[0,-1.45,-9.36],false);
  const shrubMat=new THREE.MeshStandardMaterial({color:"#3d8550",roughness:.98,flatShading:true});
  for(const x of [-8.0,8.0]){
    const planter=new THREE.Mesh(new THREE.CylinderGeometry(.82,.72,.72,7),wood);planter.position.set(x,-1.57,-7.0);intro.add(planter);
    const shrub=new THREE.Mesh(new THREE.IcosahedronGeometry(1.08,0),shrubMat);shrub.scale.set(1,1.1,.92);shrub.position.set(x,-.72,-7.0);intro.add(shrub);
  }
  const championship=makeTexture((ctx,w,h)=>{
    const grad=ctx.createLinearGradient(0,0,w,h);grad.addColorStop(0,"#102d24");grad.addColorStop(1,"#172d42");
    ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);ctx.strokeStyle="#d7b76e";ctx.lineWidth=12;ctx.strokeRect(12,12,w-24,h-24);
    ctx.fillStyle="#fffaf0";ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.font="900 152px Arial Black,Arial,sans-serif";ctx.fillText("INGREDORA CREATORS CHAMPIONSHIP",w/2,h/2,w*.94);
  },2600,320);
  box(intro,[17.4,1.45,.48],navy,[0,22.75,-10.72],false);
  plane(intro,17.0,1.16,new THREE.MeshBasicMaterial({map:championship,toneMapped:false}),[0,22.75,-10.46]);

  const street=new THREE.Mesh(new THREE.PlaneGeometry(62,54),mat("#737b78",.98));
  street.rotation.x=-Math.PI/2;street.position.set(0,-2.16,1);intro.add(street);
  box(intro,[42,.16,15],mat("#aaa99f",.96),[0,-2.04,-2.6],false);
  box(intro,[38,.10,4.8],mat("#c7c4b8",.96),[0,-1.91,-7.3],false);
}
function createStudioSet(studio:THREE.Group){
  const concrete=mat("#858c8b",.93),concreteLight=mat("#a0a5a0",.94);
  const charcoal=mat("#20292b",.74),wood=mat("#9a6847",.5);
  const glass=new THREE.MeshPhysicalMaterial({color:"#b7e5f2",roughness:.16,metalness:.18,transparent:true,opacity:.34,transmission:.12});
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(24,22),mat("#a6a7a0",.66));
  floor.rotation.x=-Math.PI/2;floor.position.set(0,-2.08,-1);floor.receiveShadow=true;studio.add(floor);

  // Same T2E6 recording room: pale concrete shell, glass front, warm wood desk and one green Ingredora LED.
  box(studio,[.32,7.3,11.5],concrete,[-4.25,1.7,0],false);
  box(studio,[.32,7.3,11.5],concrete,[4.25,1.7,0],false);
  box(studio,[8.5,7.3,.32],concrete,[0,1.7,-5.75],false);
  for(const x of [-4.25,4.25])box(studio,[.24,7.3,.24],concreteLight,[x,1.7,5.75],false);
  box(studio,[8.5,.25,.30],concreteLight,[0,-1.78,5.75],false);
  const frontGlass=new THREE.Mesh(new THREE.BoxGeometry(8.1,6.7,.08),glass);
  frontGlass.position.set(0,1.78,5.64);studio.add(frontGlass);
  for(const x of [-3.3,0,3.3])box(studio,[.10,6.7,.15],charcoal,[x,1.78,5.72],false);

  const sky=makeTexture((ctx,w,h)=>{
    const grad=ctx.createLinearGradient(0,0,0,h);grad.addColorStop(0,"#4aa9e6");grad.addColorStop(.62,"#79c8f2");grad.addColorStop(1,"#c1eaff");
    ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
    for(const [x,y,r] of [[140,85,48],[460,130,36],[810,75,44]] as [number,number,number][]){
      ctx.fillStyle="rgba(255,255,255,.88)";ctx.beginPath();ctx.arc(x,y,r,Math.PI,0);ctx.arc(x+r*.9,y-10,r*.78,Math.PI,0);ctx.arc(x+r*1.8,y,r*.82,Math.PI,0);ctx.lineTo(x+r*2.6,y+r*.45);ctx.lineTo(x-r*.1,y+r*.45);ctx.closePath();ctx.fill();
    }
  },1200,260);
  plane(studio,8.1,1.65,new THREE.MeshBasicMaterial({map:sky,side:THREE.DoubleSide,toneMapped:false}),[0,6.18,-5.57]);
  box(studio,[8.5,.16,.35],concreteLight,[0,5.35,-5.75],false);
  for(const x of [-3.0,0,3.0])box(studio,[.075,1.65,.12],charcoal,[x,6.18,-5.48],false);

  box(studio,[6.0,2.55,.16],mat("#102e24",.42,.12),[0,3.88,-5.38],false);
  const display=makeTexture((ctx,w,h)=>{
    const grad=ctx.createLinearGradient(0,0,w,h);grad.addColorStop(0,"#123a2c");grad.addColorStop(.52,"#194b37");grad.addColorStop(1,"#102f25");
    ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);ctx.fillStyle="#f7f5e8";ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.font="900 172px Arial Black,Arial,sans-serif";ctx.fillText("INGREDORA",w/2,h/2,w*.92);
  },1200,420);
  plane(studio,5.78,2.38,new THREE.MeshBasicMaterial({map:display,toneMapped:false,transparent:false}),[0,3.88,-5.27]);

  // Recording desk and the same restrained props seen in T2E6.
  box(studio,[4.5,.22,1.2],wood,[0,-.25,.4],false);
  for(const x of [-1.8,1.8])box(studio,[.15,2.4,.15],charcoal,[x,-1.27,.4],false);
  const phone=mat("#172326",.24,.18),paper=mat("#f4f0df",.96);
  box(studio,[.25,.045,.43],phone,[-1.55,-.105,.48],false);
  box(studio,[.25,.045,.43],phone,[1.55,-.105,.32],false);
  box(studio,[.62,.018,.78],paper,[-.78,-.105,.32],false).rotation.y=-.12;
  box(studio,[.62,.018,.78],paper,[.75,-.105,.50],false).rotation.y=.10;

  // Upright smartphone on the desk for the final video call with Grandma.
  const callCanvas=document.createElement("canvas");callCanvas.width=512;callCanvas.height=900;
  const callCtx=callCanvas.getContext("2d");if(!callCtx)throw new Error("No se pudo crear la videollamada de la abuela.");
  const callGradient=callCtx.createLinearGradient(0,0,0,900);callGradient.addColorStop(0,"#bfd5ca");callGradient.addColorStop(1,"#e6d9c5");
  callCtx.fillStyle=callGradient;callCtx.fillRect(0,0,512,900);
  callCtx.fillStyle="#1d292a";callCtx.fillRect(0,0,512,112);
  callCtx.fillStyle="#fffaf0";callCtx.textAlign="center";callCtx.textBaseline="middle";
  callCtx.font="900 29px Arial";callCtx.fillText("VIDEOLLAMADA",256,48);
  callCtx.font="700 22px Arial";callCtx.fillStyle="#a9d9a9";callCtx.fillText("ABUELA · EN LÍNEA",256,82);
  callCtx.fillStyle="#72836f";callCtx.beginPath();callCtx.ellipse(256,790,205,190,0,Math.PI,Math.PI*2);callCtx.fill();
  callCtx.fillStyle="#d1a080";callCtx.beginPath();callCtx.ellipse(256,474,158,210,0,0,Math.PI*2);callCtx.fill();
  callCtx.fillStyle="#a9aaa1";callCtx.beginPath();callCtx.arc(256,372,172,Math.PI,Math.PI*2);callCtx.lineTo(428,498);
  callCtx.quadraticCurveTo(390,625,350,615);callCtx.lineTo(350,535);callCtx.quadraticCurveTo(256,570,162,535);
  callCtx.lineTo(162,615);callCtx.quadraticCurveTo(120,625,84,498);callCtx.closePath();callCtx.fill();
  callCtx.fillStyle="#d1a080";callCtx.fillRect(93,465,44,91);callCtx.fillRect(375,465,44,91);
  callCtx.strokeStyle="#544d43";callCtx.lineWidth=9;
  for(const x of [190,322]){callCtx.beginPath();callCtx.arc(x,467,40,0,Math.PI*2);callCtx.stroke();}
  callCtx.beginPath();callCtx.moveTo(230,467);callCtx.lineTo(282,467);callCtx.stroke();
  callCtx.fillStyle="#332b27";for(const x of [190,322]){callCtx.beginPath();callCtx.arc(x,469,9,0,Math.PI*2);callCtx.fill();}
  callCtx.strokeStyle="#8d493f";callCtx.lineWidth=8;callCtx.beginPath();callCtx.moveTo(215,565);callCtx.quadraticCurveTo(256,602,297,565);callCtx.stroke();
  callCtx.fillStyle="#d7d9d2";callCtx.beginPath();callCtx.ellipse(256,356,165,55,0,Math.PI,Math.PI*2);callCtx.fill();
  callCtx.fillRect(91,358,52,155);callCtx.fillRect(369,358,52,155);
  callCtx.fillStyle="#f4f2e9";callCtx.fillRect(0,846,512,54);
  callCtx.fillStyle="#c54e53";callCtx.beginPath();callCtx.arc(256,873,16,0,Math.PI*2);callCtx.fill();
  const callTexture=new THREE.CanvasTexture(callCanvas);callTexture.colorSpace=THREE.SRGBColorSpace;callTexture.anisotropy=8;
  const callPhone=new THREE.Group();callPhone.position.set(-1.15,.31,.48);studio.add(callPhone);
  box(callPhone,[.54,.90,.07],mat("#172326",.28,.22),[0,0,0],false);
  plane(callPhone,.47,.82,new THREE.MeshBasicMaterial({map:callTexture,toneMapped:false}),[0,0,.041]);

  // Small warm ceiling practicals; no dark slatted walls, control-room desk or radio-microphone row.
  for(const x of [-2.5,0,2.5]){
    const lamp=box(studio,[.9,.07,.42],mat("#f4e8c9",.35),[x,5.08,1.2],false);
    (lamp.material as THREE.MeshStandardMaterial).emissive=new THREE.Color("#b9a77d");
    (lamp.material as THREE.MeshStandardMaterial).emissiveIntensity=.38;
  }
  box(studio,[.55,.10,.55],charcoal,[3.15,-1.94,3.0],false);
  const column=new THREE.Mesh(new THREE.CylinderGeometry(.035,.05,1.9,8),mat("#929ba0",.42,.45));
  column.position.set(3.15,-.95,3.0);studio.add(column);
  const cameraBody=box(studio,[.76,.48,.54],mat("#202a2e",.38,.28),[3.15,.12,3.0],false);
  cameraBody.rotation.y=-.35;
  const lens=new THREE.Mesh(new THREE.CylinderGeometry(.19,.22,.36,24),mat("#46545a",.32,.48));
  lens.rotation.x=Math.PI/2;lens.position.set(3.15,.12,3.34);studio.add(lens);
}
function createArenaSet(arena:THREE.Group):ArenaScreenSurface{
  const floor=mat("#303b3f",.92),concrete=mat("#657276",.92),dark=mat("#1c2b31",.9),gold=mat("#d7b76e",.48,.28);
  const f=new THREE.Mesh(new THREE.PlaneGeometry(38,44),floor);f.rotation.x=-Math.PI/2;f.position.set(0,-2.1,-3);arena.add(f);
  // Raise the enclosed arena roof substantially for the Mora welcome wide shot.
  box(arena,[36,21.5,.7],concrete,[0,8.55,-18],false);
  box(arena,[.7,21.5,40],dark,[-18,8.55,-3],false);box(arena,[.7,21.5,40],dark,[18,8.55,-3],false);
  box(arena,[52,1.25,66],mat("#354447",.96),[0,19.8,-3],false);
  box(arena,[36,.22,1.0],gold,[0,18.95,-3],false);
  for(const x of [-13,-8,-3,3,8,13])box(arena,[.12,.12,34],gold,[x,18.97,-3],false);
  // Lower bracket title and screen.
  const title=textTexture(["LOWER BRACKET"],"#18372d","#d7b76e",96);
  plane(arena,8.5,1.3,new THREE.MeshBasicMaterial({map:title,toneMapped:false}),[0,9.8,-17.52]);
  box(arena,[22,10.5,.75],mat("#172b33",.42,.22),[0,6.7,-17.3],false);
  box(arena,[20.8,9.3,.15],dark,[0,6.7,-16.82],false);
  const screenCanvas=document.createElement("canvas");screenCanvas.width=1100;screenCanvas.height=650;
  const screenCtx=screenCanvas.getContext("2d");if(!screenCtx)throw new Error("No se pudo crear la pantalla de lower bracket.");
  const screenTexture=new THREE.CanvasTexture(screenCanvas);screenTexture.colorSpace=THREE.SRGBColorSpace;
  const screen=plane(arena,19.8,8.4,new THREE.MeshBasicMaterial({map:screenTexture,toneMapped:false}),[0,6.7,-16.70]);
  drawArenaScreen(screenCtx,screenCanvas,screenTexture,"Esperando partida",0,0);void screen;
  // Side light towers; no seating or dominant bleachers.
  for(const x of [-16.5,16.5]){
    box(arena,[.55,7.5,.7],gold,[x,2.0,-8],false);
    for(let i=0;i<4;i++)box(arena,[.75,.28,.9],mat("#f4e2b6",.36),[x,5.1-i*.92,-8],false);
  }
  const stage=box(arena,[25,.38,8.5],mat("#1c4033"),[0,-1.75,-10.3],false);
  box(arena,[23,.12,7.8],gold,[0,-1.51,-10.3],false);void stage;
  const buffet=box(arena,[3.3,1.15,1.4],mat("#705039"),[-14.2,-1.25,-1.8],false);
  const tray=box(arena,[2.9,.08,1.2],mat("#d8d2c5"),[-14.2,-.63,-1.8],false);void buffet;void tray;
  for(let i=0;i<4;i++)box(arena,[.30,.28,.28],i%2?mat("#c76c42"):mat("#e2bd75"),[-15.25+i*.7,-.43,-1.8],false);
  return {mesh:screen,canvas:screenCanvas,context:screenCtx,texture:screenTexture};
}
function drawArenaScreen(ctx:CanvasRenderingContext2D,canvas:HTMLCanvasElement,texture:THREE.CanvasTexture,productName:string,round:number,rivalScore:number,teamScore:number,complete:boolean){
  const g=ctx.createLinearGradient(0,0,canvas.width,canvas.height);
  g.addColorStop(0,"#142d3c");g.addColorStop(.52,"#174e43");g.addColorStop(1,"#101e2b");
  ctx.fillStyle=g;ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.strokeStyle="#d7b76e";ctx.lineWidth=12;ctx.strokeRect(18,18,canvas.width-36,canvas.height-36);
  ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#d7b76e";ctx.font="900 42px Arial";
  ctx.fillText("INGREDORA CREATORS CHAMPIONSHIP",canvas.width/2,70,canvas.width*.92);
  ctx.fillStyle="#fffaf0";ctx.font="900 44px Arial Black,Arial";
  ctx.fillText(round?"RONDA "+round+"/3 · "+productName.toUpperCase():"MARCADOR GENERAL",canvas.width/2,142,canvas.width*.92);
  ctx.fillStyle=complete?"#f1d28b":"#a8dfc0";ctx.font="900 34px Arial";
  ctx.fillText(complete?"RESULTADO DE RONDA":"PUNTAJE PARCIAL",canvas.width/2,218);
  ctx.fillStyle="#17313b";ctx.fillRect(58,260,430,300);ctx.fillRect(612,260,430,300);
  ctx.strokeStyle="#d7b76e";ctx.lineWidth=5;ctx.strokeRect(58,260,430,300);ctx.strokeRect(612,260,430,300);
  ctx.fillStyle="#e6c780";ctx.font="900 32px Arial";ctx.fillText("LAS GEMELAS",273,313);
  ctx.fillStyle="#fffaf0";ctx.font="900 158px Arial Black,Arial";ctx.fillText(String(rivalScore),273,433);
  ctx.fillStyle="#d7b76e";ctx.font="900 30px Arial";ctx.fillText("DEL SABOR",273,516);
  ctx.fillStyle="#e6c780";ctx.font="900 32px Arial";ctx.fillText("ENTRE PARTIDAS",827,313);
  ctx.fillStyle="#fffaf0";ctx.font="900 158px Arial Black,Arial";ctx.fillText(String(teamScore),827,433);
  ctx.fillStyle="#d7b76e";ctx.font="900 30px Arial";ctx.fillText("INGREDORA",827,516);
  ctx.fillStyle="#fffaf0";ctx.font="900 40px Arial";ctx.fillText("VS",canvas.width/2,414);
  ctx.fillStyle="#d5e6e3";ctx.font="800 30px Arial";
  ctx.fillText(complete?"ACUMULADO ACTUALIZADO":"PUNTAJE EN VIVO",canvas.width/2,610,canvas.width*.92);
  texture.needsUpdate=true;
}

function createMemoryProps():{root:THREE.Group;child:DinerRig;grandma:ExtraRig}{
  const props=new THREE.Group();
  const wood=mat("#986744",.9),paleWood=mat("#c49b6c",.86),cream=mat("#f4e5c8",.94);
  const lemon=mat("#e9d044",.62),zest=mat("#e8c52d",.64),metal=mat("#b3b7ad",.38,.28);
  const cupboard=mat("#8d684c",.84),tile=mat("#f0dfc7",.9);
  // Warm, modest family kitchen: tiled wall, wooden cupboards and a small stove.
  box(props,[8.8,6.2,.26],tile,[0,1.0,-12.25],false);
  for(let row=0;row<3;row++)for(let col=0;col<7;col++){
    box(props,[1.22,.035,.025],mat("#d2bfa2",.9),[-3.66+col*1.22,-.85+row*.88,-12.08],false);
    box(props,[.035,.85,.025],mat("#d2bfa2",.9),[-3.05+col*1.22,-.41+row*.88,-12.08],false);
  }
  box(props,[7.2,.22,.50],wood,[0,2.88,-11.90],false);
  for(const x of [-2.45,-.85,.85,2.45]){
    box(props,[1.35,.9,.34],cupboard,[x,3.42,-11.75],false);
    box(props,[.08,.08,.08],metal,[x,3.4,-11.54],false);
  }
  box(props,[1.45,1.12,.74],mat("#e7e2d5",.72),[-2.55,-.92,-11.70],false);
  box(props,[1.20,.12,.66],metal,[-2.55,-.33,-11.30],false);
  // Grandma and child stand on the far side of the table, facing each other.
  const child=createDiner("valentina",-.98,-10.28,0,false,true,false,false,false,true,true,true,false);
  child.root.scale.setScalar(.54);
  box(child.root,[.48,.68,.075],mat("#f4e8cf",.94),[0,2.10,.315],false);
  box(child.root,[.18,.12,.10],mat("#d9bf87",.82),[0,2.47,.37],false);
  props.add(child.root);
  const grandma=createExtra("abuela",1.06,-10.28);
  grandma.root.scale.setScalar(.60);
  props.add(grandma.root);
  // Large wooden work table, scaled to a child and an adult standing side by side.
  box(props,[4.35,.16,1.48],paleWood,[0,-.58,-8.98],false);
  for(const x of [-1.94,1.94])for(const z of [-.55,.55])
    box(props,[.15,1.12,.15],wood,[x,-1.19,-8.98+z],false);
  box(props,[.78,.10,.72],cream,[-.55,-.445,-8.95],false);
  // Whole lemon, fresh zest, hand grater and a little dough bowl make the recipe lesson explicit.
  const whole=new THREE.Mesh(new THREE.IcosahedronGeometry(.27,1),lemon);
  whole.scale.set(1.28,.78,.80);whole.position.set(-1.35,-.24,-8.95);props.add(whole);
  const half=new THREE.Mesh(new THREE.CylinderGeometry(.20,.20,.075,10),zest);
  half.rotation.x=Math.PI/2;half.position.set(-.86,-.33,-8.55);props.add(half);
  const bowl=new THREE.Mesh(new THREE.SphereGeometry(.38,10,6,0,Math.PI*2,0,Math.PI/2),cream);
  bowl.position.set(.22,-.43,-8.97);props.add(bowl);
  const dough=new THREE.Mesh(new THREE.IcosahedronGeometry(.23,1),mat("#e8d6b8",.94));
  dough.scale.set(1.25,.48,.85);dough.position.set(.20,-.22,-8.96);props.add(dough);
  const grater=new THREE.Group();grater.position.set(.98,-.27,-8.77);grater.rotation.z=-.22;props.add(grater);
  box(grater,[.18,.54,.10],metal,[0,0,0],false);
  box(grater,[.22,.08,.13],mat("#8b6447",.8),[0,-.30,0],false);
  for(let i=0;i<5;i++)for(let j=0;j<2;j++){
    const hole=new THREE.Mesh(new THREE.SphereGeometry(.018,5,4),mat("#e5e8df",.45,.22));
    hole.position.set((j-.5)*.07,(i-2)*.075,.055);grater.add(hole);
  }
  // Clearly separated jars for lemon essence and vanilla; no unreadable pseudo-labels.
  for(const [x,color] of [[1.55,"#e4d7b5"],[1.98,"#b88d53"]] as [number,string][]){
    const jar=new THREE.Mesh(new THREE.CylinderGeometry(.09,.12,.32,8),mat(color,.55));
    jar.position.set(x,-.26,-8.98);props.add(jar);
    const lid=new THREE.Mesh(new THREE.CylinderGeometry(.10,.10,.045,8),metal);
    lid.position.set(x,-.07,-8.98);props.add(lid);
  }
  // Grandma guides Valentina's hand toward the grater; a small lemon stays in the child's hand.
  const childLemon=new THREE.Mesh(new THREE.IcosahedronGeometry(.14,1),lemon);
  childLemon.scale.set(1.2,.76,.78);childLemon.position.set(-.10,-.66,.10);child.leftArm.add(childLemon);
  const spoon=new THREE.Mesh(new THREE.CylinderGeometry(.025,.035,.34,7),metal);
  spoon.position.set(.07,-.91,.12);spoon.rotation.z=.48;grandma.rightArm.add(spoon);
  props.visible=false;
  return {root:props,child,grandma};
}

function createKitchenSet(kitchen:THREE.Group){
  const wall=mat("#e4d9c6",.94),concrete=mat("#aab4ac",.94),wood=mat("#b17b50",.86),green=mat("#738e65",.92);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(28,24),mat("#c5b79e",.95));floor.rotation.x=-Math.PI/2;floor.position.set(0,-2.10,-2);kitchen.add(floor);
  box(kitchen,[24,12,.45],wall,[0,4,-12],false);
  box(kitchen,[.35,11,22],concrete,[-12,3.5,-2],false);box(kitchen,[.35,11,22],concrete,[12,3.5,-2],false);
  // Tall daylight window and a clean, sunny brutalist loft kitchen.
  box(kitchen,[10,5.6,.18],mat("#78c1df",.3),[0,5.3,-11.72],false);
  for(const x of [-5,0,5])box(kitchen,[.12,5.65,.18],mat("#f5eee0",.6),[x,5.3,-11.58],false);
  box(kitchen,[10,.12,.25],mat("#f5eee0",.6),[0,5.3,-11.55],false);
  box(kitchen,[24,1.5,.9],wood,[0,-.8,-7.2],false);
  box(kitchen,[23,.12,.95],concrete,[0,.02,-7.0],false);
  for(let i=0;i<8;i++)box(kitchen,[.08,1.20,.08],wood,[-10+i*2.85,-.75,-6.7],false);
  for(const x of [-8,-4,4,8])box(kitchen,[3.2,.16,.32],green,[x,1.65,-7.5],false);
  // A visible tasting station anchors the action: numbered jars, a tray, notebook and timer.
  // Lower the tasting table so it never rises into faces on vertical close-ups.
  box(kitchen,[6.1,.18,2.05],wood,[0,-.68,.72],false);
  for(const x of [-2.72,2.72])for(const z of [-.68,.68])
    box(kitchen,[.14,1.22,.14],wood,[x,-1.34,.72+z],false);
  box(kitchen,[2.28,.075,.85],mat("#d8d1c2",.82),[0,-.57,.68],false);
  const jarColors=["#b77c43","#8eaa67","#e8d04c"];
  for(let i=0;i<3;i++){
    const x=-.78+i*.78;
    const glass=new THREE.MeshPhysicalMaterial({color:"#dcebe2",roughness:.18,transparent:true,opacity:.42,transmission:.20});
    const jar=new THREE.Mesh(new THREE.CylinderGeometry(.16,.18,.48,10),glass);jar.position.set(x,-.32,.65);kitchen.add(jar);
    const contents=new THREE.Mesh(new THREE.CylinderGeometry(.145,.16,.25,8),mat(jarColors[i],.92));contents.position.set(x,-.42,.65);kitchen.add(contents);
    const lid=new THREE.Mesh(new THREE.CylinderGeometry(.19,.19,.07,10),mat(i===2?"#e6c744":"#8a6b48",.68));lid.position.set(x,-.045,.65);kitchen.add(lid);
    const number=makeTexture((ctx,w,h)=>{ctx.fillStyle="#f5f0df";ctx.fillRect(0,0,w,h);ctx.fillStyle="#425447";ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="900 58px Arial";ctx.fillText("MUESTRA "+(i+1),w/2,h/2);},300,90);
    plane(kitchen,.45,.13,new THREE.MeshBasicMaterial({map:number,toneMapped:false}),[x,-.60,.90]);
  }
  // Bruno's paper is flat on the table, not standing upright in anyone's face.
  box(kitchen,[.66,.025,.88],mat("#d8c7a5",.94),[-2.18,-.535,.64],false);
  for(let i=0;i<5;i++)box(kitchen,[.44,.012,.035],mat("#718071",.9),[-2.18,-.515,.34+i*.14],false);
  const title=makeTexture((ctx,w,h)=>{
    const g=ctx.createLinearGradient(0,0,w,h);g.addColorStop(0,"#194d37");g.addColorStop(1,"#102d24");
    ctx.fillStyle=g;ctx.fillRect(0,0,w,h);ctx.strokeStyle="#d7b76e";ctx.lineWidth=9;ctx.strokeRect(10,10,w-20,h-20);
    ctx.fillStyle="#fff8e9";ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.font="900 62px Arial Black,Arial";ctx.fillText("ENTRENAMIENTO A CIEGAS",w/2,h/2,w*.9);
  },1000,210);
  plane(kitchen,4.8,1.0,new THREE.MeshBasicMaterial({map:title,toneMapped:false}),[0,2.85,-11.68]);
  // The table timer is removed because it blocked Tomás in his close-up.
  for(const x of [-9,9]){
    const plant=new THREE.Mesh(new THREE.IcosahedronGeometry(.8,1),mat("#73936c",.96));plant.position.set(x,-.9,-5.0);plant.scale.set(1,1.5,.9);kitchen.add(plant);
  }
}

function createEpisodeSet():EpisodeSet{
  const scene=new THREE.Scene();scene.background=new THREE.Color("#a5d5ed");scene.fog=new THREE.Fog("#d7edf4",92,190);
  scene.add(new THREE.HemisphereLight(0xf6fbef,0x75816b,2.25));
  const sun=new THREE.DirectionalLight(0xffe5bf,3.15);sun.position.set(-14,24,18);sun.castShadow=true;scene.add(sun);
  const fill=new THREE.DirectionalLight(0xc8eaff,1.9);fill.position.set(16,13,-18);scene.add(fill);
  const memoryWarm=new THREE.PointLight("#ffc47e",1.45,10,1.7);memoryWarm.position.set(0,3.0,-9.3);scene.add(memoryWarm);
  const intro=new THREE.Group(),studio=new THREE.Group(),arena=new THREE.Group(),kitchen=new THREE.Group();scene.add(intro,studio,arena,kitchen);
  createIntroSet(intro);createStudioSet(studio);const arenaScreen=createArenaSet(arena);createKitchenSet(kitchen);
  const actors:DinerRig[]=[];const names:DinnerSpeaker[]=["bruno","martina","tomas","valentina","ernesto"];
  names.forEach(name=>{
    const actor=createDiner(name,0,0,0,false,true,false,false,false,true,name==="martina"||name==="valentina",true,name==="martina"||name==="valentina");
    actor.root.scale.setScalar(.72);if(name==="martina"||name==="valentina")actor.head.scale.setScalar(.92);
    if(name==="bruno"){
      const bottle=new THREE.Group();bottle.position.set(.05,-.93,.13);actor.rightArm.add(bottle);
      const glass=new THREE.Mesh(new THREE.CylinderGeometry(.075,.09,.23,8),new THREE.MeshPhysicalMaterial({color:"#d9e9df",roughness:.2,transparent:true,opacity:.48}));
      bottle.add(glass);const lid=new THREE.Mesh(new THREE.CylinderGeometry(.085,.085,.045,8),mat("#9d8052",.65));lid.position.y=.137;bottle.add(lid);
      const liquid=new THREE.Mesh(new THREE.CylinderGeometry(.065,.077,.11,8),mat("#ad8a58",.9));liquid.position.y=-.035;bottle.add(liquid);
    }
    if(name==="martina"){
      const clipboard=new THREE.Group();clipboard.position.set(-.05,-.90,.42);actor.leftArm.add(clipboard);
      box(clipboard,[.36,.48,.045],mat("#a77b4e",.85),[0,0,0],false);
      box(clipboard,[.30,.39,.018],mat("#f0e8d8",.95),[0,0,.03],false);
      for(let i=0;i<4;i++)box(clipboard,[.22,.012,.01],mat("#83907b",.9),[0,.11-i*.075,.043],false);
    }
    scene.add(actor.root);actors.push(actor);
  });
  const extras:ExtraRig[]=[createExtra("mora",0,0),createExtra("mili",0,0),createExtra("meli",0,0)];
  extras.forEach(extra=>{extra.root.scale.setScalar(.72);scene.add(extra.root);});
  const stations=[createStation("ENTRE PARTIDAS",-8.2),createStation("LAS GEMELAS DEL SABOR",7.3)];stations.forEach(station=>arena.add(station.root));
  const products=createProducts();arena.add(products);
  const memory=createMemoryProps();kitchen.add(memory.root);
  const valentina=actors.find(a=>a.name==="valentina");
  const blindfold=box(valentina!.head,[.92,.19,.82],mat("#b84e43",.88),[0,.08,.43],false);blindfold.visible=false;
  intro.visible=true;studio.visible=false;arena.visible=false;kitchen.visible=false;
  return {scene,intro,studio,arena,kitchen,actors,extras,stations,products,memoryProps:memory.root,
    arenaScreen,trainingBlindfold:blindfold,memoryChild:memory.child,memoryGrandma:memory.grandma};
}

function placeCast(set:EpisodeSet,zone:Season3Episode4Zone,typing=false){
  const studioPos:Record<string,[number,number]>={bruno:[0,-.95],martina:[-1.35,-.95],tomas:[2.65,-.95],valentina:[1.4,-.95],ernesto:[-2.7,-.95],mora:[2.75,-.95],mili:[0,0],meli:[0,0],abuela:[0,0]};
  const arenaPos:Record<string,[number,number]>={bruno:[-11.2,2.9],martina:[-10.0,4.0],tomas:[-7.0,4.0],valentina:[-8.8,2.9],ernesto:[-5.5,2.9],mora:[0,4.8],mili:[5.8,2.9],meli:[8.3,2.9],abuela:[0,0]};
  const kitchenPos:Record<string,[number,number]>={bruno:[-2.2,-1.15],martina:[-3.15,-.15],tomas:[2.2,-1.15],valentina:[0,-.65],ernesto:[3.15,-.15],mora:[0,0],mili:[0,0],meli:[0,0],abuela:[0,0]};
  const positions=zone==="arena"?arenaPos:zone==="kitchen"?kitchenPos:studioPos;
  for(const actor of set.actors){
    const [x,z]=positions[actor.name];actor.x=x;actor.z=z;actor.root.position.set(x,-1.92,z);
    actor.root.rotation.y=zone==="arena"&&typing?Math.PI:0;actor.root.visible=zone!=="intro";
  }
  for(const extra of set.extras){
    const [x,z]=positions[extra.name];extra.x=x;extra.z=z;extra.root.position.set(x,-1.92,z);
    extra.root.rotation.y=extra.name!=="mora"&&zone==="arena"&&typing?Math.PI:0;
    extra.root.visible=zone==="arena";
  }
  set.trainingBlindfold.visible=zone==="kitchen"&&Boolean(typing);
}

function findActor(set:EpisodeSet,name:Season3Episode4Speaker|undefined,memory=false):CastRig|undefined{
  if(!name)return undefined;
  if(memory){
    if(name==="valentina")return set.memoryChild;
    if(name==="abuela")return set.memoryGrandma;
  }
  return set.actors.find(a=>a.name===name)??set.extras.find(a=>a.name===name);
}

function animateActors(set:EpisodeSet,cue:Season3Episode4Cue|undefined,time:number,typing:boolean){
  const memoryScene=cue?.shot==="memory-kitchen";
  const all:CastRig[]=memoryScene?[set.memoryChild,set.memoryGrandma]:[...set.actors,...set.extras];
  all.forEach((actor,index)=>{
    const talking=actor.name===cue?.speaker,phase=index*.77;
    const isTypist=typing&&(actor.name==="valentina"||actor.name==="meli");
    const progress=cue?Math.max(0,Math.min(.999,(time-cue.start)/Math.max(.1,cue.end-cue.start))):0;
    const syllables=cue?.text.toLowerCase().match(/[aeiouáéíóúü]/g)?.length??2;
    const open=talking?.035+Math.pow(Math.max(0,Math.sin(progress*Math.max(2,syllables)*Math.PI*2)),.8)*.40:.025;
    actor.mouth.scale.set(1,open,1);
    actor.head.rotation.y=THREE.MathUtils.lerp(actor.head.rotation.y,cue?.look===actor.name?-.04:Math.sin(time*.38+phase)*.014,.12);
    actor.head.rotation.x=isTypist?.12:(talking?Math.sin(time*3+phase)*.018:Math.sin(time*.6+phase)*.008);
    const celebrating=["82-mora-time-havanna","83-mora-gemelas-score","84-mora-entre-score","mora-result-final-1","mora-result-final-2"].includes(cue?.id??"");
    const finalOutro=cue?.id==="studio-outro";
    const isTeam=actor.name!=="mora"&&actor.name!=="mili"&&actor.name!=="meli"&&actor.name!=="abuela";
    const dance=(celebrating||finalOutro)&&isTeam,clapping=false;
    const amp=dance?.82:(talking?.075:.022);
    actor.leftArm.rotation.z=clapping?-.48+Math.sin(time*12+phase)*.70:(dance?-1.05-Math.sin(time*8+phase)*.38:-.05-Math.sin(time*1.6+phase)*amp);
    actor.rightArm.rotation.z=clapping?.48-Math.sin(time*12+phase)*.70:(dance?1.05+Math.sin(time*8+phase+.6)*.38:.05+Math.sin(time*1.6+phase+.6)*amp);
    actor.leftArm.rotation.x=clapping?-.72:(isTypist?-.58+Math.sin(time*14+phase)*.035:-.08);
    actor.rightArm.rotation.x=clapping?-.72:(isTypist?-.66+Math.sin(time*15+phase+.6)*.035:-.08);
    if(actor.leftLeg&&actor.rightLeg){
      actor.leftLeg.rotation.x=Math.sin(time*.7+phase)*.012;
      actor.rightLeg.rotation.x=Math.sin(time*.7+phase+Math.PI)*.012;
    }
    actor.root.position.y=-1.92+(dance?Math.abs(Math.sin(time*8+phase))*.30:(clapping?Math.abs(Math.sin(time*12+phase))*.055:Math.abs(Math.sin(time*.75+phase))*.006));
    if(dance&&actor.leftLeg&&actor.rightLeg){actor.leftLeg.rotation.x=Math.sin(time*8+phase)*.48;actor.rightLeg.rotation.x=Math.sin(time*8+phase+Math.PI)*.48;}
  });
  if(memoryScene){
    // Grandma demonstrates the grater while little Valentina follows her hand.
    set.memoryGrandma.rightArm.rotation.z=-.58+Math.sin(time*2.6)*.08;
    set.memoryGrandma.rightArm.rotation.x=-.54;
    set.memoryGrandma.leftArm.rotation.z=.34;
    set.memoryChild.rightArm.rotation.z=.42+Math.sin(time*2.6+.5)*.08;
    set.memoryChild.rightArm.rotation.x=-.48;
    set.memoryChild.leftArm.rotation.z=-.30;
    set.memoryChild.head.rotation.y=.18;
  }
}

function cameraFor(camera:THREE.PerspectiveCamera,actor:CastRig|undefined,shot:string){
  if(shot==="kitchen-wide"){camera.position.set(0,5.8,13.5);camera.lookAt(0,.55,-1.0);camera.fov=52;}
  else if(shot==="memory-kitchen"){camera.position.set(0,4.5,.65);camera.lookAt(0,.55,-9.15);camera.fov=50;}
  else if(shot==="building-exterior"){camera.position.set(0,12.2,26);camera.lookAt(0,12.8,-13.3);camera.fov=50.5;}
  else if(shot==="intro-wide"||shot==="episode-card"){camera.position.set(0,14.8,43.5);camera.lookAt(0,12.2,-13.3);camera.fov=50.5;}
  else if(shot==="studio-interior-wide"){camera.position.set(0,2.8,5.25);camera.lookAt(0,.65,-.95);camera.fov=78;}
  else if(shot==="team-celebration"){camera.position.set(-8.6,4.7,14.0);camera.lookAt(-8.6,.20,-.4);camera.fov=52;}
  else if(shot==="studio-speaker"&&actor){
    const bounds=new THREE.Box3().setFromObject(actor.root),center=bounds.getCenter(new THREE.Vector3());
    // z=4.82 is inside the studio, behind the glass front at z=5.64.
    camera.position.set(center.x+.18,center.y+.86,4.82);
    camera.lookAt(center.x,center.y+.18,center.z);camera.fov=51;
  }else if(shot==="studio-phone-call"){
    camera.position.set(-1.15,.52,2.72);camera.lookAt(-1.15,.31,.48);camera.fov=30;
  }
  else if(shot==="studio-wide"){camera.position.set(0,1.22,5.22);camera.lookAt(0,1.12,-.6);camera.fov=70;}
  else if(shot==="arena-wide"){camera.position.set(0,10.8,30);camera.lookAt(0,4.9,-9.5);camera.fov=64;}
  else if(shot==="ep-station"){camera.position.set(-8.3,11.5,16.5);camera.lookAt(-8.3,-.1,.1);camera.fov=50;}
  else if(shot==="rival-station"){camera.position.set(7.2,11.5,16.5);camera.lookAt(7.2,-.1,.1);camera.fov=50;}
  else if(shot==="match-screen"){camera.position.set(0,.1,1.3);camera.lookAt(0,.2,-9.0);camera.fov=39;}
  else if(shot==="memory-product"){camera.position.set(0,2.1,3.4);camera.lookAt(0,-.25,-8.7);camera.fov=39;}
  else if(shot==="team-overhead"){camera.position.set(0,12.2,5.8);camera.lookAt(0,-1.75,0);camera.fov=68;}
  else if(shot==="speaker"&&actor){
    const bounds=new THREE.Box3().setFromObject(actor.root);
    const center=bounds.getCenter(new THREE.Vector3());
    camera.position.set(center.x+.28,center.y+1.05,center.z+9.4);
    camera.lookAt(center.x,center.y+.18,center.z);camera.fov=36;
  }
  else if(actor){
    const bounds=new THREE.Box3().setFromObject(actor.root);
    if(!bounds.isEmpty()){
      const size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3()),fov=35;
      const distance=Math.max(9.6,(size.y*.5)/Math.tan(THREE.MathUtils.degToRad(fov*.5))*1.36);
      camera.position.set(center.x+.30,center.y+.28,center.z+distance);camera.lookAt(center.x,center.y,center.z);camera.fov=fov;
    }else{camera.position.set(actor.x+.3,2,actor.z+9.5);camera.lookAt(actor.x,0,actor.z);camera.fov=35;}
  }else{camera.position.set(0,2.1,9.5);camera.lookAt(0,0,0);camera.fov=36;}
  camera.updateProjectionMatrix();
}

function drawMemoryOverlay(ctx:CanvasRenderingContext2D,pkg:Season3Episode4Package,time:number){
  const memoryCues=pkg.dialogue.filter(item=>item.zone==="kitchen"&&item.shot==="memory-kitchen");
  if(!memoryCues.length)return;
  const start=Math.min(...memoryCues.map(item=>item.start)),end=Math.max(...memoryCues.map(item=>item.end));
  if(time<start||time>end)return;
  const scale=pkg.width/720;ctx.save();
  const wash=ctx.createLinearGradient(0,0,pkg.width,pkg.height);wash.addColorStop(0,"rgba(130,70,25,.12)");wash.addColorStop(1,"rgba(255,205,120,.06)");
  ctx.fillStyle=wash;ctx.fillRect(0,0,pkg.width,pkg.height);
  ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.fillStyle="rgba(255,242,210,.94)";ctx.fillRect(pkg.width*.12,pkg.height*.055,pkg.width*.76,pkg.height*.055);
  ctx.strokeStyle="rgba(132,82,39,.55)";ctx.lineWidth=1.5*scale;ctx.strokeRect(pkg.width*.12,pkg.height*.055,pkg.width*.76,pkg.height*.055);
  ctx.fillStyle="#70421f";ctx.font="900 "+Math.round(18*scale)+"px Arial";
  ctx.fillText("RECUERDO · LA COCINA DE LA ABUELA",pkg.width/2,pkg.height*.083);ctx.restore();
}

function drawCaptions(ctx:CanvasRenderingContext2D,pkg:Season3Episode4Package,time:number){
  const cue=pkg.dialogue.find(item=>time>=item.start&&time<=item.end);
  if(!cue||!cue.text.trim())return;
  const labels:Record<Season3Episode4Speaker,string>={
    bruno:"BRUNO",martina:"MARTINA",tomas:"TOMÁS",valentina:"VALENTINA",ernesto:"ERNESTO",
    mora:"MORA",mili:"MILI · LAS GEMELAS DEL SABOR",meli:"MELI · LAS GEMELAS DEL SABOR",abuela:"ABUELA"
  };
  const scale=pkg.width/720,maxWidth=pkg.width*.88;let font=27*scale;
  const wrap=()=>{ctx.font="900 "+Math.round(font)+"px Arial";const result:string[]=[];let line="";
    for(const word of cue.text.split(/\s+/)){const next=line?line+" "+word:word;
      if(ctx.measureText(next).width>maxWidth&&line){result.push(line);line=word;}else line=next;}
    if(line)result.push(line);return result;};
  let wrapped=wrap();while(wrapped.length>2&&font>18*scale){font-=1*scale;wrapped=wrap();}
  const nameY=pkg.height*.875,firstY=pkg.height*.912,lineH=30*scale;
  ctx.save();ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="rgba(4,12,15,.84)";
  ctx.fillRect(pkg.width*.045,pkg.height*.858,pkg.width*.91,pkg.height*.13);
  ctx.fillStyle="#dfc37e";ctx.font="900 "+Math.round(15*scale)+"px Arial";
  ctx.fillText(labels[cue.speaker],pkg.width/2,nameY);
  ctx.fillStyle="#fffaf0";ctx.font="900 "+Math.round(font)+"px Arial";
  ctx.lineWidth=5*scale;ctx.strokeStyle="rgba(0,0,0,.82)";
  wrapped.slice(0,2).forEach((line,index)=>{ctx.strokeText(line,pkg.width/2,firstY+index*lineH);ctx.fillText(line,pkg.width/2,firstY+index*lineH);});
  ctx.restore();
}
function drawEpisodeCard(ctx:CanvasRenderingContext2D,pkg:Season3Episode4Package,time:number){
  const cue=pkg.dialogue.find(item=>item.id==="episode-card");
  if(!cue||time<cue.start||time>cue.end)return;
  const scale=pkg.width/720,progress=(time-cue.start)/Math.max(.1,cue.end-cue.start);
  const alpha=Math.max(0,Math.min(1,progress/.09,(1-progress)/.10));
  ctx.save();ctx.globalAlpha=alpha;
  const bg=ctx.createLinearGradient(0,0,pkg.width,pkg.height);bg.addColorStop(0,"#0b241b");bg.addColorStop(.55,"#174331");bg.addColorStop(1,"#081b16");
  ctx.fillStyle=bg;ctx.fillRect(0,0,pkg.width,pkg.height);
  // Restrained gold frame, a readable title hierarchy and ample negative space.
  ctx.strokeStyle="#d7b76e";ctx.lineWidth=3*scale;ctx.strokeRect(pkg.width*.075,pkg.height*.245,pkg.width*.85,pkg.height*.51);
  ctx.strokeStyle="rgba(215,183,110,.45)";ctx.lineWidth=1.2*scale;
  ctx.strokeRect(pkg.width*.095,pkg.height*.265,pkg.width*.81,pkg.height*.47);
  ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#e3c57c";
  ctx.font="900 "+Math.round(23*scale)+"px Arial";ctx.fillText("INGREDORA ORIGINALS",pkg.width/2,pkg.height*.355);
  ctx.fillStyle="#fffaf0";ctx.font="900 "+Math.round(48*scale)+"px Arial Black,Arial";
  ctx.fillText("ENTRE PARTIDAS",pkg.width/2,pkg.height*.455);
  ctx.fillStyle="#e3c57c";ctx.font="800 "+Math.round(20*scale)+"px Arial";
  ctx.fillText("TEMPORADA 3  ·  EPISODIO 4",pkg.width/2,pkg.height*.535);
  ctx.fillStyle="#fffaf0";ctx.font="900 "+Math.round(31*scale)+"px Arial";
  ctx.fillText("LAS GEMELAS DEL SABOR",pkg.width/2,pkg.height*.625);
  ctx.restore();
}

function drawOutroCard(ctx:CanvasRenderingContext2D,pkg:Season3Episode4Package,time:number){
  const start=pkg.endCardStart,end=start+2.7;
  if(time<start||time>end)return;
  const scale=pkg.width/720,alpha=Math.max(0,Math.min(1,(time-start)/.22,(end-time)/.22));
  ctx.save();ctx.globalAlpha=alpha;
  const bg=ctx.createLinearGradient(pkg.width,0,0,pkg.height);bg.addColorStop(0,"#0a2119");bg.addColorStop(.55,"#16412f");bg.addColorStop(1,"#071a14");
  ctx.fillStyle=bg;ctx.fillRect(0,0,pkg.width,pkg.height);
  ctx.strokeStyle="#d7b76e";ctx.lineWidth=3*scale;ctx.strokeRect(pkg.width*.075,pkg.height*.265,pkg.width*.85,pkg.height*.47);
  ctx.strokeStyle="rgba(215,183,110,.45)";ctx.lineWidth=1.2*scale;ctx.strokeRect(pkg.width*.095,pkg.height*.285,pkg.width*.81,pkg.height*.43);
  ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#d7b76e";ctx.font="900 "+Math.round(22*scale)+"px Arial";
  ctx.fillText("INGREDORA ORIGINALS",pkg.width/2,pkg.height*.37);
  ctx.fillStyle="#fffaf0";ctx.font="900 "+Math.round(43*scale)+"px Arial Black,Arial";
  ctx.fillText("ENTRE PARTIDAS",pkg.width/2,pkg.height*.46);
  ctx.fillStyle="#e3c57c";ctx.font="800 "+Math.round(19*scale)+"px Arial";
  ctx.fillText("TEMPORADA 3  ·  EPISODIO 4",pkg.width/2,pkg.height*.535);
  ctx.fillStyle="#fffaf0";ctx.font="900 "+Math.round(28*scale)+"px Arial";
  ctx.fillText("LAS GEMELAS DEL SABOR",pkg.width/2,pkg.height*.62);
  ctx.fillStyle="#e3c57c";ctx.font="800 "+Math.round(18*scale)+"px Arial";
  ctx.fillText("CONTINUARÁ…",pkg.width/2,pkg.height*.68);
  ctx.restore();
}

function drawScore(ctx:CanvasRenderingContext2D,pkg:Season3Episode4Package,time:number){
  const round=pkg.rounds.filter(item=>time>=item.start).slice(-1)[0];
  const complete=Boolean(round&&time>=round.end);
  const rival=round?(complete?round.rivalTotal:round.rivalTotal-round.rivalPoints):0;
  const team=round?(complete?round.teamTotal:round.teamTotal-round.teamPoints):0;
  const x=pkg.width*.055,y=pkg.height*.025,w=pkg.width*.89,h=pkg.height*.145,scale=pkg.width/720;
  ctx.save();ctx.fillStyle="rgba(7,20,28,.96)";ctx.fillRect(x,y,w,h);ctx.strokeStyle="#d7b76e";ctx.lineWidth=2*scale;ctx.strokeRect(x,y,w,h);
  ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#e8c97e";ctx.font="900 "+Math.round(13*scale)+"px Arial";
  ctx.fillText(round?"RONDA "+round.roundIndex+"/3 · "+(complete?"PARCIAL ACTUALIZADO":"EN JUEGO"):"MARCADOR",pkg.width/2,y+h*.18);
  ctx.fillStyle="#fffaf0";ctx.font="900 "+Math.round(25*scale)+"px Arial";
  ctx.fillText("GEMELAS "+rival+"     —     ENTRE PARTIDAS "+team,pkg.width/2,y+h*.57);
  ctx.fillStyle="#d7b76e";ctx.font="800 "+Math.round(14*scale)+"px Arial";ctx.fillText("PUNTAJE ACUMULADO",pkg.width/2,y+h*.84);
  ctx.restore();
}

export async function renderEntrePartidasSeason3Episode4ToMP4(pkg:Season3Episode4Package,onProgress:(progress:Season3Episode4Progress)=>void,signal?:AbortSignal):Promise<Blob>{
  if(pkg.schemaVersion!==1||pkg.engineVersion!=="entre-partidas-season3-episode4-1.0.0"||pkg.chapterNumber!==4||pkg.chapterTitle!=="Las Gemelas del Sabor")
    throw new Error("El paquete T3E4 no es compatible con este renderer.");
  if(pkg.width!==720||pkg.height!==1280||pkg.fps!==30||!pkg.dialogue.length||pkg.durationSeconds<=0||pkg.dialogue.some(c=>c.end<=c.start))
    throw new Error("T3E4 requiere un paquete vertical 720×1280 válido a 30 FPS.");
  const format=new Mp4OutputFormat({fastStart:"in-memory"}),quality=new Quality({bitrate:6_700_000});
  const codec=await getFirstEncodableVideoCodec(format.getSupportedVideoCodecs(),{width:pkg.width,height:pkg.height,frameRate:pkg.fps,quality});
  if(!codec)throw new Error("Chromium no ofrece un codificador MP4 compatible.");
  const scale=.75,renderer=new THREE.WebGLRenderer({antialias:false,alpha:false,powerPreference:"high-performance"});
  renderer.setSize(Math.round(pkg.width*scale),Math.round(pkg.height*scale),false);renderer.setPixelRatio(1);
  renderer.shadowMap.enabled=false;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
  const set=createEpisodeSet(),camera=new THREE.PerspectiveCamera(48,pkg.width/pkg.height,.1,180),desired=new THREE.PerspectiveCamera(48,pkg.width/pkg.height,.1,180);
  const canvas=document.createElement("canvas");canvas.width=pkg.width;canvas.height=pkg.height;
  const ctx=canvas.getContext("2d");if(!ctx)throw new Error("No se pudo crear el lienzo de T3E4.");
  const target=new BufferTarget(),output=new Output({format,target}),video=new CanvasSource(canvas,{codec,quality});
  output.addVideoTrack(video,{frameRate:pkg.fps});
  output.setMetadataTags({title:pkg.title,artist:"Ingredora — Entre Partidas · Temporada 3",date:new Date(pkg.createdAt)});
  const totalFrames=Math.round(pkg.durationSeconds*pkg.fps);let started=false,previousShot="";
  try{
    await output.start();started=true;
    for(let frame=0;frame<totalFrames;frame++){
      if(signal?.aborted)throw new Error("Render cancelado.");
      const time=frame/pkg.fps,cue=pkg.dialogue.find(item=>time>=item.start&&time<=item.end);
      const held=cue?undefined:pkg.dialogue.reduce<Season3Episode4Cue|undefined>((latest,item)=>item.end<time?item:latest,undefined);
      const active=cue??held,zone=active?.zone??"intro",shot=active?.shot??"intro-wide";
      set.intro.visible=zone==="intro"&&active?.shot==="building-exterior";
      set.studio.visible=zone==="studio";set.arena.visible=zone==="arena";set.kitchen.visible=zone==="kitchen";
      const round=pkg.rounds.filter(item=>time>=item.start).slice(-1)[0];
      const typing=Boolean(round&&time<=round.end);
      placeCast(set,zone,typing);
      set.trainingBlindfold.visible=zone==="kitchen"&&active?.shot!=="memory-kitchen";
      if(active?.shot==="memory-kitchen")set.actors.forEach(actor=>{actor.root.visible=false;});
      const productRound=round&&time<=round.end+2?round.roundIndex:0;
      set.products.visible=zone==="arena"&&productRound>0;
      set.products.children.forEach((product,index)=>{product.visible=productRound>0&&index===productRound-1;});
      set.memoryProps.visible=zone==="kitchen"&&active?.shot==="memory-kitchen";
      set.stations.forEach(station=>{
        station.root.visible=zone==="arena";
        if(zone==="arena"&&frame%6===0)
          drawStation(station,round?.productName??"Esperando producto",round?Math.max(0,Math.min(1,(time-round.start)/30)):0);
      });
      if(zone==="arena"&&frame%6===0){
        const completed=Boolean(round&&time>=round.end);
        const rivalTotal=round?(completed?round.rivalTotal:round.rivalTotal-round.rivalPoints):0;
        const teamTotal=round?(completed?round.teamTotal:round.teamTotal-round.teamPoints):0;
        drawArenaScreen(
          set.arenaScreen.context,set.arenaScreen.canvas,set.arenaScreen.texture,
          round?.productName??"Las Gemelas del Sabor",round?.roundIndex??0,rivalTotal,teamTotal,completed
        );
      }
      animateActors(set,active,time,typing);
      const subject=cue?findActor(set,cue.speaker,active?.shot==="memory-kitchen"):undefined;
      cameraFor(desired,subject,shot);
      const shotId=zone+":"+shot+":"+(active?.speaker??"hold");
      if(shotId!==previousShot||frame===0){
        camera.position.copy(desired.position);camera.quaternion.copy(desired.quaternion);camera.fov=desired.fov;previousShot=shotId;
      }
      camera.updateProjectionMatrix();renderer.render(set.scene,camera);
      ctx.filter="saturate(1.38) brightness(1.045) contrast(1.055)";
      ctx.drawImage(renderer.domElement,0,0,pkg.width,pkg.height);ctx.filter="none";
      drawEpisodeCard(ctx,pkg,time);if(zone==="arena")drawScore(ctx,pkg,time);if(active?.shot==="memory-kitchen")drawMemoryOverlay(ctx,pkg,time);drawCaptions(ctx,pkg,time);drawOutroCard(ctx,pkg,time);
      await video.add(time,1/pkg.fps);
      if(frame%8===0||frame===totalFrames-1)
        onProgress({frame:frame+1,totalFrames,percent:Math.round((frame+1)/totalFrames*100)});
    }
    await video.close();await output.finalize();const encoded=target.buffer;if(!encoded)throw new Error("El encoder finalizó sin entregar el buffer MP4.");return new Blob([encoded],{type:"video/mp4"});
  }catch(error){
    try{await video.close();}catch{}
    if(started){try{await output.cancel();}catch{}}
    throw error;
  }finally{
    renderer.dispose();
  }
}
