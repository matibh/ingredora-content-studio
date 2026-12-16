import * as THREE from "three";
import {
  BufferTarget, CanvasSource, Output, Quality, Mp4OutputFormat, getFirstEncodableVideoCodec,
} from "mediabunny";
import { createDiner, type DinnerSpeaker, type DinerRig } from "./entrePartidasDinner";

export type Season3Episode2Speaker = DinnerSpeaker | "mora" | "ines" | "ramiro";
export type Season3Episode2Zone = "home" | "arena" | "memory";
export type Season3Episode2Cue = {
  id:string; speaker:Season3Episode2Speaker; text:string; start:number; end:number;
  zone:Season3Episode2Zone; shot:string; look?:Season3Episode2Speaker|"group"; laugh?:boolean; round?:number;
};
export type Season3Episode2Round = {
  roundIndex:number; productId:string; productName:string;
  start:number; end:number; rivalPoints:number; teamPoints:number;
  rivalTotal:number; teamTotal:number;
};
export type Season3Episode2Package = {
  schemaVersion:1; engineVersion:"entre-partidas-season3-episode2-1.0.0";
  id:string; title:string; chapterNumber:2; chapterTitle:"Los Etiquetadores";
  outputFileName:string; createdAt:string; fps:number; width:number; height:number;
  durationSeconds:number; endCardStart:number; revealAt:number;
  rounds:Season3Episode2Round[]; dialogue:Season3Episode2Cue[];
};
export type Season3Episode2Progress={frame:number;totalFrames:number;percent:number};

