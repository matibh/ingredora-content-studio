import * as THREE from "three";
import {
  BufferTarget, CanvasSource, Output, Quality, Mp4OutputFormat, getFirstEncodableVideoCodec,
} from "mediabunny";
import { createDiner, type DinnerSpeaker, type DinerRig } from "./entrePartidasDinner";

export type Season3Episode5Speaker = DinnerSpeaker | "mora" | "cata" | "pipo";
export type Season3Episode5Zone = "intro" | "studio" | "arena" | "plaza";
export type Season3Episode5Cue = {
  id:string; speaker:Season3Episode5Speaker; text:string; start:number; end:number;
  zone:Season3Episode5Zone; shot:string; look?:Season3Episode5Speaker|"group"; laugh?:boolean; round?:number;
};
export type Season3Episode5Round = {
  roundIndex:number; productId:string; productName:string;
  start:number; end:number; rivalPoints:number; teamPoints:number;
  rivalTotal:number; teamTotal:number;
};
export type Season3Episode5Package = {
  schemaVersion:1; engineVersion:"entre-partidas-season3-episode5-1.0.0";
  id:string; title:string; chapterNumber:5; chapterTitle:"Los del Depósito";
  outputFileName:string; createdAt:string; fps:number; width:number; height:number;
  durationSeconds:number; endCardStart:number; revealAt:number;
  rounds:Season3Episode5Round[]; dialogue:Season3Episode5Cue[];
};
export type Season3Episode5Progress={frame:number;totalFrames:number;percent:number};

type ExtraName="mora"|"cata"|"pipo";
type ExtraRig={
  name:ExtraName;root:THREE.Group;head:THREE.Group;mouth:THREE.Mesh;
  leftArm:THREE.Group;rightArm:THREE.Group;leftLeg:THREE.Group;rightLeg:THREE.Group;
  x:number;z:number;
};
type CastRig=DinerRig|ExtraRig;
type Station={
  root:THREE.Group;canvas:HTMLCanvasElement;context:CanvasRenderingContext2D;
  texture:THREE.CanvasTexture;team:"ENTRE PARTIDAS"|"LOS DEL DEPÓSITO";
};
type ArenaScreenSurface={mesh:THREE.Mesh;canvas:HTMLCanvasElement;context:CanvasRenderingContext2D;texture:THREE.CanvasTexture};
type EpisodeSet={
  scene:THREE.Scene;intro:THREE.Group;studio:THREE.Group;arena:THREE.Group;plaza:THREE.Group;
  actors:DinerRig[];extras:ExtraRig[];stations:Station[];products:THREE.Group;arenaScreen:ArenaScreenSurface;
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
  const ctx=canvas.getContext("2d");if(!ctx)throw new Error("No se pudo crear una textura T3E5.");
  draw(ctx,w,h);const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;return texture;
}
function textTexture(textLines:string[],background:string,accent:string,fontSize=72){
  return makeTexture((ctx,w,h)=>{
    const gradient=ctx.createLinearGradient(0,0,w,h);gradient.addColorStop(0,background);gradient.addColorStop(1,"#101f29");
    ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);ctx.strokeStyle=accent;ctx.lineWidth=12;ctx.strokeRect(15,15,w-30,h-30);
    ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#fffaf0";
    const size=Math.min(fontSize,(h*.72)/Math.max(1,textLines.length));
    textLines.forEach((line,i)=>{ctx.font="900 "+size+"px Arial Black,Arial,sans-serif";ctx.fillText(line,w/2,h*(i+1)/(textLines.length+1),w*.88);});
  },1200,500);
}
function createExtra(name:ExtraName,x:number,z:number):ExtraRig{
  const root=new THREE.Group();root.position.set(x,-1.92,z);
  const palette={
    mora:{skin:"#925d47",hair:"#211915",shirt:"#783f98",pants:"#423449"},
    cata:{skin:"#d5a07e",hair:"#2b211d",shirt:"#315c58",pants:"#35443f"},
    pipo:{skin:"#c89472",hair:"#57402e",shirt:"#b56c42",pants:"#495247"},
  }[name];
  const skin=mat(palette.skin),hair=new THREE.MeshStandardMaterial({color:palette.hair,roughness:.96,flatShading:true});
  const shirt=mat(palette.shirt),pants=mat(palette.pants),shoe=mat("#252b30");
  box(root,[.92,1.28,.58],shirt,[0,2.08,-.04]);box(root,[.92,.43,.62],pants,[0,1.34,.02]);
  const makeLeg=(side:number)=>{const leg=new THREE.Group();leg.position.set(side*.24,.82,.025);root.add(leg);
    box(leg,[.45,.75,.40],pants,[0,0,0]);box(leg,[.43,.56,.35],pants,[0,-.42,.03]);box(leg,[.47,.17,.48],shoe,[0,-.91,.13]);return leg;};
  const leftLeg=makeLeg(-1),rightLeg=makeLeg(1),head=new THREE.Group();head.position.set(0,3.02,.02);root.add(head);
  box(head,[.78,.84,.70],skin,[0,0,0]);
  if(name==="mora"){
    const cap=new THREE.Mesh(new THREE.SphereGeometry(.49,10,7,0,Math.PI*2,0,Math.PI*.42),hair);cap.scale.set(.98,.82,.84);cap.position.set(0,.20,-.14);head.add(cap);
    for(const [cx,cy,cz,size] of [[-.43,.35,-.05,.15],[-.30,.49,-.10,.14],[-.10,.58,-.12,.14],[.13,.58,-.12,.14],[.34,.45,-.08,.15],[.45,.20,-.10,.14],[-.45,.03,-.12,.13],[.42,-.16,-.13,.13],[-.35,.69,-.13,.14],[-.12,.76,-.15,.15],[.14,.75,-.14,.15],[.36,.64,-.12,.14]] as [number,number,number,number][]){
      const curl=new THREE.Mesh(new THREE.IcosahedronGeometry(size,1),hair);curl.position.set(cx,cy,cz);head.add(curl);}
    for(const side of [-1,1])box(head,[.16,.70,.42],hair,[side*.39,-.06,-.055],false);
  }else if(name==="cata"){
    // Pelo largo, lacio y sencillo: caída recta que cubre nuca y espalda.
    box(head,[.84,.22,.66],hair,[0,.36,-.05],false);
    const backHair=box(head,[.82,1.42,.24],hair,[0,-.34,-.34],false);
    backHair.rotation.x=-.025;
    for(const side of [-1,1]){
      const sidePanel=box(head,[.19,1.20,.28],hair,[side*.36,-.30,-.20],false);
      sidePanel.rotation.z=-side*.015;
    }
  }else{
    // Short side-parted hair and a small moustache make Pipo distinct from Cata.
    box(head,[.84,.24,.68],hair,[0,.36,-.05],false);box(head,[.22,.19,.33],hair,[-.28,.43,.13],false);box(head,[.18,.24,.28],hair,[.34,.31,.10],false);
    box(head,[.27,.065,.07],hair,[-.13,-.18,.37],false);box(head,[.27,.065,.07],hair,[.13,-.18,.37],false);
  }
  const ivory=mat("#fff8ec"),pupil=mat("#221c19");
  for(const side of [-1,1]){box(head,[.14,.085,.025],ivory,[side*.17,.04,.355],false);box(head,[.052,.066,.018],pupil,[side*.17,.035,.375],false);box(head,[.16,.026,.018],hair,[side*.17,.15,.35],false);}
  const mouth=box(head,[.23,.075,.035],mat("#a52642"),[0,-.25,.366],false);
  const arm=(side:number)=>{const p=new THREE.Group();p.position.set(side*.54,2.52,.02);root.add(p);box(p,[.20,.54,.20],skin,[side*.02,-.22,.03]);box(p,[.18,.54,.18],skin,[side*.04,-.72,.075]);return p;};
  return{name,root,head,mouth,leftArm:arm(-1),rightArm:arm(1),leftLeg,rightLeg,x,z};
}

function createStation(team:"ENTRE PARTIDAS"|"LOS DEL DEPÓSITO",x:number):Station{
  const root=new THREE.Group();root.position.set(x,0,.65);const rival=team==="LOS DEL DEPÓSITO";
  const wood=mat(rival?"#4b5546":"#17583d",.7),trim=mat(rival?"#d0b47c":"#d7b76e",.5,.18);
  const dark=mat("#17262d",.45,.08),metal=mat("#aeb9be",.42,.42),key=mat("#e6e8df",.72);
  box(root,[6.2,.16,1.95],wood,[0,-.65,.48],false);
  for(const sx of [-2.88,2.88])for(const sz of [-.26,1.20]){box(root,[.15,1.35,.15],metal,[sx,-1.35,sz],false);box(root,[.27,.08,.24],dark,[sx,-2.00,sz],false);}
  box(root,[6.1,.72,.10],dark,[0,-1.12,1.43],false);box(root,[6.1,.045,.12],trim,[0,-.75,1.43],false);
  const badge=textTexture([team],rival?"#3c4c3a":"#174632",rival?"#d0b47c":"#d7b76e",72);
  plane(root,4.7,.42,new THREE.MeshBasicMaterial({map:badge,toneMapped:false}),[0,-1.10,1.49]);
  box(root,[2.3,1.4,.16],dark,[0,.16,-.18],false);box(root,[.16,.60,.15],metal,[0,-.23,-.27],false);box(root,[.8,.08,.40],metal,[0,-.45,-.04],false);
  const canvas=document.createElement("canvas");canvas.width=960;canvas.height=600;const context=canvas.getContext("2d");
  if(!context)throw new Error("No se pudo crear la pantalla de estación.");
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  plane(root,2.1,1.18,new THREE.MeshBasicMaterial({map:texture,toneMapped:false,side:THREE.DoubleSide}),[0,.16,-.09]);
  box(root,[2.0,.07,.58],dark,[0,-.46,.80],false);
  for(let row=0;row<4;row++)for(let col=0;col<14;col++)box(root,[.10,.022,.09],key,[-.91+col*.135,-.415,.59+row*.13],false);
  box(root,[.20,.06,.24],dark,[1.28,-.46,.83],false);
  const station={root,canvas,context,texture,team};drawStation(station,"Esperando producto",0);return station;
}
function drawStation(station:Station,productName:string,progress:number){
  const {context:ctx,canvas,texture}=station,rival=station.team==="LOS DEL DEPÓSITO";
  const bg=ctx.createLinearGradient(0,0,canvas.width,canvas.height);bg.addColorStop(0,rival?"#2e3f32":"#12382b");bg.addColorStop(1,"#08151c");
  ctx.fillStyle=bg;ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.textAlign="left";ctx.textBaseline="middle";ctx.fillStyle="#e6c87d";ctx.font="900 34px Arial";ctx.fillText("INGREDORA",42,42);
  ctx.textAlign="right";ctx.fillStyle="#fff";ctx.font="800 28px Arial";ctx.fillText(station.team,918,42);
  ctx.strokeStyle="rgba(220,231,223,.3)";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(40,80);ctx.lineTo(920,80);ctx.stroke();
  ctx.textAlign="left";ctx.fillStyle="#fff";ctx.font="800 34px Arial";ctx.fillText(productName.toUpperCase(),42,133,680);
  const seconds=Math.max(0,Math.ceil(30*(1-progress)));ctx.textAlign="right";ctx.fillStyle=seconds<=6?"#ffca66":"#8de3b7";
  ctx.font="900 "+(seconds===0?"48px":"58px")+" Arial";ctx.fillText(seconds===0?"TIEMPO":"00:"+String(seconds).padStart(2,"0"),918,133);
  ctx.textAlign="left";ctx.fillStyle="#c7d4d4";ctx.font="700 24px Arial";ctx.fillText("LISTA PRIVADA · SOLO ESTE EQUIPO",42,190);
  for(let i=0;i<5;i++){const y=250+i*62;ctx.fillStyle=i<Math.min(5,Math.floor(progress*6)+1)?(rival?"#47604a":"#246749"):"rgba(255,255,255,.055)";
    ctx.fillRect(42,y,876,44);ctx.fillStyle="#fff";ctx.font="700 22px Arial";ctx.fillText("RESPUESTA REGISTRADA",62,y+23);}
  ctx.fillStyle="#b6c7c7";ctx.font="700 20px Arial";ctx.fillText("ENTER PARA ENVIAR",42,575);texture.needsUpdate=true;
}

