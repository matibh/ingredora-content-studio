import * as THREE from "three";
import {
  BufferTarget, CanvasSource, Output, Quality, Mp4OutputFormat, getFirstEncodableVideoCodec,
} from "mediabunny";
import { createDiner, type DinnerSpeaker, type DinerRig } from "./entrePartidasDinner";

export type Season3Episode2Speaker = DinnerSpeaker | "mora" | "ines" | "ramiro";
export type Season3Episode2Zone = "intro" | "studio" | "arena";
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
  scene:THREE.Scene;intro:THREE.Group;studio:THREE.Group;arena:THREE.Group;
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
function drawArenaScreen(ctx:CanvasRenderingContext2D,canvas:HTMLCanvasElement,texture:THREE.CanvasTexture,productName:string,round:number,score:number){
  const g=ctx.createLinearGradient(0,0,canvas.width,canvas.height);g.addColorStop(0,"#142d3c");g.addColorStop(.52,"#174e43");g.addColorStop(1,"#101e2b");
  ctx.fillStyle=g;ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.strokeStyle="#d7b76e";ctx.lineWidth=12;ctx.strokeRect(18,18,canvas.width-36,canvas.height-36);
  ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.fillStyle="#d7b76e";ctx.font="900 48px Arial";ctx.fillText("INGREDORA CREATORS CHAMPIONSHIP",canvas.width/2,88,canvas.width*.92);
  ctx.strokeStyle="rgba(255,255,255,.28)";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(78,145);ctx.lineTo(canvas.width-78,145);ctx.stroke();
  ctx.fillStyle="#fffaf0";ctx.font="900 66px Arial Black,Arial";ctx.fillText("LOS ETIQUETADORES",canvas.width/2,238,canvas.width*.92);
  ctx.fillStyle="#e4c77c";ctx.font="900 52px Arial";ctx.fillText("VS",canvas.width/2,326);
  ctx.fillStyle="#fffaf0";ctx.font="900 72px Arial Black,Arial";ctx.fillText("ENTRE PARTIDAS",canvas.width/2,420,canvas.width*.92);
  ctx.fillStyle="#172c39";ctx.fillRect(120,486,canvas.width-240,74);
  ctx.fillStyle="#e8ca7b";ctx.font="900 48px Arial";ctx.fillText("LOWER BRACKET",canvas.width/2,523);
  ctx.fillStyle="#d5e6e3";ctx.font="700 26px Arial";
  ctx.fillText(round?"RONDA "+round+"/3 · "+productName.toUpperCase()+" · "+score+" PUNTOS ETIQUETADORES":"PARTIDA OFICIAL",canvas.width/2,606,canvas.width*.92);
  texture.needsUpdate=true;
}
function createEpisodeSet():EpisodeSet{
  const scene=new THREE.Scene();scene.background=new THREE.Color("#a5d5ed");scene.fog=new THREE.Fog("#d7edf4",92,190);
  scene.add(new THREE.HemisphereLight(0xeaf8ff,0x75816b,2.2));
  const sun=new THREE.DirectionalLight(0xffe5bf,3.1);sun.position.set(-14,24,18);sun.castShadow=true;scene.add(sun);
  const fill=new THREE.DirectionalLight(0xc8eaff,1.9);fill.position.set(16,13,-18);scene.add(fill);
  const intro=new THREE.Group(),studio=new THREE.Group(),arena=new THREE.Group();scene.add(intro,studio,arena);
  createIntroSet(intro);createStudioSet(studio);const arenaScreen=createArenaSet(arena);
  const actors:DinerRig[]=[];const names:DinnerSpeaker[]=["bruno","martina","tomas","valentina","ernesto"];
  names.forEach(name=>{
    const actor=createDiner(name,0,0,0,false,true,false,false,false,true,name==="martina"||name==="valentina",true,name==="martina"||name==="valentina");
    actor.root.scale.setScalar(.72);if(name==="martina"||name==="valentina")actor.head.scale.setScalar(.92);
    scene.add(actor.root);actors.push(actor);
  });
  const extras:ExtraRig[]=[createExtra("mora",0,0),createExtra("ines",0,0),createExtra("ramiro",0,0)];
  extras.forEach(extra=>{extra.root.scale.setScalar(.72);scene.add(extra.root);});
  const stations=[createStation("ENTRE PARTIDAS",-8.2),createStation("LOS ETIQUETADORES",7.3)];stations.forEach(station=>arena.add(station.root));
  const products=createProducts();arena.add(products);
  intro.visible=true;studio.visible=false;arena.visible=false;
  return {scene,intro,studio,arena,actors,extras,stations,products,arenaScreen};
}
function placeCast(set:EpisodeSet,zone:Season3Episode2Zone,typing=false){
  // T2E6 studio blocking: the cast stays behind the same warm wood recording desk.
  const studioPos:Record<string,[number,number]>={bruno:[0,-.95],martina:[-1.35,-.95],tomas:[2.65,-.95],valentina:[1.4,-.95],ernesto:[-2.7,-.95],mora:[2.75,-.95],ines:[0,0],ramiro:[0,0]};
  const arenaPos:Record<string,[number,number]>={bruno:[-11.2,2.9],martina:[-8.8,2.9],tomas:[-10.0,4.0],valentina:[-7.0,4.0],ernesto:[-5.5,2.9],mora:[0,4.8],ines:[5.8,2.9],ramiro:[8.3,2.9]};
  const positions=zone==="arena"?arenaPos:studioPos;
  for(const actor of set.actors){
    const [x,z]=positions[actor.name];actor.x=x;actor.z=z;actor.root.position.set(x,-1.92,z);
    // Dialogue: face the camera. During the timed round, turn to the computer and keyboard.
    actor.root.rotation.y=zone==="arena"&&typing?Math.PI:0;actor.root.visible=zone!=="intro";
  }
  for(const extra of set.extras){
    const [x,z]=positions[extra.name];extra.x=x;extra.z=z;extra.root.position.set(x,-1.92,z);
    // Mora stays presenter-facing; Inés and Ramiro turn to their computer only while competing.
    extra.root.rotation.y=extra.name!=="mora"&&zone==="arena"&&typing?Math.PI:0;
    extra.root.visible=zone==="arena";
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
    const finalApplause=cue?.id==="studio-outro";
    const isTeam=actor.name!=="mora"&&actor.name!=="ines"&&actor.name!=="ramiro";
    const dance=celebrating&&isTeam,clapping=finalApplause&&isTeam;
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
}
function cameraFor(camera:THREE.PerspectiveCamera,actor:CastRig|undefined,shot:string){
  if(shot==="intro-wide"||shot==="episode-card"){camera.position.set(0,14.8,43.5);camera.lookAt(0,12.2,-13.3);camera.fov=50.5;}
  else if(shot==="studio-wide"){camera.position.set(0,1.22,5.22);camera.lookAt(0,1.12,-.6);camera.fov=70;}
  else if(shot==="arena-wide"){camera.position.set(0,10.8,30);camera.lookAt(0,4.9,-9.5);camera.fov=64;}
  else if(shot==="ep-station"){camera.position.set(-8.3,11.5,16.5);camera.lookAt(-8.3,-.1,.1);camera.fov=50;}
  else if(shot==="rival-station"){camera.position.set(7.2,11.5,16.5);camera.lookAt(7.2,-.1,.1);camera.fov=50;}
  else if(shot==="match-screen"){camera.position.set(0,.1,1.3);camera.lookAt(0,.2,-9.0);camera.fov=39;}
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
  if(!cue||time<cue.start||time>cue.end||time>=3.6)return;
  const scale=pkg.width/720,alpha=Math.max(0,Math.min(1,(time-.18)/.25,(3.6-time)/.3));
  ctx.save();ctx.globalAlpha=alpha;
  const x=pkg.width*.07,y=pkg.height*.025,w=pkg.width*.86,h=pkg.height*.16;
  ctx.fillStyle="rgba(5,23,21,.86)";ctx.fillRect(x,y,w,h);ctx.strokeStyle="#dfc37e";ctx.lineWidth=2*scale;ctx.strokeRect(x,y,w,h);
  ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#dfc37e";
  ctx.font="900 "+Math.round(16*scale)+"px Arial";ctx.fillText("INGREDORA ORIGINALS",pkg.width/2,pkg.height*.055);
  ctx.fillStyle="#fffaf0";ctx.font="900 "+Math.round(36*scale)+"px Arial Black,Arial";ctx.fillText("ENTRE PARTIDAS",pkg.width/2,pkg.height*.102);
  ctx.fillStyle="#f0d18b";ctx.font="900 "+Math.round(14*scale)+"px Arial";ctx.fillText("T3E2 · LOS ETIQUETADORES",pkg.width/2,pkg.height*.145);
  ctx.restore();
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
      const active=cue??held,zone=active?.zone??"intro",shot=active?.shot??"intro-wide";
      set.intro.visible=zone==="intro";set.studio.visible=zone==="studio";set.arena.visible=zone==="arena";
      const round=pkg.rounds.filter(item=>time>=item.start).slice(-1)[0];
      const typing=Boolean(round&&time<=round.end);
      placeCast(set,zone,typing);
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
      animateActors(set,active,time,typing);
      const subject=cue?findActor(set,cue.speaker):undefined;
      cameraFor(desired,subject,shot);
      const shotId=zone+":"+shot+":"+(active?.speaker??"hold");
      if(shotId!==previousShot||frame===0){
        camera.position.copy(desired.position);camera.quaternion.copy(desired.quaternion);camera.fov=desired.fov;previousShot=shotId;
      }
      camera.updateProjectionMatrix();renderer.render(set.scene,camera);
      ctx.filter="saturate(1.38) brightness(1.045) contrast(1.055)";
      ctx.drawImage(renderer.domElement,0,0,pkg.width,pkg.height);ctx.filter="none";
      drawEpisodeCard(ctx,pkg,time);if(zone==="arena")drawScore(ctx,pkg,time);drawCaptions(ctx,pkg,time);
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