type ExtraName="mora"|"ines"|"ramiro";
type ExtraRig={
  name:ExtraName;root:THREE.Group;head:THREE.Group;mouth:THREE.Mesh;
  leftArm:THREE.Group;rightArm:THREE.Group;leftLeg:THREE.Group;rightLeg:THREE.Group;
  x:number;z:number;
};
type CastRig=DinerRig|ExtraRig;
type Station={
  root:THREE.Group;canvas:HTMLCanvasElement;context:CanvasRenderingContext2D;
  texture:THREE.CanvasTexture;team:"ENTRE PARTIDAS"|"LOS ETIQUETADORES";
};
type ArenaScreenSurface={mesh:THREE.Mesh;canvas:HTMLCanvasElement;context:CanvasRenderingContext2D;texture:THREE.CanvasTexture};
type EpisodeSet={
  scene:THREE.Scene;home:THREE.Group;arena:THREE.Group;memory:THREE.Group;
  actors:DinerRig[];extras:ExtraRig[];stations:Station[];products:THREE.Group;
  arenaScreen:ArenaScreenSurface;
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
  const ctx=canvas.getContext("2d");if(!ctx)throw new Error("No se pudo crear una textura T3E2.");
  draw(ctx,w,h);const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;return texture;
}
function textTexture(lines:string[],background:string,accent:string,fontSize=72){
  return makeTexture((ctx,w,h)=>{
    const gradient=ctx.createLinearGradient(0,0,w,h);gradient.addColorStop(0,background);gradient.addColorStop(1,"#101f29");
    ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);ctx.strokeStyle=accent;ctx.lineWidth=12;ctx.strokeRect(15,15,w-30,h-30);
    ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#fffaf0";
    const size=Math.min(fontSize,(h*.72)/Math.max(1,lines.length));
    lines.forEach((line,i)=>{ctx.font="900 "+size+"px Arial Black,Arial,sans-serif";ctx.fillText(line,w/2,h*(i+1)/(lines.length+1),w*.88);});
  },1200,500);
}
function paperTexture(title:string,body:string){
  return makeTexture((ctx,w,h)=>{
    ctx.fillStyle="#f4edda";ctx.fillRect(0,0,w,h);ctx.strokeStyle="#c2a976";ctx.lineWidth=8;ctx.strokeRect(12,12,w-24,h-24);
    ctx.fillStyle="#1e332e";ctx.font="900 43px Arial";ctx.textAlign="left";ctx.fillText(title,38,62);
    ctx.strokeStyle="#c8beaa";ctx.lineWidth=2;
    for(let y=110;y<h-30;y+=42){ctx.beginPath();ctx.moveTo(35,y);ctx.lineTo(w-35,y);ctx.stroke();}
    ctx.fillStyle="#4d5951";ctx.font="24px Arial";ctx.fillText(body,40,100,w-80);
  },440,300);
}
function createExtra(name:ExtraName,x:number,z:number):ExtraRig{
  const root=new THREE.Group();root.position.set(x,-1.92,z);
  const palette={
    mora:{skin:"#925d47",hair:"#211915",shirt:"#783f98",pants:"#423449"},
    ines:{skin:"#e0b08d",hair:"#29201f",shirt:"#3d7771",pants:"#343f4b"},
    ramiro:{skin:"#c68e6d",hair:"#292321",shirt:"#b7a078",pants:"#3d4650"},
  }[name];
  const skin=mat(palette.skin),hair=mat(palette.hair,.96),shirt=mat(palette.shirt),pants=mat(palette.pants),shoe=mat("#252b30");
  box(root,[.92,1.28,.58],shirt,[0,2.08,-.04]);
  box(root,[.92,.43,.62],pants,[0,1.34,.02]);
  const makeLeg=(side:number)=>{
    const leg=new THREE.Group();leg.position.set(side*.24,.82,.025);root.add(leg);
    box(leg,[.45,.75,.40],pants,[0,0,0]);box(leg,[.43,.56,.35],pants,[0,-.42,.03]);box(leg,[.47,.17,.48],shoe,[0,-.91,.13]);return leg;
  };
  const leftLeg=makeLeg(-1),rightLeg=makeLeg(1);
  const head=new THREE.Group();head.position.set(0,3.02,.02);root.add(head);
  box(head,[.78,.84,.70],skin,[0,0,0]);
  if(name==="mora"){
    box(head,[.88,.66,.78],hair,[0,.27,-.13]);
    for(const [cx,cy,cz] of [[-.38,.48,.38],[-.18,.59,.35],[.05,.63,.34],[.27,.54,.35],[.42,.36,.26],[-.43,.17,.25],[.40,.12,.24],[-.22,.76,-.05],[.04,.79,-.08],[.28,.70,-.07]] as [number,number,number][])
      box(head,[.22,.22,.22],hair,[cx,cy,cz],false);
  }else if(name==="ines"){
    box(head,[.86,.24,.73],hair,[0,.34,-.03]);
    box(head,[.19,.52,.54],hair,[-.36,-.05,-.02]);box(head,[.19,.52,.54],hair,[.36,-.05,-.02]);
    box(head,[.78,.18,.22],hair,[0,.12,-.30]);
  }else{
    box(head,[.84,.23,.72],hair,[0,.34,-.035]);
    box(head,[.30,.12,.31],hair,[-.12,.47,.09]);box(head,[.16,.14,.26],hair,[.20,.40,.08]);
    box(head,[.13,.38,.24],hair,[-.36,-.02,-.20]);box(head,[.13,.38,.24],hair,[.36,-.02,-.20]);
  }
  const ivory=mat("#fff8ec"),pupil=mat("#221c19");
  for(const side of [-1,1]){
    box(head,[.14,.085,.025],ivory,[side*.17,.04,.355],false);
    box(head,[.052,.066,.018],pupil,[side*.17,.035,.375],false);
    box(head,[.16,.026,.018],hair,[side*.17,.15,.35],false);
  }
  const mouth=box(head,[.23,.075,.035],mat("#a52642"),[0,-.25,.366],false);
  if(name==="ines"){
    const glasses=mat("#282d31",.36,.35);
    for(const side of [-1,1]){
      const ring=new THREE.Mesh(new THREE.TorusGeometry(.115,.018,5,16),glasses);
      ring.position.set(side*.17,.045,.388);head.add(ring);
    }
    box(head,[.18,.022,.025],glasses,[0,.045,.39],false);
  }
  const arm=(side:number)=>{
    const p=new THREE.Group();p.position.set(side*.54,2.52,.02);root.add(p);
    box(p,[.20,.54,.20],skin,[side*.02,-.22,.03]);
    box(p,[.18,.54,.18],skin,[side*.04,-.72,.075]);return p;
  };
  return {name,root,head,mouth,leftArm:arm(-1),rightArm:arm(1),leftLeg,rightLeg,x,z};
}
function createStation(team:"ENTRE PARTIDAS"|"LOS ETIQUETADORES",x:number):Station{
  const root=new THREE.Group();root.position.set(x,0,.65);
  const rival=team==="LOS ETIQUETADORES";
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
  const {context:ctx,canvas,texture}=station;const rival=station.team==="LOS ETIQUETADORES";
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
function productLabelTexture(product:"mantecol"|"milka"|"cindor"){
  return makeTexture((ctx,w,h)=>{
    ctx.clearRect(0,0,w,h);
    const octagon=(x:number,y:number,size:number)=>{
      ctx.save();ctx.translate(x,y);ctx.fillStyle="#111";ctx.strokeStyle="#fff";ctx.lineWidth=5;
      ctx.beginPath();for(let i=0;i<8;i++){const a=Math.PI/8+i*Math.PI/4;const px=Math.cos(a)*size,py=Math.sin(a)*size;i?ctx.lineTo(px,py):ctx.moveTo(px,py);}ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle="#fff";ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="900 17px Arial";
      ctx.fillText("EXCESO",0,-8);ctx.fillText("AZÚCARES",0,12);ctx.restore();
    };
    if(product==="mantecol"){
      const g=ctx.createLinearGradient(0,0,w,h);g.addColorStop(0,"#f7f7f3");g.addColorStop(.58,"#e7e8e6");g.addColorStop(1,"#cfd1d0");
      ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
      ctx.strokeStyle="#aeb1b2";ctx.lineWidth=10;ctx.strokeRect(8,8,w-16,h-16);
      ctx.fillStyle="#d21f36";ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(250,80,260,160,0,260);ctx.lineTo(0,0);ctx.fill();
      ctx.beginPath();ctx.moveTo(w,0);ctx.bezierCurveTo(770,120,820,280,w,370);ctx.lineTo(w,0);ctx.fill();
      ctx.strokeStyle="#d21f36";ctx.lineWidth=18;ctx.beginPath();ctx.moveTo(20,360);ctx.bezierCurveTo(280,280,470,480,760,360);ctx.stroke();
      ctx.textAlign="left";ctx.textBaseline="middle";ctx.font="italic 900 104px Georgia";ctx.lineWidth=10;ctx.strokeStyle="#fff";
      ctx.strokeText("MANTEcol",65,158);ctx.fillStyle="#d21f36";ctx.fillText("MANTEcol",65,158);
      ctx.font="italic 800 66px Georgia";ctx.fillStyle="#c82035";ctx.fillText("Clásico",75,236);
      ctx.fillStyle="#333";ctx.font="700 23px Arial";ctx.fillText("ELABORADO ARTESANALMENTE DESDE 1940",75,65);
      ctx.fillStyle="#7d583b";ctx.fillRect(565,270,320,150);
      ctx.fillStyle="#d8bd91";ctx.beginPath();ctx.moveTo(585,325);ctx.lineTo(690,278);ctx.lineTo(800,310);ctx.lineTo(855,380);ctx.lineTo(730,418);ctx.lineTo(610,388);ctx.closePath();ctx.fill();
      ctx.strokeStyle="#ad8b61";ctx.lineWidth=7;for(let y=330;y<405;y+=24){ctx.beginPath();ctx.moveTo(610,y);ctx.lineTo(840,y-12);ctx.stroke();}
      octagon(790,85,48);octagon(895,85,48);
      ctx.fillStyle="#333";ctx.font="900 34px Arial";ctx.fillText("111 g",75,440);
      ctx.fillStyle="#d21f36";ctx.font="900 28px Arial";ctx.fillText("SIN TACC · INDUSTRIA ARGENTINA",75,490);
    }else if(product==="milka"){
      const g=ctx.createLinearGradient(0,0,w,h);g.addColorStop(0,"#9a5bc0");g.addColorStop(.5,"#63248e");g.addColorStop(1,"#43166f");
      ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
      ctx.strokeStyle="#c7a6e4";ctx.lineWidth=9;ctx.strokeRect(9,9,w-18,h-18);
      ctx.fillStyle="#fff";ctx.textAlign="left";ctx.textBaseline="middle";ctx.font="italic 900 132px Georgia";
      ctx.shadowColor="#2e1050";ctx.shadowBlur=7;ctx.fillText("Milka",65,155);ctx.shadowBlur=0;
      // Small stylized cow mark and alpine motif.
      ctx.fillStyle="#f7f1e8";ctx.beginPath();ctx.ellipse(210,260,66,35,-.08,0,Math.PI*2);ctx.fill();
      ctx.fillStyle="#392448";ctx.beginPath();ctx.ellipse(190,253,18,13,0,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.ellipse(240,270,17,12,0,0,Math.PI*2);ctx.fill();
      ctx.fillStyle="#fff";ctx.font="900 42px Arial";ctx.fillText("¡GRACIAS!",65,345);
      ctx.font="800 30px Arial";ctx.fillText("LECHE",68,395);
      ctx.fillStyle="#d9a06e";ctx.fillRect(360,290,230,118);
      for(let row=0;row<2;row++)for(let col=0;col<4;col++){
        ctx.fillStyle=(row+col)%2?"#75432e":"#986044";ctx.fillRect(365+col*56,295+row*54,50,48);
      }
      ctx.fillStyle="#fff";ctx.font="900 26px Arial";ctx.fillText("CHOCOLATE CON LECHE",65,465);
      ctx.fillText("55 g",65,505);
      for(let i=0;i<4;i++)octagon(680+i*82,70,36);
    }else{
      const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,"#e01d25");g.addColorStop(.32,"#f8f5ed");g.addColorStop(1,"#fff");
      ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
      ctx.fillStyle="#d71920";ctx.fillRect(0,0,w,145);
      ctx.fillStyle="#fff";ctx.textAlign="left";ctx.textBaseline="middle";ctx.font="900 31px Arial";ctx.fillText("NO ES CHOCOLATADA",35,45);
      ctx.fillStyle="#ffe34f";ctx.fillRect(34,78,310,48);ctx.fillStyle="#c20d20";ctx.font="900 35px Arial";ctx.fillText("ES CINDOR",45,102);
      // Chocolate splash behind the wordmark.
      ctx.fillStyle="#6b2b20";ctx.beginPath();ctx.ellipse(510,300,310,190,-.1,0,Math.PI*2);ctx.fill();
      for(const [x,y,r] of [[270,190,38],[330,115,24],[720,160,32],[805,250,25],[375,450,26],[770,420,38]] as [number,number,number][]){
        ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
      }
      ctx.font="italic 900 142px Arial Black,Arial";ctx.lineWidth=18;ctx.strokeStyle="#b40f18";ctx.strokeText("CINDOR",115,310);
      ctx.fillStyle="#fff";ctx.fillText("CINDOR",115,310);
      ctx.fillStyle="#fff";ctx.font="900 35px Arial";ctx.fillText("HECHA CON LECHE",130,380);
      const claims=["PURO CACAO","CALCIO","PROTEÍNAS","VITAMINAS A y D"];
      claims.forEach((t,i)=>{const x=32+(i%2)*260,y=425+Math.floor(i/2)*52;ctx.fillStyle="#f5d23e";ctx.fillRect(x,y,245,39);ctx.fillStyle="#8f1720";ctx.font="900 21px Arial";ctx.fillText(t,x+9,y+20);});
      octagon(865,72,48);
      ctx.fillStyle="#d71920";ctx.font="900 40px Arial";ctx.fillText("1 L",875,492);
      ctx.fillStyle="#444";ctx.font="700 19px Arial";ctx.fillText("INDUSTRIA ARGENTINA",32,505);
    }
  },1024,540);
}
function createProduct(product:"mantecol"|"milka"|"cindor"):THREE.Group{
  const root=new THREE.Group();
  const plastic=mat("#f0f0e9",.36),silver=mat("#b9bec2",.42,.16),red=mat("#d21f36",.42),purple=mat("#69258e",.38),carton=mat("#f2eee4",.72);
  const texture=productLabelTexture(product);
  if(product==="mantecol"){
    box(root,[2.0,.82,.58],plastic,[0,0,0],false);
    box(root,[.10,.90,.62],red,[-1.02,0,0],false);box(root,[.10,.90,.62],red,[1.02,0,0],false);
    box(root,[1.82,.84,.025],silver,[0,0,.305],false);
    plane(root,1.94,.78,new THREE.MeshBasicMaterial({map:texture,toneMapped:false}),[0,0,.322]);
    for(const x of [-1.0,1.0])for(let i=0;i<5;i++)box(root,[.025,.82,.61],silver,[x+(i-2)*.018,0,.01],false);
  }else if(product==="milka"){
    box(root,[2.05,.76,.52],purple,[0,0,0],false);
    box(root,[.10,.78,.55],mat("#a98ac4"),[-1.04,0,0],false);box(root,[.10,.78,.55],mat("#a98ac4"),[1.04,0,0],false);
    plane(root,2.0,.72,new THREE.MeshBasicMaterial({map:texture,toneMapped:false}),[0,0,.273]);
    for(const x of [-1.0,1.0])for(let i=0;i<6;i++)box(root,[.018,.74,.50],mat("#b88bd2"),[x+(i-2.5)*.014,0,.015],false);
  }else{
    box(root,[1.42,2.20,.92],carton,[0,0,0],false);
    box(root,[1.44,.28,.94],mat("#d71920"),[0,1.12,0],false);
    box(root,[1.44,.20,.94],mat("#d71920"),[0,-1.10,0],false);
    plane(root,1.39,2.08,new THREE.MeshBasicMaterial({map:texture,toneMapped:false}),[0,0,.466]);
    const sideTexture=makeTexture((ctx,w,h)=>{ctx.fillStyle="#d71920";ctx.fillRect(0,0,w,h);ctx.fillStyle="#fff";ctx.font="900 90px Arial";ctx.textAlign="center";ctx.fillText("CINDOR",w/2,h/2);},300,600);
    plane(root,.88,2.08,new THREE.MeshBasicMaterial({map:sideTexture,toneMapped:false}),[.716,0,0]).rotation.y=Math.PI/2;
    box(root,[.24,.12,.24],mat("#c8c8c0"),[.36,1.22,.18],false);
  }
  root.traverse(obj=>{if(obj instanceof THREE.Mesh)obj.castShadow=true;});
  return root;
}
function createProducts():THREE.Group{
  const group=new THREE.Group();group.position.set(0,-1.08,-8.7);
  const mantecol=createProduct("mantecol");mantecol.position.set(0,.62,0);mantecol.scale.setScalar(.92);
  const milka=createProduct("milka");milka.position.set(0,.72,0);milka.scale.setScalar(.96);
  const cindor=createProduct("cindor");cindor.position.set(0,1.12,0);cindor.scale.setScalar(.82);
  group.add(mantecol,milka,cindor);return group;
}
function createHomeSet(home:THREE.Group){
  const floor=mat("#c9bda8",.92),wall=mat("#e5ddcc",.96),cabinet=mat("#a77c58",.84),counter=mat("#484c47",.7);
  const tile=new THREE.Mesh(new THREE.PlaneGeometry(34,30),floor);tile.rotation.x=-Math.PI/2;tile.position.set(0,-2.12,-1);home.add(tile);
  box(home,[34,13,.5],wall,[0,4.25,-13],false);
  box(home,[.5,13,30],wall,[-17,4.25,-1],false);box(home,[.5,13,30],wall,[17,4.25,-1],false);
  // Broad windows and soft morning light.
  box(home,[11,5.5,.08],mat("#8fc0d0",.35),[5.2,6.1,-12.68],false);
  for(const x of [0,5.2,10.4])box(home,[.14,5.6,.12],mat("#f1eee1"),[x,6.1,-12.56],false);
  box(home,[11,.14,.12],mat("#f1eee1"),[5.2,8.88,-12.56],false);
  // Kitchen cabinets and countertop.
  for(const x of [-10,-6.7,-3.4,0,3.4,6.7,10])
    box(home,[3.0,1.7,.78],cabinet,[x,7.2,-12.35],false);
  box(home,[15,.18,1.15],counter,[-1.5,5.95,-11.95],false);
  box(home,[15,.13,1.15],mat("#eee8d9"),[-1.5,6.10,-11.95],false);
  // Refrigerator covered with collected labels.
  box(home,[2.6,5.2,2.0],mat("#c8d0cb",.4,.18),[-12.3,1.0,-8.6],false);
  box(home,[2.42,4.96,.08],mat("#dce2dc",.38,.12),[-12.3,1.02,-7.56],false);
  box(home,[.055,.90,.045],mat("#858d88"),[-11.35,1.9,-7.48],false);
  for(let i=0;i<7;i++){
    const p=plane(home,.58,.72,new THREE.MeshBasicMaterial({map:paperTexture("ETIQUETA "+(i+1),"INGREDIENTES · COMPOSICIÓN")}),[-13.1+(i%3)*.76,2.75-Math.floor(i/3)*1.03,-7.50]);
    p.rotation.z=(i%2?-.035:.03);
  }
  // Table, cards and a Cindor label among the study notes.
  box(home,[7.6,.18,3.0],mat("#9a704c"),[-2.5,-.72,-4.3],false);
  for(const x of [-5.9,.9])for(const z of [-5.3,-3.3])box(home,[.14,1.55,.14],cabinet,[x,-1.48,z],false);
  for(let i=0;i<5;i++){
    const note=plane(home,1.15,.78,new THREE.MeshBasicMaterial({map:paperTexture("FICHA "+(i+1),"COMPOSICIÓN · ORDEN · NOTAS")}),[-5.2+i*1.32,-.60,-4.0]);
    note.rotation.x=-Math.PI/2;note.rotation.z=(i%2?-.05:.04);
  }
  const jar=new THREE.Mesh(new THREE.CylinderGeometry(.25,.25,.62,12),mat("#6f4d31"));jar.position.set(1.2,-.28,-4.45);home.add(jar);
  const label=plane(home,.48,.34,new THREE.MeshBasicMaterial({map:textTexture(["CINDOR","1 L"],"#6b3026","#d7b76e",44)}),[1.2,-.28,-4.19]);
  void label;
  box(home,[1.5,.08,.35],mat("#eee9dd"),[3.5,-.60,-4.0],false);
}
function createArenaSet(arena:THREE.Group):ArenaScreenSurface{
  const floor=mat("#303b3f",.92),concrete=mat("#657276",.92),dark=mat("#1c2b31",.9),gold=mat("#d7b76e",.48,.28);
  const f=new THREE.Mesh(new THREE.PlaneGeometry(38,44),floor);f.rotation.x=-Math.PI/2;f.position.set(0,-2.1,-3);arena.add(f);
  box(arena,[36,15,.7],concrete,[0,5.5,-18],false);
  box(arena,[.7,15,40],dark,[-18,5.5,-3],false);box(arena,[.7,15,40],dark,[18,5.5,-3],false);
  box(arena,[36,.45,40],dark,[0,13.1,-3],false);
  box(arena,[36,.22,1.0],gold,[0,12.6,-3],false);
  for(const x of [-13,-8,-3,3,8,13])box(arena,[.12,.12,34],gold,[x,12.62,-3],false);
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
function drawArenaScreen(ctx:CanvasRenderingContext2D,canvas:HTMLCanvasElement,texture:THREE.CanvasTexture,line:string,round:number,score:number){
  const g=ctx.createLinearGradient(0,0,canvas.width,canvas.height);g.addColorStop(0,"#17392f");g.addColorStop(1,"#0b1b25");
  ctx.fillStyle=g;ctx.fillRect(0,0,canvas.width,canvas.height);ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.fillStyle="#d7b76e";ctx.font="900 48px Arial";ctx.fillText("INGREDORA · LOWER BRACKET",canvas.width/2,90);
  ctx.fillStyle="#fffaf0";ctx.font="900 76px Arial Black,Arial";ctx.fillText(line.toUpperCase(),canvas.width/2,260,canvas.width*.88);
  if(round){ctx.fillStyle="#d7b76e";ctx.font="800 43px Arial";ctx.fillText("RONDA "+round+" / 3",canvas.width/2,390);ctx.fillText("PUNTAJE VALIDADO: "+score,canvas.width/2,480);}
  texture.needsUpdate=true;
}
function createMemorySet(memory:THREE.Group){
  const wall=mat("#c7c4b8",.94),shelf=mat("#886343",.76),edge=mat("#d9d1c0",.72);
  box(memory,[24,12,.6],wall,[0,3.8,-8],false);
  for(const y of [-.5,2.7,5.9])box(memory,[22,.22,2.0],shelf,[0,y,-6.5],false);
  for(const y of [-.35,2.85,6.05])box(memory,[22,.08,2.1],edge,[0,y+.18,-6.5],false);
  const colors=["#e5c14e","#8c3b2f","#a5c4b0","#d4a2b2","#4e7190","#d3a15b"];
  for(let row=0;row<3;row++)for(let col=0;col<8;col++){
    const color=mat(colors[(row*3+col)%colors.length],.65);
    box(memory,[.72,1.45,.65],color,[-9.4+col*2.7,row*3.2+.35,-6.9],false);
  }
  const carton=createProduct("cindor");carton.position.set(0,3.1,-4.85);carton.scale.setScalar(1.05);memory.add(carton);
  // Flashback de supermercado: se reconoce el envase en la góndola, sin mostrar ni leer la lista de ingredientes.
}
function createEpisodeSet():EpisodeSet{
  const scene=new THREE.Scene();scene.background=new THREE.Color("#d8d3c8");
  scene.fog=new THREE.Fog("#d8d3c8",55,110);
  scene.add(new THREE.HemisphereLight(0xfff2d8,0x4b5658,2.15));
  const sun=new THREE.DirectionalLight(0xffe0b0,3.25);sun.position.set(-12,22,16);sun.castShadow=true;scene.add(sun);
  const fill=new THREE.DirectionalLight(0xc7e7ff,1.15);fill.position.set(14,13,-12);scene.add(fill);
  const home=new THREE.Group(),arena=new THREE.Group(),memory=new THREE.Group();scene.add(home,arena,memory);
  createHomeSet(home);const arenaScreen=createArenaSet(arena);createMemorySet(memory);
  const actors:DinerRig[]=[];
  const names:DinnerSpeaker[]=["bruno","martina","tomas","valentina","ernesto"];
  names.forEach(name=>{
    const actor=createDiner(name,0,0,0,false,true,false,false,false,true,name==="martina"||name==="valentina",true,name==="martina"||name==="valentina");
    actor.root.scale.setScalar(.72);if(name==="martina"||name==="valentina")actor.head.scale.setScalar(.92);
    scene.add(actor.root);actors.push(actor);
  });
  const extras:ExtraRig[]=[createExtra("mora",0,0),createExtra("ines",0,0),createExtra("ramiro",0,0)];
  extras.forEach(extra=>{extra.root.scale.setScalar(.72);scene.add(extra.root);});
  const stations=[createStation("ENTRE PARTIDAS",-8.2),createStation("LOS ETIQUETADORES",7.3)];
  stations.forEach(station=>arena.add(station.root));
  const products=createProducts();arena.add(products);
  home.visible=true;arena.visible=false;memory.visible=false;
  return {scene,home,arena,memory,actors,extras,stations,products,arenaScreen};
}
function placeCast(set:EpisodeSet,zone:Season3Episode2Zone){
  const homePos:Record<string,[number,number]>={bruno:[-4.4,-2.8],martina:[-.6,-2.8],tomas:[3.4,-2.6],valentina:[-7.0,-3.5],ernesto:[6.7,-3.1],mora:[0,0],ines:[0,0],ramiro:[0,0]};
  const arenaPos:Record<string,[number,number]>={bruno:[-11.2,2.9],martina:[-8.8,2.9],tomas:[-10.0,4.0],valentina:[-7.0,4.0],ernesto:[-5.5,2.9],mora:[0,4.8],ines:[5.8,2.9],ramiro:[8.3,2.9]};
  const positions=zone==="home"?homePos:arenaPos;
  for(const actor of set.actors){
    const [x,z]=positions[actor.name];actor.x=x;actor.z=z;actor.root.position.set(x,-1.92,z);
    actor.root.rotation.y=zone==="arena"?Math.PI:0;actor.root.visible=zone!=="memory";
  }
  for(const extra of set.extras){
    const [x,z]=positions[extra.name];extra.x=x;extra.z=z;extra.root.position.set(x,-1.92,z);
    extra.root.rotation.y=zone==="arena"&&extra.name!=="mora"?Math.PI:0;
    extra.root.visible=zone==="arena"&&(extra.name==="mora"||extra.name==="ines"||extra.name==="ramiro") ;
  }
}
function findActor(set:EpisodeSet,name:Season3Episode2Speaker|undefined):CastRig|undefined{
  if(!name)return undefined;
  return set.actors.find(a=>a.name===name)??set.extras.find(a=>a.name===name);
}
function animateActors(set:EpisodeSet,cue:Season3Episode2Cue|undefined,time:number,typing:boolean){
  const all:CastRig[]=[...set.actors,...set.extras];
  all.forEach((actor,index)=>{
    const talking=actor.name===cue?.speaker,phase=index*.77;
    const isTypist=typing&&(actor.name==="martina"||actor.name==="ramiro");
    const progress=cue?Math.max(0,Math.min(.999,(time-cue.start)/Math.max(.1,cue.end-cue.start))):0;
    const syllables=cue?.text.toLowerCase().match(/[aeiouáéíóúü]/g)?.length??2;
    const open=talking?.035+Math.pow(Math.max(0,Math.sin(progress*Math.max(2,syllables)*Math.PI*2)),.8)*.40:.025;
    actor.mouth.scale.set(1,open,1);
    actor.head.rotation.y=THREE.MathUtils.lerp(actor.head.rotation.y,cue?.look===actor.name?-.04:Math.sin(time*.38+phase)*.014,.12);
    actor.head.rotation.x=isTypist?.12:(talking?Math.sin(time*3+phase)*.018:Math.sin(time*.6+phase)*.008);
    const celebrating=cue?.id==="63-martina-catorce"||cue?.id==="64-mora-final-parcial";
    const isTeam=actor.name!=="mora"&&actor.name!=="ines"&&actor.name!=="ramiro";
    const dance=celebrating&&isTeam;
    const amp=dance?.82:(talking?.075:.022);
    actor.leftArm.rotation.z=dance?-1.05-Math.sin(time*8+phase)*.38:-.05-Math.sin(time*1.6+phase)*amp;
    actor.rightArm.rotation.z=dance?1.05+Math.sin(time*8+phase+.6)*.38:.05+Math.sin(time*1.6+phase+.6)*amp;
    actor.leftArm.rotation.x=isTypist?-.58+Math.sin(time*14+phase)*.035:-.08;
    actor.rightArm.rotation.x=isTypist?-.66+Math.sin(time*15+phase+.6)*.035:-.08;
    if(actor.leftLeg&&actor.rightLeg){
      actor.leftLeg.rotation.x=Math.sin(time*.7+phase)*.012;
      actor.rightLeg.rotation.x=Math.sin(time*.7+phase+Math.PI)*.012;
    }
    actor.root.position.y=-1.92+(dance?Math.abs(Math.sin(time*8+phase))*.30:Math.abs(Math.sin(time*.75+phase))*.006);
    if(dance&&actor.leftLeg&&actor.rightLeg){actor.leftLeg.rotation.x=Math.sin(time*8+phase)*.48;actor.rightLeg.rotation.x=Math.sin(time*8+phase+Math.PI)*.48;}
  });
}
function cameraFor(camera:THREE.PerspectiveCamera,actor:CastRig|undefined,shot:string){
  if(shot==="home-wide"){camera.position.set(0,7.3,22);camera.lookAt(0,1.6,-5);camera.fov=62;}
  else if(shot==="home-table"){camera.position.set(-1.5,5.5,13);camera.lookAt(-1.5,.3,-3.8);camera.fov=51;}
  else if(shot==="arena-wide"){camera.position.set(0,10.8,30);camera.lookAt(0,4.9,-9.5);camera.fov=64;}
  else if(shot==="ep-station"){camera.position.set(-8.3,11.5,16.5);camera.lookAt(-8.3,-.1,.1);camera.fov=50;}
  else if(shot==="rival-station"){camera.position.set(7.2,11.5,16.5);camera.lookAt(7.2,-.1,.1);camera.fov=50;}
  else if(shot==="match-screen"){camera.position.set(0,.1,1.3);camera.lookAt(0,.2,-9.0);camera.fov=39;}
  else if(shot==="memory-detail"){camera.position.set(3.2,4.1,9.5);camera.lookAt(3.2,3.9,-4.0);camera.fov=37;}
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
function drawCaptions(ctx:CanvasRenderingContext2D,pkg:Season3Episode2Package,time:number){
  const cue=pkg.dialogue.find(item=>time>=item.start&&time<=item.end);
  if(!cue||!cue.text.trim())return;
  const labels:Record<Season3Episode2Speaker,string>={
    bruno:"BRUNO",martina:"MARTINA",tomas:"TOMÁS",valentina:"VALENTINA",ernesto:"ERNESTO",
    mora:"MORA",ines:"INÉS · LOS ETIQUETADORES",ramiro:"RAMIRO · LOS ETIQUETADORES"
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
function drawEpisodeCard(ctx:CanvasRenderingContext2D,pkg:Season3Episode2Package,time:number){
  const cue=pkg.dialogue.find(item=>item.id==="episode-card");
  if(!cue||time<cue.start||time>cue.end)return;
  const alpha=Math.max(0,Math.min(1,(time-cue.start)/.25,(cue.end-time)/.25));
  ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle="rgba(6,26,21,.98)";ctx.fillRect(0,0,pkg.width,pkg.height);
  ctx.strokeStyle="#dfc37e";ctx.lineWidth=2.5;ctx.strokeRect(pkg.width*.10,pkg.height*.25,pkg.width*.80,pkg.height*.50);
  ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#dfc37e";
  ctx.font="900 "+Math.round(25*pkg.width/720)+"px Arial";ctx.fillText("INGREDORA ORIGINALS",pkg.width/2,pkg.height*.355);
  ctx.fillStyle="#fffaf0";ctx.font="900 "+Math.round(46*pkg.width/720)+"px Arial Black,Arial";
  ctx.fillText("ENTRE PARTIDAS",pkg.width/2,pkg.height*.47);
  ctx.fillStyle="#f0d18b";ctx.font="900 "+Math.round(25*pkg.width/720)+"px Arial";
  ctx.fillText("T3E2 · LOS ETIQUETADORES",pkg.width/2,pkg.height*.59);ctx.restore();
}
function drawScore(ctx:CanvasRenderingContext2D,pkg:Season3Episode2Package,time:number){
  const round=pkg.rounds.filter(item=>time>=item.start).slice(-1)[0];
  if(!round||time>=pkg.endCardStart)return;
  const complete=time>=round.end;
  const rival=complete?round.rivalTotal:round.rivalTotal-round.rivalPoints;
  const team=complete?round.teamTotal:round.teamTotal-round.teamPoints;
  const x=pkg.width*.11,y=pkg.height*.03,w=pkg.width*.78,h=pkg.height*.14,scale=pkg.width/720;
  ctx.save();ctx.fillStyle="rgba(7,20,28,.96)";ctx.fillRect(x,y,w,h);
  ctx.strokeStyle="#d7b76e";ctx.lineWidth=1.5*scale;ctx.strokeRect(x,y,w,h);
  ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#e8c97e";
  ctx.font="900 "+Math.round(12*scale)+"px Arial";ctx.fillText("LOWER BRACKET · RONDA "+round.roundIndex+"/3",pkg.width/2,y+h*.2);
  ctx.fillStyle="#fffaf0";ctx.font="900 "+Math.round(19*scale)+"px Arial";
  ctx.fillText(round.productName,pkg.width/2,y+h*.47);
  ctx.font="900 "+Math.round(14*scale)+"px Arial";ctx.fillStyle="#d7b76e";
  ctx.fillText("ETIQUETADORES "+rival+"     ·     ENTRE PARTIDAS "+team,pkg.width/2,y+h*.80);
  ctx.restore();
}
function drawEndCard(ctx:CanvasRenderingContext2D,pkg:Season3Episode2Package,time:number){
  if(time<pkg.endCardStart)return;
  const alpha=Math.max(0,Math.min(1,(time-pkg.endCardStart)/.45)),scale=pkg.width/720;
  ctx.save();ctx.globalAlpha=alpha;
  const gradient=ctx.createLinearGradient(0,0,0,pkg.height);
  gradient.addColorStop(0,"rgba(15,46,37,.99)");gradient.addColorStop(.58,"rgba(16,58,40,.99)");gradient.addColorStop(1,"rgba(5,15,13,1)");
  ctx.fillStyle=gradient;ctx.fillRect(0,0,pkg.width,pkg.height);
  ctx.strokeStyle="rgba(223,195,126,.85)";ctx.lineWidth=2*scale;ctx.strokeRect(pkg.width*.09,pkg.height*.18,pkg.width*.82,pkg.height*.64);
  ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#dfc37e";
  ctx.font="900 "+Math.round(23*scale)+"px Arial";ctx.fillText("INGREDORA ORIGINALS",pkg.width/2,pkg.height*.265);
  ctx.fillStyle="#fffaf0";ctx.font="900 "+Math.round(50*scale)+"px Arial Black,Arial";
  ctx.fillText("ENTRE PARTIDAS",pkg.width/2,pkg.height*.39);
  ctx.fillStyle="#f0d18b";ctx.font="900 "+Math.round(24*scale)+"px Arial";
  ctx.fillText("31 — 30",pkg.width/2,pkg.height*.50);
  ctx.fillStyle="#fffaf0";ctx.font="900 "+Math.round(30*scale)+"px Arial";
  ctx.fillText("SIGUEN EN CARRERA",pkg.width/2,pkg.height*.61);
  ctx.fillStyle="#dfc37e";ctx.font="900 "+Math.round(21*scale)+"px Arial";
  ctx.fillText("T3E2 · LOS ETIQUETADORES",pkg.width/2,pkg.height*.71);
  ctx.restore();
}
export async function renderEntrePartidasSeason3Episode2ToMP4(pkg:Season3Episode2Package,onProgress:(progress:Season3Episode2Progress)=>void,signal?:AbortSignal):Promise<Blob>{
  if(pkg.schemaVersion!==1||pkg.engineVersion!=="entre-partidas-season3-episode2-1.0.0"||pkg.chapterNumber!==2||pkg.chapterTitle!=="Los Etiquetadores")
    throw new Error("El paquete T3E2 no es compatible con este renderer.");
  if(pkg.width!==720||pkg.height!==1280||pkg.fps!==30||!pkg.dialogue.length||pkg.durationSeconds<=0||pkg.dialogue.some(c=>c.end<=c.start))
    throw new Error("T3E2 requiere un paquete vertical 720×1280 válido a 30 FPS.");
  const format=new Mp4OutputFormat({fastStart:"in-memory"}),quality=new Quality({bitrate:6_700_000});
  const codec=await getFirstEncodableVideoCodec(format.getSupportedVideoCodecs(),{width:pkg.width,height:pkg.height,frameRate:pkg.fps,quality});
  if(!codec)throw new Error("Chromium no ofrece un codificador MP4 compatible.");
  const scale=.75,renderer=new THREE.WebGLRenderer({antialias:false,alpha:false,powerPreference:"high-performance"});
  renderer.setSize(Math.round(pkg.width*scale),Math.round(pkg.height*scale),false);renderer.setPixelRatio(1);
  renderer.shadowMap.enabled=false;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
  const set=createEpisodeSet(),camera=new THREE.PerspectiveCamera(48,pkg.width/pkg.height,.1,180),desired=new THREE.PerspectiveCamera(48,pkg.width/pkg.height,.1,180);
  const canvas=document.createElement("canvas");canvas.width=pkg.width;canvas.height=pkg.height;
  const ctx=canvas.getContext("2d");if(!ctx)throw new Error("No se pudo crear el lienzo de T3E2.");
  const target=new BufferTarget(),output=new Output({format,target}),video=new CanvasSource(canvas,{codec,quality});
  output.addVideoTrack(video,{frameRate:pkg.fps});
  output.setMetadataTags({title:pkg.title,artist:"Ingredora — Entre Partidas · Temporada 3",date:new Date(pkg.createdAt)});
  const totalFrames=Math.round(pkg.durationSeconds*pkg.fps);let started=false,previousShot="";
  try{
    await output.start();started=true;
    for(let frame=0;frame<totalFrames;frame++){
      if(signal?.aborted)throw new Error("Render cancelado.");
      const time=frame/pkg.fps,cue=pkg.dialogue.find(item=>time>=item.start&&time<=item.end);
      const held=cue?undefined:pkg.dialogue.reduce<Season3Episode2Cue|undefined>((latest,item)=>item.end<time?item:latest,undefined);
      const active=cue??held,zone=active?.zone??"home",shot=active?.shot??"home-wide";
      set.home.visible=zone==="home";set.arena.visible=zone==="arena";set.memory.visible=zone==="memory";
      placeCast(set,zone==="memory"?"arena":zone);
      const round=pkg.rounds.filter(item=>time>=item.start).slice(-1)[0];
      const productRound=round&&time<=round.end+2?round.roundIndex:0;
      set.products.visible=zone==="arena"&&productRound>0;
      set.products.children.forEach((product,index)=>{product.visible=productRound>0&&index===productRound-1;});
      set.stations.forEach(station=>{
        station.root.visible=zone==="arena";
        if(zone==="arena"&&frame%6===0)
          drawStation(station,round?.productName??"Esperando producto",round?Math.max(0,Math.min(1,(time-round.start)/30)):0);
      });
      if(zone==="arena"&&frame%6===0){
        const rivalTotal=round?(time>=round.end?round.rivalTotal:round.rivalTotal-round.rivalPoints):0;
        drawArenaScreen(
          set.arenaScreen.context,set.arenaScreen.canvas,set.arenaScreen.texture,
          round?round.productName:"Los Etiquetadores",round?.roundIndex??0,rivalTotal
        );
      }
      animateActors(set,active,time,Boolean(round&&time<=round.end));
      const subject=cue?findActor(set,cue.speaker):undefined;
      if(zone==="arena"&&shot==="speaker"&&subject)subject.root.rotation.y=0;
      cameraFor(desired,subject,shot);
      const shotId=zone+":"+shot+":"+(active?.speaker??"hold");
      if(shotId!==previousShot||frame===0){
        camera.position.copy(desired.position);camera.quaternion.copy(desired.quaternion);camera.fov=desired.fov;previousShot=shotId;
      }
      camera.updateProjectionMatrix();renderer.render(set.scene,camera);
      ctx.filter="saturate(1.38) brightness(1.045) contrast(1.055)";
      ctx.drawImage(renderer.domElement,0,0,pkg.width,pkg.height);ctx.filter="none";
      drawEpisodeCard(ctx,pkg,time);drawScore(ctx,pkg,time);drawCaptions(ctx,pkg,time);drawEndCard(ctx,pkg,time);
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