function productLabelTexture(product:"chocolino"|"mana"|"heinz"){
  return makeTexture((ctx,w,h)=>{
    ctx.clearRect(0,0,w,h);ctx.textAlign="center";ctx.textBaseline="middle";
    if(product==="chocolino"){
      const bg=ctx.createLinearGradient(0,0,w,h);bg.addColorStop(0,"#ffd64b");bg.addColorStop(.42,"#ffbd23");bg.addColorStop(1,"#f29516");
      ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
      ctx.fillStyle="rgba(255,245,178,.38)";ctx.fillRect(w*.025,h*.018,w*.95,h*.035);
      for(let i=0;i<13;i++){const x=w*(.05+i*.075);ctx.strokeStyle="rgba(170,91,12,.26)";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x,h*.015);ctx.lineTo(x,h*.055);ctx.stroke();}
      ctx.fillStyle="#a91d2b";ctx.beginPath();ctx.arc(w*.17,h*.14,w*.095,0,Math.PI*2);ctx.fill();
      ctx.fillStyle="#fff";ctx.font="900 "+Math.round(h*.028)+"px Arial";ctx.fillText("SIN",w*.17,h*.125);ctx.fillText("T.A.C.C.",w*.17,h*.155);
      ctx.save();ctx.translate(w*.83,h*.13);ctx.fillStyle="#050505";ctx.strokeStyle="#fff";ctx.lineWidth=7;ctx.beginPath();
      for(let i=0;i<8;i++){const an=Math.PI/8+i*Math.PI/4,x=Math.cos(an)*w*.083,y=Math.sin(an)*h*.055;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle="#fff";ctx.font="900 "+Math.round(h*.018)+"px Arial";ctx.fillText("EXCESO EN",0,-h*.008);ctx.fillText("AZÚCARES",0,h*.020);ctx.restore();
      ctx.fillStyle="#07518a";ctx.beginPath();ctx.ellipse(w*.5,h*.34,w*.42,h*.16,-.04,0,Math.PI*2);ctx.fill();
      ctx.fillStyle="#fff2c1";ctx.font="700 "+Math.round(h*.027)+"px Arial";ctx.fillText("La Virginia",w*.5,h*.235);
      ctx.font="italic 900 "+Math.round(h*.092)+"px Georgia";ctx.lineWidth=h*.014;ctx.strokeStyle="#063d70";ctx.strokeText("Chocolino",w*.5,h*.345,w*.78);
      ctx.fillStyle="#fff8dc";ctx.fillText("Chocolino",w*.5,h*.345,w*.78);
      ctx.fillStyle="#d32334";ctx.beginPath();ctx.moveTo(w*.18,h*.405);ctx.quadraticCurveTo(w*.5,h*.50,w*.84,h*.41);ctx.lineTo(w*.80,h*.49);ctx.quadraticCurveTo(w*.49,h*.56,w*.20,h*.49);ctx.closePath();ctx.fill();
      ctx.fillStyle="#fff";ctx.font="900 "+Math.round(h*.025)+"px Arial";ctx.fillText("CHISPITAS GRANULADAS",w*.5,h*.462);
      ctx.fillStyle="#612819";ctx.beginPath();ctx.moveTo(w*.19,h*.64);ctx.bezierCurveTo(w*.27,h*.56,w*.31,h*.60,w*.39,h*.62);ctx.bezierCurveTo(w*.48,h*.52,w*.55,h*.60,w*.63,h*.61);ctx.bezierCurveTo(w*.72,h*.55,w*.77,h*.62,w*.83,h*.66);ctx.bezierCurveTo(w*.76,h*.72,w*.69,h*.74,w*.61,h*.70);ctx.bezierCurveTo(w*.49,h*.79,w*.36,h*.73,w*.29,h*.75);ctx.closePath();ctx.fill();
      ctx.save();ctx.translate(w*.55,h*.735);ctx.rotate(-.20);
      const glass=ctx.createLinearGradient(-w*.09,0,w*.10,0);glass.addColorStop(0,"#f4d8ac");glass.addColorStop(.4,"#fff6dc");glass.addColorStop(1,"#b77a4c");
      ctx.fillStyle=glass;ctx.beginPath();ctx.moveTo(-w*.095,-h*.13);ctx.lineTo(w*.09,-h*.13);ctx.lineTo(w*.065,h*.09);ctx.quadraticCurveTo(0,h*.13,-w*.07,h*.09);ctx.closePath();ctx.fill();
      ctx.fillStyle="#6d321d";ctx.beginPath();ctx.moveTo(-w*.083,-h*.015);ctx.lineTo(w*.079,-h*.015);ctx.lineTo(w*.06,h*.085);ctx.quadraticCurveTo(0,h*.115,-w*.063,h*.085);ctx.closePath();ctx.fill();
      ctx.strokeStyle="#fff0d0";ctx.lineWidth=7;ctx.stroke();ctx.restore();
      for(let i=0;i<32;i++){const x=w*(.24+(i%8)*.075),y=h*(.62+Math.floor(i/8)*.045);ctx.fillStyle=i%3?"#4a2118":"#8a4828";ctx.beginPath();ctx.arc(x,y,(i%4+2)*2.6,0,Math.PI*2);ctx.fill();}
      ctx.fillStyle="#7d351c";ctx.font="900 "+Math.round(h*.026)+"px Arial";ctx.fillText("PESO NETO 180 g",w*.22,h*.945);
      ctx.fillStyle="#fff0c0";ctx.font="700 "+Math.round(h*.014)+"px Arial";ctx.fillText("ALIMENTO GRANULADO INSTANTÁNEO A BASE DE AZÚCAR Y CACAO",w*.54,h*.975,w*.86);
    }else if(product==="mana"){
      const bg=ctx.createLinearGradient(0,0,w,h);bg.addColorStop(0,"#fff35b");bg.addColorStop(.55,"#ffdf21");bg.addColorStop(1,"#f2b816");
      ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
      ctx.fillStyle="#edb21b";ctx.fillRect(0,0,w*.085,h);ctx.fillRect(w*.915,0,w*.085,h);
      for(let i=0;i<12;i++){const y=h*(.04+i*.082);ctx.strokeStyle="rgba(157,74,23,.42)";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(w*.012,y);ctx.lineTo(w*.083,y);ctx.moveTo(w*.917,y);ctx.lineTo(w*.988,y);ctx.stroke();}
      ctx.fillStyle="#07488d";ctx.beginPath();ctx.ellipse(w*.27,h*.24,w*.20,h*.20,-.05,0,Math.PI*2);ctx.fill();
      ctx.fillStyle="#fff";ctx.font="italic 900 "+Math.round(h*.20)+"px Georgia";ctx.fillText("Maná",w*.27,h*.245);
      ctx.fillStyle="#111";ctx.font="900 "+Math.round(h*.25)+"px Arial Black,Arial";ctx.strokeStyle="#f9f1ba";ctx.lineWidth=7;
      ctx.strokeText("BAÑADA!",w*.58,h*.38,w*.56);ctx.fillText("BAÑADA!",w*.58,h*.38,w*.56);
      ctx.save();ctx.translate(w*.30,h*.70);
      ctx.fillStyle="#63301b";ctx.beginPath();ctx.ellipse(0,0,w*.17,h*.25,-.12,0,Math.PI*2);ctx.fill();
      ctx.fillStyle="#8f4a29";ctx.beginPath();ctx.ellipse(-w*.018,-h*.02,w*.135,h*.21,-.14,0,Math.PI*2);ctx.fill();
      ctx.fillStyle="#d9b56e";ctx.beginPath();ctx.ellipse(0,h*.015,w*.085,h*.12,-.1,0,Math.PI*2);ctx.fill();
      ctx.fillStyle="#f1d28d";ctx.beginPath();ctx.ellipse(0,h*.015,w*.065,h*.092,-.1,0,Math.PI*2);ctx.fill();ctx.restore();
      ctx.fillStyle="#111";ctx.font="900 "+Math.round(h*.11)+"px Arial Black,Arial";ctx.fillText("100%",w*.69,h*.70);
      ctx.font="900 "+Math.round(h*.075)+"px Arial";ctx.fillText("CHOCOLATE",w*.69,h*.84);
      ctx.fillStyle="#5b381f";ctx.font="900 "+Math.round(h*.06)+"px Arial";ctx.fillText("23 g",w*.88,h*.93);
    }else{
      ctx.clearRect(0,0,w,h);ctx.beginPath();ctx.moveTo(w*.16,h*.08);ctx.quadraticCurveTo(w*.5,h*.00,w*.84,h*.08);
      ctx.lineTo(w*.94,h*.22);ctx.lineTo(w*.89,h*.86);ctx.quadraticCurveTo(w*.5,h*.98,w*.11,h*.86);ctx.lineTo(w*.06,h*.22);ctx.closePath();
      ctx.fillStyle="#fffdf4";ctx.fill();ctx.strokeStyle="#d2a84e";ctx.lineWidth=18;ctx.stroke();ctx.strokeStyle="#17623d";ctx.lineWidth=9;ctx.stroke();
      ctx.fillStyle="#111";ctx.font="900 "+Math.round(h*.16)+"px Georgia";ctx.fillText("HEINZ",w*.5,h*.24);
      ctx.fillStyle="#bd1e2d";ctx.font="700 "+Math.round(h*.052)+"px Arial";ctx.fillText("ESTP 1869",w*.5,h*.33);
      ctx.fillStyle="#111";ctx.font="900 "+Math.round(h*.087)+"px Arial";ctx.fillText("TOMATO",w*.5,h*.46);ctx.fillText("KETCHUP",w*.5,h*.55);
      ctx.fillStyle="#3f6f39";ctx.font="900 "+Math.round(h*.048)+"px Arial";ctx.fillText("57 VARIETIES",w*.5,h*.64);
      ctx.fillStyle="#d6282d";ctx.beginPath();ctx.ellipse(w*.5,h*.75,w*.075,h*.07,0,0,Math.PI*2);ctx.fill();
      ctx.fillStyle="#287344";ctx.beginPath();ctx.moveTo(w*.5,h*.68);ctx.lineTo(w*.47,h*.72);ctx.lineTo(w*.53,h*.72);ctx.closePath();ctx.fill();
      ctx.fillStyle="#111";ctx.font="700 "+Math.round(h*.035)+"px Arial";ctx.fillText("GROWN NOT MADE",w*.5,h*.85);ctx.fillText("397 g",w*.5,h*.91);
    }
  },product==="mana"?1600:product==="chocolino"?1000:900,product==="mana"?590:product==="chocolino"?1500:1150);
}
function createHeinzBottle():THREE.Group{
  const root=new THREE.Group(),red=new THREE.MeshStandardMaterial({color:"#c91522",roughness:.24,metalness:.02,flatShading:true});
  const white=mat("#f5f3e9",.38),label=productLabelTexture("heinz");
  const profile=[new THREE.Vector2(0,-.94),new THREE.Vector2(.34,-.94),new THREE.Vector2(.42,-.87),new THREE.Vector2(.44,-.72),
    new THREE.Vector2(.50,-.48),new THREE.Vector2(.59,-.20),new THREE.Vector2(.65,.18),new THREE.Vector2(.65,.52),
    new THREE.Vector2(.61,.73),new THREE.Vector2(.52,.88),new THREE.Vector2(.34,.98),new THREE.Vector2(0,.99)];
  const body=new THREE.Mesh(new THREE.LatheGeometry(profile,12),red);body.castShadow=true;root.add(body);
  const cap=new THREE.Mesh(new THREE.CylinderGeometry(.43,.43,.25,12),white);cap.position.y=-1.03;cap.castShadow=true;root.add(cap);
  for(let i=0;i<18;i++){const angle=i*Math.PI*2/18,r=.432;const rib=box(root,[.018,.20,.018],mat("#d8d7cf",.52),[Math.cos(angle)*r,-1.03,Math.sin(angle)*r]);rib.rotation.y=-angle;}
  const labelMesh=plane(root,.92,1.25,new THREE.MeshBasicMaterial({map:label,transparent:true,side:THREE.DoubleSide,toneMapped:false}),[0,-.01,.646]);labelMesh.renderOrder=3;
  const shoulder=mat("#b70f1b",.35);const topHighlight=box(root,[.66,.045,.24],shoulder,[0,.88,.02],false);topHighlight.rotation.x=-.04;
  root.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;}});return root;
}
function createProduct(product:"chocolino"|"mana"|"heinz"):THREE.Group{
  const root=new THREE.Group(),texture=productLabelTexture(product);
  if(product==="chocolino"){
    box(root,[1.16,1.72,.32],mat("#f4ab20",.58),[0,0,0],false);box(root,[1.12,.11,.34],mat("#d88f17",.55),[0,.82,0],false);
    box(root,[1.12,.10,.34],mat("#c88917",.58),[0,-.82,0],false);plane(root,1.13,1.60,new THREE.MeshBasicMaterial({map:texture,toneMapped:false}),[0,0,.174]);
    for(const side of [-1,1]){box(root,[.06,1.62,.31],mat("#ed9e1b",.58),[side*.56,0,0],false);for(let i=0;i<5;i++)box(root,[.018,1.48,.015],mat("#ffd65c",.52),[side*.56,0,-.164+i*.04],false);}
    for(let i=0;i<8;i++)box(root,[1.12,.012,.34],mat("#d6971a",.52),[0,.78-i*.018,-.005],false);
  }else if(product==="mana"){
    const wrapper=mat("#f6d22a",.54),seal=mat("#e0a61b",.68);box(root,[2.02,.76,.17],wrapper,[0,0,0],false);
    box(root,[.17,.84,.18],seal,[-1.08,0,0],false);box(root,[.17,.84,.18],seal,[1.08,0,0],false);
    plane(root,1.94,.70,new THREE.MeshBasicMaterial({map:texture,toneMapped:false}),[0,0,.092]);
    for(const x of [-1.0,1.0])for(let i=0;i<5;i++)box(root,[.024,.74,.18],mat("#f9e184",.72),[x+i*.022*(x<0?-1:1),0,.07],false);
  }else{return createHeinzBottle();}
  root.traverse(o=>{if(o instanceof THREE.Mesh)o.castShadow=true;});return root;
}
function createProducts():THREE.Group{
  const group=new THREE.Group();group.position.set(0,-1.56,-10.3);
  const chocolino=createProduct("chocolino");chocolino.position.set(0,.817,0);chocolino.scale.setScalar(.95);
  const mana=createProduct("mana");mana.position.set(0,.377,0);mana.scale.setScalar(.92);
  const heinz=createProduct("heinz");heinz.position.set(0,1.092,0);heinz.scale.setScalar(.95);
  group.add(chocolino,mana,heinz);return group;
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
  const roofGraphite=mat("#747b7d",.88),roofEdge=mat("#465052",.76);
  const charcoal=mat("#20292b",.74),wood=mat("#9a6847",.5);
  const glass=new THREE.MeshPhysicalMaterial({color:"#b7e5f2",roughness:.16,metalness:.18,transparent:true,opacity:.46,transmission:.12,side:THREE.DoubleSide});
  const floorMaterial=mat("#a6a7a0",.72),grout=mat("#858b84",.92);
  const windowFrame=mat("#39484a",.42,.24),windowTrim=mat("#c4c8be",.55,.25);

  // Continuous exterior ground anchors the whole building; no floating floor/platform edges.
  const officeCourtyardGround=new THREE.Mesh(new THREE.PlaneGeometry(200,200),mat("#a7ada4",.98));
  officeCourtyardGround.rotation.x=-Math.PI/2;
  officeCourtyardGround.position.set(0,-2.105,8);
  officeCourtyardGround.receiveShadow=true;studio.add(officeCourtyardGround);

  // A structural foundation slab ties the room walls, columns and the entry floor together.
  box(studio,[10.1,.34,13.5],mat("#777f7a",.92),[0,-2.27,0],false);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(8.16,11.1),floorMaterial);
  floor.rotation.x=-Math.PI/2;floor.position.set(0,-2.08,0);floor.receiveShadow=true;studio.add(floor);
  for(let x=-3.55;x<=3.56;x+=1.0)box(studio,[.022,.012,11.0],grout,[x,-2.064,0],false);
  for(let z=-5.0;z<=5.01;z+=1.0)box(studio,[8.08,.012,.022],grout,[0,-2.064,z],false);

  // Broad tiled forecourt runs from the doorway to the camera and merges into the site ground.
  const entryFloor=new THREE.Mesh(new THREE.PlaneGeometry(18.0,22.0),floorMaterial);
  entryFloor.rotation.x=-Math.PI/2;entryFloor.position.set(0,-2.08,15.5);
  entryFloor.receiveShadow=true;studio.add(entryFloor);
  for(let x=-8.5;x<=8.51;x+=1.0)box(studio,[.022,.012,22.0],grout,[x,-2.064,15.5],false);
  for(let z=5.0;z<=26.01;z+=1.0)box(studio,[18.0,.012,.022],grout,[0,-2.064,z],false);
  // A low curb and planted borders make the paved entrance feel connected to the site.
  for(const side of [-1,1]){
    box(studio,[.20,.26,25.0],concreteLight,[side*9.15,-1.99,15.5],false);
    for(const z of [10.5,17.5,23.5]){
      const planter=new THREE.Mesh(new THREE.BoxGeometry(1.45,.48,1.45),mat("#92765b",.94));
      planter.position.set(side*11.0,-1.84,z);studio.add(planter);
      const shrub=new THREE.Mesh(new THREE.IcosahedronGeometry(.78,1),mat("#5c8753",.98));
      shrub.position.set(side*11.0,-1.27,z);studio.add(shrub);
    }
  }

  // Solid side walls with matching panoramic window openings on BOTH sides.
  for(const side of [-1,1]){
    const x=side*4.25;
    if(side===-1){
      box(studio,[.32,1.45,11.5],concrete,[x,4.475,0],false);
      box(studio,[.32,2.45,11.5],concrete,[x,-.875,0],false);
      box(studio,[.32,7.3,2.55],concrete,[x,1.7,-4.475],false);
      box(studio,[.32,7.3,2.95],concrete,[x,1.7,4.275],false);
    }else{
      box(studio,[.32,1.45,11.5],concrete,[x,4.475,0],false);
      box(studio,[.32,2.45,11.5],concrete,[x,-.875,0],false);
      box(studio,[.32,7.3,2.55],concrete,[x,1.7,-4.475],false);
      box(studio,[.32,7.3,2.95],concrete,[x,1.7,4.275],false);
    }
    const sidePane=new THREE.Mesh(new THREE.BoxGeometry(.075,3.5,5.78),glass);
    sidePane.position.set(x,2.05,-.30);studio.add(sidePane);
    for(const z of [-3.22,2.62])box(studio,[.16,3.75,.16],windowFrame,[x,2.05,z],false);
    for(const y of [.28,3.82])box(studio,[.16,.16,5.92],windowFrame,[x,y,-.30],false);
    for(const z of [-1.30,.62])box(studio,[.12,3.48,.10],windowTrim,[x,2.05,z],false);
    box(studio,[.12,.09,5.75],windowTrim,[x,2.05,-.30],false);
  }
  box(studio,[8.5,7.3,.32],concrete,[0,1.7,-5.75],false);

  // The glass front is a real curtain wall divided into distinct framed panes.
  const frontGlass=new THREE.Mesh(new THREE.BoxGeometry(8.1,6.7,.08),glass);
  frontGlass.position.set(0,1.78,5.64);studio.add(frontGlass);
  const doorFrame=mat("#28373a",.38,.22),handleMetal=mat("#c3c9c0",.28,.72);
  for(const x of [-3.66,-2.15,2.15,3.66]){
    box(studio,[.11,6.35,.14],windowFrame,[x,1.78,5.61],false);
  }
  for(const y of [-1.15,1.90,4.72]){
    box(studio,[8.08,.11,.14],windowFrame,[0,y,5.61],false);
  }
  // Central double-leaf glass door and visible metal pulls.
  for(const x of [-1.18,1.18])box(studio,[.085,4.15,.12],doorFrame,[x,.38,5.57],false);
  box(studio,[2.42,.085,.12],doorFrame,[0,2.46,5.57],false);
  box(studio,[2.42,.075,.12],doorFrame,[0,-1.69,5.57],false);
  box(studio,[.035,4.02,.045],doorFrame,[0,.38,5.60],false);
  for(const x of [-.13,.13]){
    const handle=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,.62,10),handleMetal);
    handle.position.set(x,.10,5.48);studio.add(handle);
    const topGrip=new THREE.Mesh(new THREE.SphereGeometry(.055,8,6),handleMetal);
    topGrip.position.set(x,.41,5.48);studio.add(topGrip);
    const lowGrip=new THREE.Mesh(new THREE.SphereGeometry(.055,8,6),handleMetal);
    lowGrip.position.set(x,-.21,5.48);studio.add(lowGrip);
  }

  // Elevated graphite-gray entry canopy covers the entire opening shot, including the camera at z=23.
  // Its underside sits just above 6 m, giving the cast noticeably more headroom while staying fully covered.
  const porchSupportZ=[-6.25,0,6.25,13.0,20.0,27.0,32.0];
  for(const side of [-1,1]){
    for(const z of porchSupportZ){
      const x=side*4.78;
      box(studio,[.48,8.08,.48],concreteLight,[x,2.00,z],false);
      box(studio,[.78,.34,.78],windowTrim,[x,-1.91,z],false);
      box(studio,[.72,.28,.72],windowTrim,[x,6.07,z],false);
    }
    // Continuous dark-gray side beam visually ties the outer columns together.
    box(studio,[.26,.26,39.2],roofEdge,[side*4.78,6.02,13.0],false);
  }
  // One solid graphite-gray canopy roof: it begins over the building and ends beyond the camera,
  // so the first frame shows a refined gray ceiling rather than open blue sky.
  box(studio,[10.65,.52,40.2],roofGraphite,[0,6.32,13.0],false);
  // Darker fascia/edge beams make the depth and front edge of the raised canopy clearly readable.
  box(studio,[10.72,.30,.30],roofEdge,[0,6.02,33.0],false);
  box(studio,[10.72,.30,.30],roofEdge,[0,6.02,-7.0],false);
  box(studio,[.30,.30,40.2],roofEdge,[-5.20,6.02,13.0],false);
  box(studio,[.30,.30,40.2],roofEdge,[5.20,6.02,13.0],false);

  // Solid rear wall and a dark-green Ingredora feature panel.
  box(studio,[6.0,2.55,.16],mat("#102e24",.42,.12),[0,3.88,-5.38],false);
  const display=makeTexture((ctx,w,h)=>{
    const grad=ctx.createLinearGradient(0,0,w,h);grad.addColorStop(0,"#123a2c");grad.addColorStop(.52,"#194b37");grad.addColorStop(1,"#102f25");
    ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);ctx.fillStyle="#f7f5e8";ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.font="900 172px Arial Black,Arial,sans-serif";ctx.fillText("INGREDORA",w/2,h/2,w*.92);
  },1200,420);
  plane(studio,5.78,2.38,new THREE.MeshBasicMaterial({map:display,toneMapped:false,transparent:false}),[0,3.88,-5.27]);

  // Balcony beyond the right panoramic window, with a rail and planters.
  box(studio,[3.35,.20,6.75],mat("#9a9b8d",.92),[5.95,-2.00,-.30],false);
  box(studio,[3.55,.22,6.95],concreteLight,[5.98,5.29,-.30],false);
  box(studio,[.10,.12,6.15],windowFrame,[7.52,-.89,-.30],false);
  box(studio,[3.15,.12,.10],windowFrame,[5.98,-.89,-3.36],false);
  box(studio,[3.15,.12,.10],windowFrame,[5.98,-.89,2.76],false);
  // Four full-height balcony posts visibly carry the extended balcony roof.
  for(const x of [5.95,7.48])for(const z of [-3.25,2.65]){
    box(studio,[.24,7.05,.24],concreteLight,[x,1.53,z],false);
    box(studio,[.42,.24,.42],windowTrim,[x,-1.88,z],false);
    box(studio,[.40,.20,.40],windowTrim,[x,5.10,z],false);
  }
  for(const z of [-1.8,1.15]){
    box(studio,[.72,.56,.62],mat("#92765b",.94),[6.70,-1.62,z],false);
    const shrub=new THREE.Mesh(new THREE.IcosahedronGeometry(.42,1),mat("#5c8753",.98));
    shrub.position.set(6.70,-1.20,z);studio.add(shrub);
  }

  // Recording desk and the same restrained props seen in T2E6.
  box(studio,[4.5,.22,1.2],wood,[0,-.55,.4],false);
  for(const x of [-1.8,1.8])box(studio,[.15,2.4,.15],charcoal,[x,-1.57,.4],false);
  const phone=mat("#172326",.24,.18),paper=mat("#f4f0df",.96);
  box(studio,[.25,.045,.43],phone,[-1.55,-.405,.48],false);
  box(studio,[.25,.045,.43],phone,[1.55,-.405,.32],false);
  box(studio,[.62,.018,.78],paper,[-.78,-.405,.32],false).rotation.y=-.12;
  box(studio,[.62,.018,.78],paper,[.75,-.405,.50],false).rotation.y=.10;

  const archiveBoard=mat("#17262d",.42,.12),archiveBinder=mat("#b7a07b",.88);
  for(const x of [-2.7,2.7]){
    box(studio,[1.05,1.18,.16],archiveBoard,[x,1.15,-3.2],false);
    for(let i=0;i<4;i++)box(studio,[.78,.045,.10],mat(i%2?"#e2d7bf":"#9aa68b",.9),[x,1.48-i*.23,-3.10],false);
    box(studio,[.82,.20,.44],archiveBinder,[x,-1.35,-2.8],false);
  }

  // Warm ceiling practicals attach to the completed roof.
  for(const x of [-2.5,0,2.5]){
    const lamp=box(studio,[.9,.07,.42],mat("#f4e8c9",.35),[x,5.95,1.2],false);
    (lamp.material as THREE.MeshStandardMaterial).emissive=new THREE.Color("#b9a77d");
    (lamp.material as THREE.MeshStandardMaterial).emissiveIntensity=.38;
  }
  box(studio,[.55,.10,.55],charcoal,[3.15,-1.94,3.0],false);
  const cameraColumn=new THREE.Mesh(new THREE.CylinderGeometry(.035,.05,1.9,8),mat("#929ba0",.42,.45));
  cameraColumn.position.set(3.15,-.95,3.0);studio.add(cameraColumn);
  const cameraBody=box(studio,[.76,.48,.54],mat("#202a2e",.38,.28),[3.15,.12,3.0],false);
  cameraBody.rotation.y=-.35;
  const lens=new THREE.Mesh(new THREE.CylinderGeometry(.19,.22,.36,24),mat("#46545a",.32,.48));
  lens.rotation.x=Math.PI/2;lens.position.set(3.15,.12,3.34);studio.add(lens);
}

function createPancho():THREE.Group{
  const g=new THREE.Group(),bread=mat("#d7a45b",.88),sausage=mat("#a9432d",.72),ketchup=mat("#ba1c25",.55);
  const bun=new THREE.Mesh(new THREE.SphereGeometry(.5,10,7),bread);bun.scale.set(1.55,.40,.58);bun.position.y=.02;g.add(bun);
  const sausageMesh=new THREE.Mesh(new THREE.CylinderGeometry(.19,.19,1.22,10),sausage);sausageMesh.rotation.z=Math.PI/2;sausageMesh.position.set(0,.17,0);g.add(sausageMesh);
  for(let i=0;i<7;i++){const dot=new THREE.Mesh(new THREE.SphereGeometry(.035,6,5),ketchup);dot.position.set(-.48+i*.16,.31,Math.sin(i*.8)*.10);g.add(dot);}
  return g;
}
function createPanchoStand(plaza:THREE.Group,x:number,z:number){
  const stand=new THREE.Group();stand.position.set(x,0,z);plaza.add(stand);
  const wood=mat("#80543a",.86),counter=mat("#c49a65",.68),red=mat("#b83a32",.76);
  const cream=mat("#f2dfb7",.90),metal=mat("#48534f",.62,.24),dark=mat("#26302d",.72);
  box(stand,[3.95,.88,1.55],wood,[0,-1.34,0],false);
  box(stand,[4.18,.15,1.78],counter,[0,-.82,0],false);
  box(stand,[3.98,.09,.08],dark,[0,-1.18,.80],false);
  for(const xSide of [-1,1])for(const zSide of [-1,1])box(stand,[.12,.76,.12],dark,[xSide*1.78,-1.57,zSide*.62],false);
  for(const xSide of [-1.35,1.35]){
    const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.36,.36,.16,12),dark);
    wheel.rotation.z=Math.PI/2;wheel.position.set(xSide,-1.74,0);wheel.castShadow=true;stand.add(wheel);
    const hub=new THREE.Mesh(new THREE.CylinderGeometry(.11,.11,.18,10),metal);
    hub.rotation.z=Math.PI/2;hub.position.set(xSide,-1.74,0);stand.add(hub);
  }
  for(const xSide of [-1.78,1.78])for(const zSide of [-.66,.66])box(stand,[.11,2.18,.11],metal,[xSide,-.02,zSide],false);
  box(stand,[4.32,.17,2.05],red,[0,1.12,0],false);
  for(let i=0;i<6;i++)box(stand,[.62,.035,1.96],i%2?cream:red,[-1.55+i*.62,1.225,0],false);
  box(stand,[3.25,.72,.14],wood,[0,.48,.90],false);
  const sign=textTexture(["PANCHOS"],"#a72f2b","#f4dcae",86);
  plane(stand,3.05,.58,new THREE.MeshBasicMaterial({map:sign,toneMapped:false}),[0,.49,.982]);
  box(stand,[3.18,.075,.08],counter,[0,.88,.97],false);
  for(let i=0;i<3;i++){const pancho=createPancho();pancho.scale.setScalar(.48);pancho.position.set(-.95+i*.88,-.72,.15);stand.add(pancho);}
  const ketchup=createHeinzBottle();ketchup.scale.setScalar(.30);ketchup.position.set(1.47,-.47,-.36);stand.add(ketchup);
  const mustard=new THREE.Mesh(new THREE.CylinderGeometry(.12,.16,.52,9),mat("#d8aa28",.62));
  mustard.position.set(1.60,-.48,.22);stand.add(mustard);
}
function createLowPolyTree(plaza:THREE.Group,x:number,z:number,scale=1,variant=0){
  const bark=mat(variant%2?"#72513a":"#805b3d",.96),leafA=mat(variant%2?"#39744a":"#477e50",.98),leafB=mat(variant%2?"#5d9659":"#659b5b",.98);
  const ground=-2.10,trunk=new THREE.Mesh(new THREE.CylinderGeometry(.19*scale,.29*scale,3.75*scale,7),bark);
  trunk.position.set(x,ground+1.875*scale,z);trunk.castShadow=true;plaza.add(trunk);
  const crownData:[number,number,number,number,number,number][]=[
    [0,3.92,0,1.28,1.36,1.18],[-.70,3.50,.10,.90,1.02,.88],[.68,3.58,-.08,.92,1.02,.91],
    [-.32,4.48,-.06,.92,.94,.94],[.36,4.55,.08,.88,.96,.90],[0,3.22,.04,.90,.78,.86]
  ];
  crownData.forEach(([dx,dy,dz,sx,sy,sz],index)=>{
    const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(1,1),index%2?leafB:leafA);
    crown.position.set(x+dx*scale,ground+dy*scale,z+dz*scale);crown.scale.set(sx*scale,sy*scale,sz*scale);crown.castShadow=true;plaza.add(crown);
  });
  for(const side of [-1,1]){
    const branch=new THREE.Mesh(new THREE.CylinderGeometry(.055*scale,.085*scale,.92*scale,6),bark);
    branch.position.set(x+side*.36*scale,ground+3.20*scale,z);branch.rotation.z=side*.64;plaza.add(branch);
  }
}
function createPlazaBuilding(plaza:THREE.Group,style:{
  x:number;z:number;width:number;height:number;wall:string;trim:string;accent:string;roof:string;shop:string;
}){
  const baseY=-2.10,depth=1.48,frontZ=style.z+depth*.5,w=style.width,h=style.height,x=style.x,z=style.z;
  const wall=mat(style.wall,.93),trim=mat(style.trim,.74),roof=mat(style.roof,.84),glass=mat("#86b6c1",.26,.18);
  const dark=mat("#38464a",.74),door=mat("#4e5a54",.66),metal=mat("#3d4b48",.58,.25);
  box(plaza,[w,h,depth],wall,[x,baseY+h*.5,z],false);
  box(plaza,[w+.36,.24,depth+.38],trim,[x,baseY+h+.10,z],false);
  box(plaza,[w+.22,.24,depth+.22],roof,[x,baseY+h+.33,z],false);
  box(plaza,[w+.12,.58,.18],wall,[x,baseY+h+.64,frontZ+.02],false);
  for(const side of [-1,1])box(plaza,[.22,.68,.22],trim,[x+side*(w*.5-.12),baseY+h+.60,frontZ+.02],false);
  const rowYs=[baseY+3.72,baseY+6.25];
  for(let row=0;row<rowYs.length;row++)for(let col=0;col<3;col++){
    const wx=x+(col-1)*w*.285,wy=rowYs[row];
    box(plaza,[1.22,1.54,.11],trim,[wx,wy,frontZ+.075],false);
    box(plaza,[1.02,1.32,.045],glass,[wx,wy+.015,frontZ+.145],false);
    box(plaza,[.055,1.32,.035],metal,[wx,wy+.015,frontZ+.178],false);
    box(plaza,[1.02,.055,.035],metal,[wx,wy+.015,frontZ+.178],false);
    box(plaza,[1.35,.13,.28],trim,[wx,wy-.82,frontZ+.19],false);
    box(plaza,[1.35,.11,.32],dark,[wx,wy+.86,frontZ+.19],false);
    if((row+col)%2===0){
      box(plaza,[1.56,.14,.68],trim,[wx,wy-.54,frontZ+.43],false);
      box(plaza,[1.52,.065,.06],metal,[wx,wy-.06,frontZ+.76],false);
      for(let rail=0;rail<7;rail++)box(plaza,[.035,.47,.035],metal,[wx-.68+rail*.226,wy-.30,frontZ+.76],false);
      box(plaza,[.045,.46,.045],metal,[wx-.76,wy-.30,frontZ+.76],false);
      box(plaza,[.045,.46,.045],metal,[wx+.76,wy-.30,frontZ+.76],false);
    }
  }
  for(const side of [-1,1]){
    const wx=x+side*w*.275;
    box(plaza,[1.64,1.72,.12],trim,[wx,baseY+1.27,frontZ+.08],false);
    box(plaza,[1.43,1.49,.05],glass,[wx,baseY+1.28,frontZ+.155],false);
    box(plaza,[.06,1.48,.04],metal,[wx,baseY+1.28,frontZ+.19],false);
    box(plaza,[1.44,.07,.04],metal,[wx,baseY+1.28,frontZ+.19],false);
    box(plaza,[1.76,.12,.27],trim,[wx,baseY+2.18,frontZ+.28],false);
  }
  box(plaza,[1.22,2.30,.14],door,[x,baseY+1.17,frontZ+.09],false);
  box(plaza,[.95,1.80,.055],glass,[x,baseY+1.24,frontZ+.18],false);
  box(plaza,[.06,1.82,.04],metal,[x-.36,baseY+1.24,frontZ+.22],false);
  const knob=new THREE.Mesh(new THREE.SphereGeometry(.065,7,5),trim);knob.position.set(x+.43,baseY+1.16,frontZ+.25);plaza.add(knob);
  const sign=textTexture([style.shop],style.accent,"#fff7e8",66);
  plane(plaza,3.25,.62,new THREE.MeshBasicMaterial({map:sign,toneMapped:false}),[x,baseY+2.72,frontZ+.12]);
  for(let stripe=0;stripe<7;stripe++){
    const sw=w*.15,sx=x-w*.45+stripe*sw;box(plaza,[sw-.02,.10,.82],mat(stripe%2?"#f1e6d0":style.accent,.9),[sx,baseY+2.38,frontZ+.49],false);
  }
  box(plaza,[w+.06,.38,.12],trim,[x,baseY+.20,frontZ+.06],false);
  for(const side of [-1,1]){
    box(plaza,[.18,h-.25,.19],trim,[x+side*(w*.5-.12),baseY+h*.5,frontZ+.08],false);
    const pipe=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,h-.55,7),metal);
    pipe.position.set(x+side*(w*.5-.34),baseY+h*.5,frontZ+.20);plaza.add(pipe);
  }
  box(plaza,[w+.20,.34,.20],trim,[x,baseY+h+.56,frontZ+.10],false);
  const tank=new THREE.Mesh(new THREE.CylinderGeometry(.44,.48,.96,10),mat("#7d8b86",.78));tank.position.set(x+w*.27,baseY+h+.98,z);plaza.add(tank);
  const tankTop=new THREE.Mesh(new THREE.CylinderGeometry(.45,.45,.08,10),trim);tankTop.position.set(x+w*.27,baseY+h+1.50,z);plaza.add(tankTop);
  const antenna=new THREE.Mesh(new THREE.CylinderGeometry(.018,.03,1.25,6),metal);antenna.position.set(x-w*.28,baseY+h+.95,z);plaza.add(antenna);
}
function createPlazaSet(plaza:THREE.Group){
  const grass=mat("#76a35c",.98),pavers=mat("#bdb9a9",.98),lightPaver=mat("#d4ccbb",.98),curb=mat("#e2ded2",.98);
  const wood=mat("#916441",.86),metal=mat("#485750",.72),asphalt=mat("#626d69",.97);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(54,48),grass);floor.rotation.x=-Math.PI/2;floor.position.set(0,-2.12,-2);floor.receiveShadow=true;plaza.add(floor);
  box(plaza,[25,.08,16],pavers,[0,-2.04,-1.5],false);box(plaza,[18,.07,25],lightPaver,[0,-2.03,-8.8],false);
  box(plaza,[36,.07,4.2],asphalt,[0,-2.02,-14.2],false);box(plaza,[36,.16,.22],curb,[0,-1.94,-12.0],false);
  for(let i=0;i<12;i++)box(plaza,[1.4,.012,.10],curb,[-8.3+i*1.5,-1.98,-14.2],false);
  createPlazaBuilding(plaza,{x:-7.55,z:-20.4,width:7.25,height:9.15,wall:"#e5d1b7",trim:"#f4e8d8",accent:"#a8533d",roof:"#9c5140",shop:"ALMACÉN"});
  createPlazaBuilding(plaza,{x:0,z:-20.8,width:7.35,height:9.45,wall:"#d5c4b1",trim:"#eee0ce",accent:"#637d83",roof:"#6b7776",shop:"CAFÉ"});
  createPlazaBuilding(plaza,{x:7.55,z:-20.35,width:7.25,height:9.15,wall:"#d5ddc7",trim:"#f0eddb",accent:"#66845e",roof:"#7b765e",shop:"KIOSCO"});
  createLowPolyTree(plaza,-7.35,-8.9,1.03,0);createLowPolyTree(plaza,7.35,-8.9,1.03,1);
  createLowPolyTree(plaza,-9.65,-1.3,.88,1);createLowPolyTree(plaza,10.4,-10.3,.88,0);
  createLowPolyTree(plaza,-7.9,-15.6,.76,0);createLowPolyTree(plaza,7.9,-15.6,.76,1);createLowPolyTree(plaza,0,-15.8,.72,0);
  for(const x of [-8.0,8.0]){
    box(plaza,[3.6,.16,.68],wood,[x,-1.52,-4.3],false);
    for(const dx of [-1.45,1.45])box(plaza,[.16,.52,.18],metal,[x+dx,-1.78,-4.3],false);
    box(plaza,[3.6,.72,.16],wood,[x,-1.11,-4.62],false);
    for(const z of [-.8,4.8]){
      const pole=new THREE.Mesh(new THREE.CylinderGeometry(.055,.085,4.05,8),metal);pole.position.set(x,-.08,z);plaza.add(pole);
      const lamp=new THREE.Mesh(new THREE.SphereGeometry(.18,8,6),mat("#f5e7be",.36));
      (lamp.material as THREE.MeshStandardMaterial).emissive=new THREE.Color("#e6c889");(lamp.material as THREE.MeshStandardMaterial).emissiveIntensity=.28;lamp.position.set(x,1.92,z);plaza.add(lamp);
    }
    const planter=new THREE.Mesh(new THREE.CylinderGeometry(.40,.48,.65,7),mat("#94775c",.92));planter.position.set(x,-1.79,1.8);plaza.add(planter);
    const shrub=new THREE.Mesh(new THREE.IcosahedronGeometry(.72,1),mat("#4c8550",.98));shrub.position.set(x,-.98,1.8);plaza.add(shrub);
  }
  const bin=new THREE.Mesh(new THREE.CylinderGeometry(.28,.34,.78,9),metal);bin.position.set(5.9,-1.66,-2.9);plaza.add(bin);
  box(plaza,[.08,.64,.08],mat("#d7d3c9"),[5.9,-1.65,-2.9],false);
  box(plaza,[8.8,.18,1.55],wood,[0,-.60,.25],false);
  for(const x of [-3.65,3.65])for(const z of [-.25,.75])box(plaza,[.16,1.45,.16],metal,[x,-1.40,z],false);
  for(let i=0;i<5;i++){const pancho=createPancho();pancho.scale.set(.78,.78,.78);pancho.rotation.y=(i-2)*.07;pancho.position.set(-3.45+i*1.72,-.49,.22);plaza.add(pancho);}
  const ketchup=createHeinzBottle();ketchup.scale.setScalar(.72);ketchup.position.set(3.15,.315,-.28);plaza.add(ketchup);
  box(plaza,[4.8,.07,3.1],pavers,[9.0,-2.04,.7],false);
  createPanchoStand(plaza,9.0,.7);
  const sign=textTexture(["PLAZA"],"#436a49","#dfc78c",78);plane(plaza,2.8,.86,new THREE.MeshBasicMaterial({map:sign,toneMapped:false}),[-10.9,1.15,-10.8]);
}
function createArenaSet(arena:THREE.Group):ArenaScreenSurface{
  const floor=mat("#3d4b45",.92),concrete=mat("#59655b",.92),dark=mat("#1c2b31",.9),gold=mat("#d7b76e",.48,.28);
  const f=new THREE.Mesh(new THREE.PlaneGeometry(42,48),floor);f.rotation.x=-Math.PI/2;f.position.set(0,-2.1,-3);arena.add(f);
  box(arena,[40,22,.7],concrete,[0,8.55,-18],false);box(arena,[.7,22,40],dark,[-20,8.55,-3],false);box(arena,[.7,22,40],dark,[20,8.55,-3],false);
  box(arena,[52,1.25,66],mat("#354447",.96),[0,19.8,-3],false);box(arena,[36,.22,1.0],gold,[0,18.95,-3],false);
  for(const x of [-13,-8,-3,3,8,13])box(arena,[.12,.12,34],gold,[x,18.97,-3],false);
  const title=textTexture(["LOWER BRACKET · ARCHIVO"],"#263c2e","#d7b76e",74);
  plane(arena,10.5,1.3,new THREE.MeshBasicMaterial({map:title,toneMapped:false}),[0,9.8,-17.52]);
  box(arena,[22,10.5,.75],mat("#172b33",.42,.22),[0,6.7,-17.3],false);box(arena,[20.8,9.3,.15],dark,[0,6.7,-16.82],false);
  const screenCanvas=document.createElement("canvas");screenCanvas.width=1100;screenCanvas.height=650;
  const screenCtx=screenCanvas.getContext("2d");if(!screenCtx)throw new Error("No se pudo crear la pantalla lower bracket.");
  const screenTexture=new THREE.CanvasTexture(screenCanvas);screenTexture.colorSpace=THREE.SRGBColorSpace;
  const screen=plane(arena,19.8,8.4,new THREE.MeshBasicMaterial({map:screenTexture,toneMapped:false}),[0,6.7,-16.70]);
  drawArenaScreen(screenCtx,screenCanvas,screenTexture,"Esperando producto",0,0,0,false);
  for(const x of [-16.4,16.4])for(const z of [-5,-13]){
    box(arena,[.24,9.2,.24],gold,[x,2.4,z],false);
    for(let row=0;row<4;row++){box(arena,[3.6,.16,.9],mat("#5e6b5e",.82),[x,1.0+row*1.75,z],false);
      for(let col=0;col<3;col++)box(arena,[.76,.92,.58],mat(["#c4a77d","#8b9e87","#9e674f"][col],.92),[x-1.1+col*1.1,1.52+row*1.75,z],false);}
  }
  for(const x of [-16.5,16.5]){box(arena,[.55,7.5,.7],gold,[x,2.0,-3],false);for(let i=0;i<4;i++)box(arena,[.75,.28,.9],mat("#f4e2b6",.36),[x,5.1-i*.92,-3],false);}
  box(arena,[25,.38,8.5],mat("#1c4033"),[0,-1.75,-10.3],false);box(arena,[23,.12,7.8],gold,[0,-1.51,-10.3],false);
  const buffet=box(arena,[3.3,1.15,1.4],mat("#705039"),[-14.2,-1.25,-1.8],false);
  const tray=box(arena,[2.9,.08,1.2],mat("#d8d2c5"),[-14.2,-.63,-1.8],false);void buffet;void tray;
  return{mesh:screen,canvas:screenCanvas,context:screenCtx,texture:screenTexture};
}
function drawArenaScreen(ctx:CanvasRenderingContext2D,canvas:HTMLCanvasElement,texture:THREE.CanvasTexture,productName:string,round:number,rivalScore:number,teamScore:number,complete:boolean){
  const g=ctx.createLinearGradient(0,0,canvas.width,canvas.height);g.addColorStop(0,"#1d3226");g.addColorStop(.52,"#31533a");g.addColorStop(1,"#101e2b");
  ctx.fillStyle=g;ctx.fillRect(0,0,canvas.width,canvas.height);ctx.strokeStyle="#d7b76e";ctx.lineWidth=12;ctx.strokeRect(18,18,canvas.width-36,canvas.height-36);
  ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#d7b76e";ctx.font="900 42px Arial";ctx.fillText("INGREDORA · ARCHIVO DE PRODUCTOS",canvas.width/2,70,canvas.width*.92);
  ctx.fillStyle="#fffaf0";ctx.font="900 44px Arial Black,Arial";ctx.fillText(round?"RONDA "+round+"/3 · "+productName.toUpperCase():"MARCADOR GENERAL",canvas.width/2,142,canvas.width*.92);
  ctx.fillStyle=complete?"#f1d28b":"#a8dfc0";ctx.font="900 34px Arial";ctx.fillText(complete?"RESULTADO DE RONDA":"PUNTAJE PARCIAL",canvas.width/2,218);
  ctx.fillStyle="#17313b";ctx.fillRect(58,260,430,300);ctx.fillRect(612,260,430,300);ctx.strokeStyle="#d7b76e";ctx.lineWidth=5;ctx.strokeRect(58,260,430,300);ctx.strokeRect(612,260,430,300);
  ctx.fillStyle="#e6c780";ctx.font="900 32px Arial";ctx.fillText("LOS DEL",273,313);ctx.fillStyle="#fffaf0";ctx.font="900 158px Arial Black,Arial";ctx.fillText(String(rivalScore),273,433);
  ctx.fillStyle="#d7b76e";ctx.font="900 30px Arial";ctx.fillText("DEPÓSITO",273,516);
  ctx.fillStyle="#e6c780";ctx.font="900 32px Arial";ctx.fillText("ENTRE PARTIDAS",827,313);ctx.fillStyle="#fffaf0";ctx.font="900 158px Arial Black,Arial";ctx.fillText(String(teamScore),827,433);
  ctx.fillStyle="#d7b76e";ctx.font="900 30px Arial";ctx.fillText("INGREDORA",827,516);ctx.fillStyle="#fffaf0";ctx.font="900 40px Arial";ctx.fillText("VS",canvas.width/2,414);
  ctx.fillStyle="#d5e6e3";ctx.font="800 30px Arial";ctx.fillText(complete?"ACUMULADO ACTUALIZADO":"PUNTAJE EN VIVO",canvas.width/2,610,canvas.width*.92);texture.needsUpdate=true;
}
function createEpisodeSet():EpisodeSet{
  const scene=new THREE.Scene();scene.background=new THREE.Color("#a5d5ed");scene.fog=new THREE.Fog("#d7edf4",92,190);
  scene.add(new THREE.HemisphereLight(0xf6fbef,0x75816b,2.25));
  const sun=new THREE.DirectionalLight(0xffe5bf,3.15);sun.position.set(-14,24,18);sun.castShadow=true;scene.add(sun);
  const fill=new THREE.DirectionalLight(0xc8eaff,1.9);fill.position.set(16,13,-18);scene.add(fill);
  const intro=new THREE.Group(),studio=new THREE.Group(),arena=new THREE.Group(),plaza=new THREE.Group();scene.add(intro,studio,arena,plaza);
  createIntroSet(intro);createStudioSet(studio);const arenaScreen=createArenaSet(arena);createPlazaSet(plaza);
  const actors:DinerRig[]=[];const names:DinnerSpeaker[]=["bruno","martina","tomas","valentina","ernesto"];
  names.forEach(name=>{const actor=createDiner(name,0,0,0,false,true,false,false,false,true,name==="martina"||name==="valentina",true,name==="martina"||name==="valentina");
    actor.root.scale.setScalar(.72);if(name==="martina"||name==="valentina")actor.head.scale.setScalar(.92);scene.add(actor.root);actors.push(actor);});
  const extras:ExtraRig[]=[createExtra("mora",0,0),createExtra("cata",0,0),createExtra("pipo",0,0)];extras.forEach(extra=>{extra.root.scale.setScalar(.72);scene.add(extra.root);});
  const stations=[createStation("ENTRE PARTIDAS",-8.2),createStation("LOS DEL DEPÓSITO",7.3)];stations.forEach(station=>arena.add(station.root));
  const products=createProducts();arena.add(products);intro.visible=true;studio.visible=false;arena.visible=false;plaza.visible=false;
  return{scene,intro,studio,arena,plaza,actors,extras,stations,products,arenaScreen};
}
function placeCast(set:EpisodeSet,zone:Season3Episode5Zone,typing=false){
  const studioPos:Record<string,[number,number]>={bruno:[-3.0,8.1],martina:[-1.8,8.45],tomas:[-.6,8.1],valentina:[.7,8.45],ernesto:[1.9,8.1],mora:[3.0,8.35],cata:[0,0],pipo:[0,0]};
  const arenaPos:Record<string,[number,number]>={bruno:[-8.2,2.35],martina:[-10.85,4.65],tomas:[-9.0,4.8],valentina:[-7.15,4.8],ernesto:[-5.35,4.65],mora:[0,4.8],cata:[7.3,2.35],pipo:[9.45,3.25]};
  const plazaPos:Record<string,[number,number]>={bruno:[-4.8,-1.8],martina:[-2.4,-1.8],tomas:[0,-1.8],valentina:[2.4,-1.8],ernesto:[4.8,-1.8],mora:[0,0],cata:[0,0],pipo:[0,0]};
  const positions=zone==="arena"?arenaPos:zone==="plaza"?plazaPos:studioPos;
  for(const actor of set.actors){
    const [x,z]=positions[actor.name];actor.x=x;actor.z=z;actor.root.position.set(x,-1.92,z);
    const leaning=zone==="arena"&&typing&&actor.name==="bruno";
    actor.root.rotation.set(leaning ? 0.075 : 0,zone==="studio"?Math.PI:(zone==="arena"?(typing?Math.PI:0):0),0);
    actor.root.visible=zone==="studio"||zone==="arena"||zone==="plaza";
  }
  for(const extra of set.extras){
    const [x,z]=positions[extra.name];extra.x=x;extra.z=z;extra.root.position.set(x,-1.92,z);
    const leaning=zone==="arena"&&typing&&extra.name==="cata";
    extra.root.rotation.set(leaning ? 0.075 : 0,zone==="studio"?Math.PI:(zone==="arena"?(typing?Math.PI:0):0),0);
    extra.root.visible=zone==="arena"||(zone==="studio"&&extra.name==="mora");
  }
}
function findActor(set:EpisodeSet,name:Season3Episode5Speaker|undefined):CastRig|undefined{
  if(!name)return undefined;return set.actors.find(a=>a.name===name)??set.extras.find(a=>a.name===name);
}
function animateActors(set:EpisodeSet,cue:Season3Episode5Cue|undefined,time:number,typing:boolean){
  const all:CastRig[]=[...set.actors,...set.extras];
  all.forEach((actor,index)=>{
    const talking=actor.name===cue?.speaker,phase=index*.77;
    const isTypist=typing&&(actor.name==="bruno"||actor.name==="cata"),watchingScreen=typing&&actor.name!=="mora";
    const tap=Math.sin(time*23+phase),tapOther=Math.sin(time*25+phase+.65);
    const progress=cue?Math.max(0,Math.min(.999,(time-cue.start)/Math.max(.1,cue.end-cue.start))):0;
    const syllables=cue?.text.toLowerCase().match(/[aeiouáéíóúü]/g)?.length??2;
    const open=talking ? .035+Math.pow(Math.max(0,Math.sin(progress*Math.max(2,syllables)*Math.PI*2)),.8)*.40 : .025;
    actor.mouth.scale.set(1,open,1);
    actor.head.rotation.y=THREE.MathUtils.lerp(actor.head.rotation.y,watchingScreen?Math.sin(phase)*.025:(cue?.look===actor.name?-.04:Math.sin(time*.38+phase)*.014),.12);
    actor.head.rotation.x=watchingScreen ? .18 : (talking?Math.sin(time*3+phase)*.018:Math.sin(time*.6+phase)*.008);
    const celebrating=["result-final-1","result-final-2"].includes(cue?.id??""),finalOutro=cue?.id==="studio-outro",isTeam=!["mora","cata","pipo"].includes(actor.name);
    const dance=(celebrating||finalOutro)&&isTeam,amp=dance ? .82 : (talking ? .075 : .022);
    actor.leftArm.rotation.z=dance?-1.05-Math.sin(time*8+phase)*.38:(isTypist?-.08+tap*.035:-.05-Math.sin(time*1.6+phase)*amp);
    actor.rightArm.rotation.z=dance?1.05+Math.sin(time*8+phase+.6)*.38:(isTypist?.08+tapOther*.035:.05+Math.sin(time*1.6+phase+.6)*amp);
    actor.leftArm.rotation.x=isTypist ? -1.08+tap*.055 : -.08;
    actor.rightArm.rotation.x=isTypist ? -1.12+tapOther*.055 : -.08;
    actor.leftArm.rotation.y=isTypist ? -.035+tap*.02 : 0;
    actor.rightArm.rotation.y=isTypist ? .035+tapOther*.02 : 0;
    if(actor.leftLeg&&actor.rightLeg){actor.leftLeg.rotation.x=Math.sin(time*.7+phase)*.012;actor.rightLeg.rotation.x=Math.sin(time*.7+phase+Math.PI)*.012;}
    actor.root.position.y=-1.92+(dance?Math.abs(Math.sin(time*8+phase))*.30:Math.abs(Math.sin(time*.75+phase))*.006);
    if(dance&&actor.leftLeg&&actor.rightLeg){actor.leftLeg.rotation.x=Math.sin(time*8+phase)*.48;actor.rightLeg.rotation.x=Math.sin(time*8+phase+Math.PI)*.48;}
    if(cue?.id==="81-tomas-final-remate"&&actor.name==="tomas"){actor.head.rotation.x=.26;actor.rightArm.rotation.x=-.55;actor.rightArm.rotation.z=.42;}
  });
}

function cameraFor(camera:THREE.PerspectiveCamera,actor:CastRig|undefined,shot:string,zone:Season3Episode5Zone){
  if(shot==="office-door-back"){camera.position.set(0,3.35,23);camera.lookAt(0,1.05,5.62);camera.fov=54;}
  else if(shot==="building-exterior"){camera.position.set(0,12.2,26);camera.lookAt(0,12.8,-13.3);camera.fov=50.5;}
  else if(shot==="episode-card"||shot==="intro-wide"){camera.position.set(0,14.8,43.5);camera.lookAt(0,12.2,-13.3);camera.fov=50.5;}
  else if(shot==="studio-wide"){camera.position.set(0,1.55,-.4);camera.lookAt(0,1.35,9.7);camera.fov=67;}
  else if(shot==="catalog-detail"){camera.position.set(1.1,1.5,3.5);camera.lookAt(0,.3,-.3);camera.fov=57;}
  else if(shot==="catalog-postcredit"){camera.position.set(2.9,.72,3.2);camera.lookAt(2.55,-.42,.78);camera.fov=34;}
  else if(shot==="team-celebration"){camera.position.set(-8.35,3.6,10.8);camera.lookAt(-8.35,.15,-.4);camera.fov=56;}
  else if(shot==="warehouse-detail"){camera.position.set(0,2.2,4.0);camera.lookAt(0,.2,-8.7);camera.fov=42;}
  else if(shot==="arena-wide"){camera.position.set(0,10.8,30);camera.lookAt(0,4.9,-9.5);camera.fov=64;}
  else if(shot==="ep-station"){camera.position.set(-12.6,4.6,7.5);camera.lookAt(-8.2,-.35,.80);camera.fov=55;}
  else if(shot==="rival-station"){camera.position.set(11.7,4.6,7.5);camera.lookAt(7.3,-.35,.80);camera.fov=55;}
  else if(shot==="match-screen"){camera.position.set(0,.1,1.3);camera.lookAt(0,.2,-9.0);camera.fov=39;}
  else if(shot==="plaza-flashback"){camera.position.set(0,6.1,19.2);camera.lookAt(0,.05,-3.8);camera.fov=60;}
  else if(shot==="plaza-final"){camera.position.set(.1,6.0,19.6);camera.lookAt(0,.05,-4.2);camera.fov=60;}
  else if(shot==="speaker"&&actor){
    const bounds=new THREE.Box3().setFromObject(actor.root),center=bounds.getCenter(new THREE.Vector3());
    camera.position.set(center.x+.28,center.y+1.05,center.z+(zone==="studio"?-9.4:9.4));camera.lookAt(center.x,center.y+.18,center.z);camera.fov=36;
  }else if(actor){
    const bounds=new THREE.Box3().setFromObject(actor.root);
    if(!bounds.isEmpty()){const size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
      const distance=Math.max(9.6,(size.y*.5)/Math.tan(THREE.MathUtils.degToRad(35*.5))*1.36);
      camera.position.set(center.x+.30,center.y+.28,center.z+distance);camera.lookAt(center.x,center.y,center.z);camera.fov=35;
    }else{camera.position.set(actor.x+.3,2,actor.z+9.5);camera.lookAt(actor.x,0,actor.z);camera.fov=35;}
  }else{camera.position.set(0,2.1,9.5);camera.lookAt(0,0,0);camera.fov=36;}
  camera.updateProjectionMatrix();
}

function drawCaptions(ctx:CanvasRenderingContext2D,pkg:Season3Episode5Package,time:number){
  const cue=pkg.dialogue.find(item=>time>=item.start&&time<=item.end);if(!cue||!cue.text.trim())return;
  const labels:Record<Season3Episode5Speaker,string>={bruno:"BRUNO",martina:"MARTINA",tomas:"TOMÁS",valentina:"VALENTINA",ernesto:"ERNESTO",mora:"MORA",cata:"CATA · LOS DEL DEPÓSITO",pipo:"PIPO · LOS DEL DEPÓSITO"};
  const scale=pkg.width/720,maxWidth=pkg.width*.88;let font=27*scale;
  const wrap=()=>{ctx.font="900 "+Math.round(font)+"px Arial";const result:string[]=[];let line="";
    for(const word of cue.text.split(/\s+/)){const next=line?line+" "+word:word;if(ctx.measureText(next).width>maxWidth&&line){result.push(line);line=word;}else line=next;}
    if(line)result.push(line);return result;};
  let wrapped=wrap();while(wrapped.length>2&&font>18*scale){font-=1*scale;wrapped=wrap();}
  const nameY=pkg.height*.875,firstY=pkg.height*.912,lineH=30*scale;
  ctx.save();ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="rgba(4,12,15,.84)";ctx.fillRect(pkg.width*.045,pkg.height*.858,pkg.width*.91,pkg.height*.13);
  ctx.fillStyle="#dfc37e";ctx.font="900 "+Math.round(15*scale)+"px Arial";ctx.fillText(labels[cue.speaker],pkg.width/2,nameY);
  ctx.fillStyle="#fffaf0";ctx.font="900 "+Math.round(font)+"px Arial";ctx.lineWidth=5*scale;ctx.strokeStyle="rgba(0,0,0,.82)";
  wrapped.slice(0,2).forEach((line,index)=>{ctx.strokeText(line,pkg.width/2,firstY+index*lineH);ctx.fillText(line,pkg.width/2,firstY+index*lineH);});ctx.restore();
}
function drawEpisodeCard(ctx:CanvasRenderingContext2D,pkg:Season3Episode5Package,time:number){
  const cue=pkg.dialogue.find(item=>item.id==="episode-card");if(!cue||time<cue.start||time>cue.end)return;
  const scale=pkg.width/720,progress=(time-cue.start)/Math.max(.1,cue.end-cue.start),alpha=Math.max(0,Math.min(1,progress/.09,(1-progress)/.10));
  ctx.save();ctx.globalAlpha=alpha;
  const bg=ctx.createLinearGradient(0,0,pkg.width,pkg.height);bg.addColorStop(0,"#1d2c20");bg.addColorStop(.55,"#536343");bg.addColorStop(1,"#101e16");
  ctx.fillStyle=bg;ctx.fillRect(0,0,pkg.width,pkg.height);ctx.strokeStyle="#d7b76e";ctx.lineWidth=3*scale;ctx.strokeRect(pkg.width*.075,pkg.height*.245,pkg.width*.85,pkg.height*.51);
  ctx.strokeStyle="rgba(215,183,110,.45)";ctx.lineWidth=1.2*scale;ctx.strokeRect(pkg.width*.095,pkg.height*.265,pkg.width*.81,pkg.height*.47);
  ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#e3c57c";ctx.font="900 "+Math.round(23*scale)+"px Arial";ctx.fillText("INGREDORA ORIGINALS",pkg.width/2,pkg.height*.355);
  ctx.fillStyle="#fffaf0";ctx.font="900 "+Math.round(48*scale)+"px Arial Black,Arial";ctx.fillText("ENTRE PARTIDAS",pkg.width/2,pkg.height*.455);
  ctx.fillStyle="#e3c57c";ctx.font="800 "+Math.round(20*scale)+"px Arial";ctx.fillText("TEMPORADA 3  ·  EPISODIO 5",pkg.width/2,pkg.height*.535);
  ctx.fillStyle="#fffaf0";ctx.font="900 "+Math.round(31*scale)+"px Arial";ctx.fillText("LOS DEL DEPÓSITO",pkg.width/2,pkg.height*.625);ctx.restore();
}
function drawOutroCard(ctx:CanvasRenderingContext2D,pkg:Season3Episode5Package,time:number){
  const start=pkg.endCardStart,end=start+2.7;if(time<start||time>end)return;
  const scale=pkg.width/720,alpha=Math.max(0,Math.min(1,(time-start)/.22,(end-time)/.22));ctx.save();ctx.globalAlpha=alpha;
  const bg=ctx.createLinearGradient(pkg.width,0,0,pkg.height);bg.addColorStop(0,"#1d2a1d");bg.addColorStop(.55,"#3a4f34");bg.addColorStop(1,"#0d1913");
  ctx.fillStyle=bg;ctx.fillRect(0,0,pkg.width,pkg.height);ctx.strokeStyle="#d7b76e";ctx.lineWidth=3*scale;ctx.strokeRect(pkg.width*.075,pkg.height*.265,pkg.width*.85,pkg.height*.47);
  ctx.strokeStyle="rgba(215,183,110,.45)";ctx.lineWidth=1.2*scale;ctx.strokeRect(pkg.width*.095,pkg.height*.285,pkg.width*.81,pkg.height*.43);
  ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#d7b76e";ctx.font="900 "+Math.round(22*scale)+"px Arial";ctx.fillText("INGREDORA ORIGINALS",pkg.width/2,pkg.height*.37);
  ctx.fillStyle="#fffaf0";ctx.font="900 "+Math.round(43*scale)+"px Arial Black,Arial";ctx.fillText("ENTRE PARTIDAS",pkg.width/2,pkg.height*.46);
  ctx.fillStyle="#e3c57c";ctx.font="800 "+Math.round(19*scale)+"px Arial";ctx.fillText("TEMPORADA 3  ·  EPISODIO 5",pkg.width/2,pkg.height*.535);
  ctx.fillStyle="#fffaf0";ctx.font="900 "+Math.round(28*scale)+"px Arial";ctx.fillText("LOS DEL DEPÓSITO",pkg.width/2,pkg.height*.62);
  ctx.fillStyle="#e3c57c";ctx.font="800 "+Math.round(18*scale)+"px Arial";ctx.fillText("CONTINUARÁ…",pkg.width/2,pkg.height*.68);ctx.restore();
}
function drawScore(ctx:CanvasRenderingContext2D,pkg:Season3Episode5Package,time:number){
  const round=pkg.rounds.filter(item=>time>=item.start).slice(-1)[0],complete=Boolean(round&&time>=round.end);
  const rival=round?(complete?round.rivalTotal:round.rivalTotal-round.rivalPoints):0,team=round?(complete?round.teamTotal:round.teamTotal-round.teamPoints):0;
  const x=pkg.width*.055,y=pkg.height*.025,w=pkg.width*.89,h=pkg.height*.145,scale=pkg.width/720;
  ctx.save();ctx.fillStyle="rgba(7,20,28,.96)";ctx.fillRect(x,y,w,h);ctx.strokeStyle="#d7b76e";ctx.lineWidth=2*scale;ctx.strokeRect(x,y,w,h);
  ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#e8c97e";ctx.font="900 "+Math.round(13*scale)+"px Arial";
  ctx.fillText(round?"RONDA "+round.roundIndex+"/3 · "+(complete?"PARCIAL ACTUALIZADO":"EN JUEGO"):"MARCADOR",pkg.width/2,y+h*.18);
  ctx.fillStyle="#fffaf0";ctx.font="900 "+Math.round(25*scale)+"px Arial";ctx.fillText("DEPÓSITO "+rival+"     —     ENTRE PARTIDAS "+team,pkg.width/2,y+h*.57);
  ctx.fillStyle="#d7b76e";ctx.font="800 "+Math.round(14*scale)+"px Arial";ctx.fillText("PUNTAJE ACUMULADO",pkg.width/2,y+h*.84);ctx.restore();
}
export async function renderEntrePartidasSeason3Episode5ToMP4(pkg:Season3Episode5Package,onProgress:(progress:Season3Episode5Progress)=>void,signal?:AbortSignal):Promise<Blob>{
  if(pkg.schemaVersion!==1||pkg.engineVersion!=="entre-partidas-season3-episode5-1.0.0"||pkg.chapterNumber!==5||pkg.chapterTitle!=="Los del Depósito")throw new Error("El paquete T3E5 no es compatible con este renderer.");
  if(pkg.width!==720||pkg.height!==1280||pkg.fps!==30||!pkg.dialogue.length||pkg.durationSeconds<=0||pkg.dialogue.some(c=>c.end<=c.start))throw new Error("T3E5 requiere un paquete vertical 720×1280 válido a 30 FPS.");
  const format=new Mp4OutputFormat({fastStart:"in-memory"}),quality=new Quality({bitrate:6_700_000});
  const codec=await getFirstEncodableVideoCodec(format.getSupportedVideoCodecs(),{width:pkg.width,height:pkg.height,frameRate:pkg.fps,quality});
  if(!codec)throw new Error("Chromium no ofrece un codificador MP4 compatible.");
  const scale=.75,renderer=new THREE.WebGLRenderer({antialias:false,alpha:false,powerPreference:"high-performance"});
  renderer.setSize(Math.round(pkg.width*scale),Math.round(pkg.height*scale),false);renderer.setPixelRatio(1);renderer.shadowMap.enabled=false;
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
  const set=createEpisodeSet(),camera=new THREE.PerspectiveCamera(48,pkg.width/pkg.height,.1,180),desired=new THREE.PerspectiveCamera(48,pkg.width/pkg.height,.1,180);
  const canvas=document.createElement("canvas");canvas.width=pkg.width;canvas.height=pkg.height;const ctx=canvas.getContext("2d");if(!ctx)throw new Error("No se pudo crear el lienzo de T3E5.");
  const target=new BufferTarget(),output=new Output({format,target}),video=new CanvasSource(canvas,{codec,quality});output.addVideoTrack(video,{frameRate:pkg.fps});
  output.setMetadataTags({title:pkg.title,artist:"Ingredora — Entre Partidas · Temporada 3",date:new Date(pkg.createdAt)});
  const totalFrames=Math.round(pkg.durationSeconds*pkg.fps);let started=false,previousShot="";
  try{
    await output.start();started=true;
    for(let frame=0;frame<totalFrames;frame++){
      if(signal?.aborted)throw new Error("Render cancelado.");
      const time=frame/pkg.fps,cue=pkg.dialogue.find(item=>time>=item.start&&time<=item.end);
      const held=cue?undefined:pkg.dialogue.reduce<Season3Episode5Cue|undefined>((latest,item)=>item.end<time?item:latest,undefined);
      const active=cue??held,zone=active?.zone??"intro",shot=active?.shot??"intro-wide";
      set.intro.visible=zone==="intro"&&shot==="building-exterior";set.studio.visible=zone==="studio";set.arena.visible=zone==="arena";set.plaza.visible=zone==="plaza";
      const round=pkg.rounds.filter(item=>time>=item.start).slice(-1)[0];
      // Tipean durante toda la ronda, también mientras hablan: nunca se giran para dirigirse a cámara.
      const typing=Boolean(round&&time<=round.end&&zone==="arena");
      placeCast(set,zone,typing);
      const productRound=round&&time<=round.end+2?round.roundIndex:0;
      set.products.visible=zone==="arena"&&productRound>0;set.products.children.forEach((product,index)=>{product.visible=productRound>0&&index===productRound-1;});
      set.stations.forEach(station=>{station.root.visible=zone==="arena";if(zone==="arena"&&frame%6===0)drawStation(station,round?.productName??"Esperando producto",round?Math.max(0,Math.min(1,(time-round.start)/30)):0);});
      if(zone==="arena"&&frame%6===0){
        const completed=Boolean(round&&time>=round.end),rivalTotal=round?(completed?round.rivalTotal:round.rivalTotal-round.rivalPoints):0,teamTotal=round?(completed?round.teamTotal:round.teamTotal-round.teamPoints):0;
        drawArenaScreen(set.arenaScreen.context,set.arenaScreen.canvas,set.arenaScreen.texture,round?.productName??"Los del Depósito",round?.roundIndex??0,rivalTotal,teamTotal,completed);
      }
      animateActors(set,active,time,typing);const subject=cue?findActor(set,cue.speaker):undefined;cameraFor(desired,subject,shot,zone);
      const shotId=zone+":"+shot+":"+(active?.speaker??"hold");
      if(shotId!==previousShot||frame===0){camera.position.copy(desired.position);camera.quaternion.copy(desired.quaternion);camera.fov=desired.fov;previousShot=shotId;}
      camera.updateProjectionMatrix();renderer.render(set.scene,camera);
      ctx.filter="saturate(1.38) brightness(1.045) contrast(1.055)";ctx.drawImage(renderer.domElement,0,0,pkg.width,pkg.height);ctx.filter="none";
      drawEpisodeCard(ctx,pkg,time);if(zone==="arena")drawScore(ctx,pkg,time);drawCaptions(ctx,pkg,time);drawOutroCard(ctx,pkg,time);
      await video.add(time,1/pkg.fps);
      if(frame%8===0||frame===totalFrames-1)onProgress({frame:frame+1,totalFrames,percent:Math.round((frame+1)/totalFrames*100)});
    }
    await video.close();await output.finalize();const encoded=target.buffer;if(!encoded)throw new Error("El encoder finalizó sin entregar el buffer MP4.");return new Blob([encoded],{type:"video/mp4"});
  }catch(error){try{await video.close();}catch{}if(started){try{await output.cancel();}catch{}}throw error;}
  finally{renderer.dispose();}
}
