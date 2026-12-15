import * as THREE from "three";
import {
  BufferTarget, CanvasSource, Output, Quality, Mp4OutputFormat, getFirstEncodableVideoCodec,
} from "mediabunny";
import { createDiner, type DinnerSpeaker, type DinerRig } from "./entrePartidasDinner";

export type Season3Episode1Speaker = DinnerSpeaker | "mora" | "creator" | "rival";
export type Season3Episode1Zone = "loft" | "exterior" | "auditorium";
export type Season3Episode1Cue = {
  id: string; speaker: Season3Episode1Speaker; text: string; start: number; end: number;
  zone: Season3Episode1Zone; shot: string; look?: Season3Episode1Speaker | "group"; laugh?: boolean;
  round?: number;
};
export type Season3Episode1Round = {
  roundIndex: number; productId: string; productName: string;
  start: number; end: number; proPoints: number; teamPoints: number;
  proTotal: number; teamTotal: number;
};
export type Season3Episode1Package = {
  schemaVersion: 1; engineVersion: "entre-partidas-season3-episode1-1.0.0";
  id: string; title: string; chapterNumber: 1; chapterTitle: "La humillación";
  outputFileName: string; createdAt: string; fps: number; width: number; height: number;
  durationSeconds: number; endCardStart: number; revealAt: number;
  rounds: Season3Episode1Round[]; dialogue: Season3Episode1Cue[];
};
export type Season3Episode1Progress = { frame: number; totalFrames: number; percent: number };

type ExtraRig = {
  name: "mora" | "creator" | "rival"; root: THREE.Group; head: THREE.Group; mouth: THREE.Mesh;
  leftArm: THREE.Group; rightArm: THREE.Group; leftLeg: THREE.Group; rightLeg: THREE.Group;
  x: number; z: number;
};
type CastRig = DinerRig | ExtraRig;
type CompetitionStation = {
  root: THREE.Group; canvas: HTMLCanvasElement; context: CanvasRenderingContext2D;
  texture: THREE.CanvasTexture; team: "ENTRE PARTIDAS" | "MODO PRO";
};
type Season3Episode1Set = {
  scene: THREE.Scene; loft: THREE.Group; exterior: THREE.Group; auditorium: THREE.Group;
  actors: CastRig[]; creator: ExtraRig; rival: ExtraRig; rivalTeam: THREE.Group;
  screen: THREE.Mesh; revealLight: THREE.PointLight; productDisplay: THREE.Group;
  stations: CompetitionStation[];
};

const mat = (color: string, roughness = .82, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });
const box = (parent: THREE.Object3D, size: [number,number,number], material: THREE.Material,
  pos: [number,number,number], cast = true) => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...pos); mesh.castShadow = cast; mesh.receiveShadow = true; parent.add(mesh); return mesh;
};
const plane = (parent: THREE.Object3D,w:number,h:number,material:THREE.Material,pos:[number,number,number]) => {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w,h),material); mesh.position.set(...pos); parent.add(mesh); return mesh;
};

function createCompetitionStation(team:"ENTRE PARTIDAS"|"MODO PRO",x:number):CompetitionStation{
  const root=new THREE.Group();root.position.set(x,0,.48);
  const isPro=team==="MODO PRO";
  const wood=mat(isPro?"#263e51":"#17583d",.7);
  const trim=mat(isPro?"#43c8d2":"#d7b76e",.52,.18);
  const dark=mat("#17262d",.46,.08);
  const metal=mat("#aeb9be",.42,.42);
  const key=mat("#e6e8df",.72);
  // One substantial team desk, with legs and a broad front fascia.
  box(root,[6.6,.16,1.95],wood,[0,-.65,.47],false);
  for(const xLeg of [-3.08,3.08])for(const zLeg of [-.27,1.20]){
    box(root,[.16,1.36,.16],metal,[xLeg,-1.35,zLeg],false);
    box(root,[.28,.08,.25],dark,[xLeg,-2.01,zLeg],false);
  }
  box(root,[6.45,.75,.10],dark,[0,-1.12,1.43],false);
  box(root,[6.45,.045,.12],trim,[0,-.745,1.43],false);
  const badgeTexture=textTexture([isPro?"MODO PRO":"ENTRE PARTIDAS"],{width:1000,height:220,
    background:isPro?"#173047":"#17583d",accent:isPro?"#4bd0d9":"#d7b76e",fontSize:104});
  const badge=plane(root,4.65,.46,new THREE.MeshBasicMaterial({map:badgeTexture,toneMapped:false}),[0,-1.10,1.49]);
  badge.rotation.z=0;
  // Monitor body, stand, screen and a full keyboard; the screen texture is double-sided for the broadcast.
  box(root,[2.38,1.48,.16],dark,[0,.18,-.20],false);
  box(root,[.17,.64,.15],metal,[0,-.25,-.30],false);
  box(root,[.78,.08,.42],metal,[0,-.47,-.05],false);
  const canvas=document.createElement("canvas");canvas.width=1000;canvas.height=640;
  const context=canvas.getContext("2d");if(!context)throw new Error("No se pudo crear la pantalla de la computadora.");
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;
  const screenMat=new THREE.MeshBasicMaterial({map:texture,toneMapped:false,side:THREE.DoubleSide});
  plane(root,2.16,1.25,screenMat,[0,.18,-.108]);
  // Keyboard plate and individual keycaps, all visibly resting on the desktop.
  box(root,[2.18,.075,.62],dark,[0,-.48,.83],false);
  for(let row=0;row<4;row++)for(let col=0;col<15;col++){
    const k=box(root,[.105,.025,.092],key,[-1.0+col*.143,-.433,.61+row*.135],false);
    k.castShadow=false;
  }
  box(root,[.20,.07,.28],dark,[1.36,-.48,.84],false);
  const mouseWheel=box(root,[.035,.018,.08],metal,[1.36,-.435,.84],false);
  mouseWheel.castShadow=false;
  const station:CompetitionStation={root,canvas,context,texture,team};
  drawCompetitionStationScreen(station,"Esperando producto",0,0);
  return station;
}
function drawCompetitionStationScreen(
  station:CompetitionStation,productName:string,progress:number,entered:number
){
  const {context:ctx,canvas,texture}=station;
  const isPro=station.team==="MODO PRO";
  const bg=ctx.createLinearGradient(0,0,canvas.width,canvas.height);
  bg.addColorStop(0,isPro?"#132b3b":"#0f3025");bg.addColorStop(1,"#07151d");
  ctx.fillStyle=bg;ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.textAlign="left";ctx.textBaseline="middle";ctx.fillStyle="#e6c87d";
  ctx.font="900 36px Arial";ctx.fillText("INGREDORA",48,47);
  ctx.textAlign="right";ctx.fillStyle="#fff";ctx.font="800 31px Arial";ctx.fillText(station.team,952,47);
  ctx.strokeStyle="rgba(220,231,223,.30)";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(42,87);ctx.lineTo(958,87);ctx.stroke();
  ctx.textAlign="left";ctx.fillStyle="#fff";ctx.font="800 37px Arial";ctx.fillText(productName.toUpperCase(),48,142,720);
  const seconds=Math.max(0,Math.ceil(30*(1-progress)));
  ctx.textAlign="right";ctx.fillStyle=seconds<=6?"#ffca66":"#8de3b7";
  ctx.font="900 "+(seconds===0?"54px":"65px")+" Arial";
  ctx.fillText(seconds===0?"TIEMPO":"00:"+String(seconds).padStart(2,"0"),952,142);
  ctx.textAlign="left";ctx.fillStyle="#c7d4d4";ctx.font="700 26px Arial";
  ctx.fillText("LISTA PRIVADA · SOLO ESTE EQUIPO",48,206);
  ctx.textAlign="right";ctx.fillStyle="#e6c87d";ctx.font="800 25px Arial";ctx.fillText("BORRADORES: "+entered,952,206);
  ctx.textAlign="left";ctx.fillStyle="#e3e9e5";ctx.font="800 28px Arial";ctx.fillText("INGREDIENTES REGISTRADOS",48,266);
  const visibleRows=Math.max(0,Math.min(5,entered));
  for(let i=0;i<5;i++){
    const y=322+i*56;
    ctx.fillStyle=i<visibleRows?(isPro?"#255b6b":"#246749"):"rgba(255,255,255,.055)";
    ctx.fillRect(48,y,904,42);
    ctx.fillStyle=i<visibleRows?"#fff":"rgba(255,255,255,.22)";
    ctx.font="700 23px Arial";
    ctx.fillText(i<visibleRows?"RESPUESTA REGISTRADA":"ESCRIBIR INGREDIENTE…",68,y+22);
    if(i<visibleRows){
      ctx.fillStyle=isPro?"#55d5de":"#e6c87d";ctx.fillRect(875,y+12,46,17);
    }
  }
  ctx.fillStyle="#b6c7c7";ctx.font="700 22px Arial";ctx.fillText("ENTER PARA ENVIAR",48,618);
  ctx.fillStyle="#e6c87d";ctx.fillRect(335,605,4,28);
  texture.needsUpdate=true;
}
function textTexture(lines:string[], options:{width?:number;height?:number;background?:string;accent?:string;fontSize?:number}={}) {
  const canvas=document.createElement("canvas");canvas.width=options.width??1200;canvas.height=options.height??520;
  const ctx=canvas.getContext("2d");if(!ctx)throw new Error("No se pudo crear el cartel de Ingredora.");
  const gradient=ctx.createLinearGradient(0,0,canvas.width,canvas.height);
  gradient.addColorStop(0,"#102d24");gradient.addColorStop(.55,"#1d5940");gradient.addColorStop(1,"#0d251e");
  ctx.fillStyle=options.background??gradient;ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.strokeStyle=options.accent??"#d7bd78";ctx.lineWidth=14;ctx.strokeRect(18,18,canvas.width-36,canvas.height-36);
  ctx.textAlign="center";ctx.textBaseline="middle";
  const lineHeight=canvas.height/(lines.length+1);
  lines.forEach((line,index)=>{
    const size=options.fontSize??(lines.length===1?140:124);
    ctx.font="900 "+size+"px Arial Black, Arial, sans-serif";ctx.fillStyle="#fffaf0";
    ctx.shadowColor="rgba(0,0,0,.42)";ctx.shadowBlur=10;ctx.fillText(line,canvas.width/2,lineHeight*(index+1),canvas.width*.88);
  });
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;return map;
}

function createCompetitionProducts():THREE.Group{
  const display=new THREE.Group();
  const platformY=-1.09,productZ=-12.1;

  const makeTexture=(width:number,height:number,draw:(ctx:CanvasRenderingContext2D)=>void)=>{
    const canvas=document.createElement("canvas");canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext("2d");if(!ctx)throw new Error("No se pudo crear una etiqueta de producto.");
    draw(ctx);
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
    texture.anisotropy=8;return texture;
  };
  const addCurvedLabel=(parent:THREE.Group,width:number,height:number,radius:number,y:number,texture:THREE.Texture,segments=24)=>{
    const positions:number[]=[],uvs:number[]=[],indices:number[]=[];
    for(let row=0;row<=1;row++){
      for(let column=0;column<=segments;column++){
        const u=column/segments,x=(u-.5)*width;
        const z=Math.sqrt(Math.max(.001,radius*radius-x*x))+.008;
        positions.push(x,y+(row===0?height/2:-height/2),z);
        uvs.push(u,row===0?1:0);
      }
    }
    for(let column=0;column<segments;column++){
      const a=column,b=segments+1+column,c=column+1,d=segments+2+column;
      indices.push(a,b,c,c,b,d);
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
    geometry.setAttribute("uv",new THREE.Float32BufferAttribute(uvs,2));
    geometry.setIndex(indices);geometry.computeVertexNormals();
    const label=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({map:texture,toneMapped:false,side:THREE.DoubleSide}));
    parent.add(label);return label;
  };
  const warning=(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,label:string)=>{
    const cut=w*.12;
    ctx.beginPath();ctx.moveTo(x+cut,y);ctx.lineTo(x+w-cut,y);ctx.lineTo(x+w,y+h*.22);
    ctx.lineTo(x+w,y+h*.78);ctx.lineTo(x+w-cut,y+h);ctx.lineTo(x+cut,y+h);
    ctx.lineTo(x,y+h*.78);ctx.lineTo(x,y+h*.22);ctx.closePath();
    ctx.fillStyle="#151515";ctx.fill();ctx.strokeStyle="#fff";ctx.lineWidth=5;ctx.stroke();
    ctx.fillStyle="#fff";ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.font="900 28px Arial";ctx.fillText("EXCESO EN",x+w/2,y+h*.32,w*.84);
    const words=label.split(" ");
    ctx.font="900 30px Arial";
    if(words.length>1){ctx.fillText(words.slice(0,2).join(" "),x+w/2,y+h*.58,w*.84);ctx.fillText(words.slice(2).join(" "),x+w/2,y+h*.82,w*.84);}
    else ctx.fillText(label,x+w/2,y+h*.68,w*.84);
  };

  // NUTELLA 350 g — squat brown spread jar, white ribbed screw cap and Argentine front label.
  const nutella=new THREE.Group();
  const spread=mat("#492316",.24,.015);spread.flatShading=true;
  const jarProfile=[
    new THREE.Vector2(0,0),new THREE.Vector2(.45,0),new THREE.Vector2(.54,.035),
    new THREE.Vector2(.60,.13),new THREE.Vector2(.615,.30),new THREE.Vector2(.615,.82),
    new THREE.Vector2(.59,1.00),new THREE.Vector2(.51,1.11),new THREE.Vector2(.49,1.20),
    new THREE.Vector2(.49,1.25),new THREE.Vector2(0,1.25)
  ];
  const jarBody=new THREE.Mesh(new THREE.LatheGeometry(jarProfile,16),spread);
  jarBody.castShadow=true;jarBody.receiveShadow=true;nutella.add(jarBody);
  const baseRim=new THREE.Mesh(new THREE.CylinderGeometry(.54,.56,.075,16),mat("#32180f",.3));
  baseRim.position.y=.055;nutella.add(baseRim);
  const jarShoulder=new THREE.Mesh(new THREE.CylinderGeometry(.50,.49,.12,16),spread);
  jarShoulder.position.y=1.20;nutella.add(jarShoulder);
  const whiteLid=mat("#f5f2e9",.68);whiteLid.flatShading=true;
  const lid=new THREE.Mesh(new THREE.CylinderGeometry(.55,.55,.19,12),whiteLid);
  lid.position.y=1.355;nutella.add(lid);
  const lidTop=new THREE.Mesh(new THREE.CylinderGeometry(.548,.55,.025,12),whiteLid);
  lidTop.position.y=1.462;nutella.add(lidTop);
  const nutellaTexture=makeTexture(1200,660,ctx=>{
    const bg=ctx.createLinearGradient(0,0,0,660);bg.addColorStop(0,"#fffef9");bg.addColorStop(1,"#f2eee2");
    ctx.fillStyle=bg;ctx.fillRect(0,0,1200,660);
    warning(ctx,30,24,265,190,"AZÚCARES");warning(ctx,322,24,265,190,"GRASAS TOTALES");
    warning(ctx,615,24,265,190,"GRASAS SATURADAS");warning(ctx,908,24,265,190,"CALORÍAS");
    ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.font="900 italic 220px Arial";ctx.fillStyle="#111";ctx.fillText("nut",430,355);
    ctx.fillStyle="#df1825";ctx.fillText("ella",760,355);
    ctx.font="600 42px Arial";ctx.fillStyle="#303030";ctx.fillText("PASTA DULCE CON AVELLANAS Y CACAO",600,425);
    // Simple low-poly bread, spread and hazelnut illustration, matching the real label's lower panel.
    ctx.save();ctx.translate(565,535);ctx.rotate(-.12);
    ctx.fillStyle="#d6a35f";ctx.beginPath();ctx.moveTo(-220,-48);ctx.lineTo(-40,-78);ctx.lineTo(110,-24);ctx.lineTo(90,70);ctx.lineTo(-155,68);ctx.closePath();ctx.fill();
    ctx.fillStyle="#61311b";ctx.beginPath();ctx.moveTo(-178,-34);ctx.lineTo(-45,-62);ctx.lineTo(85,-20);ctx.lineTo(72,48);ctx.lineTo(-142,48);ctx.closePath();ctx.fill();ctx.restore();
    for(const [x,y] of [[815,510],[870,535],[920,500]] as const){
      ctx.fillStyle="#a96b2e";ctx.beginPath();ctx.ellipse(x,y,30,23,.2,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle="#6e401e";ctx.lineWidth=5;ctx.beginPath();ctx.ellipse(x,y,30,23,.2,0,Math.PI*2);ctx.stroke();
    }
    ctx.font="800 34px Arial";ctx.fillStyle="#222";ctx.textAlign="right";ctx.fillText("FERRERO",1150,555);
    ctx.font="800 42px Arial";ctx.fillText("350 g",1145,615);
  });
  addCurvedLabel(nutella,1.18,.67,.622,.66,nutellaTexture);
  nutella.position.set(0,platformY,productZ);nutella.scale.setScalar(1.72);display.add(nutella);

  // COCA-COLA SABOR ORIGINAL 354 ml CAN — Argentine red aluminium can with silver rims.
  const cola=new THREE.Group();
  const canRed=new THREE.MeshStandardMaterial({color:"#e51b2b",roughness:.42,metalness:.08,flatShading:true});
  const silver=mat("#c5c9c9",.42,.58);silver.flatShading=true;
  const darkFoot=mat("#303438",.48,.35);darkFoot.flatShading=true;
  const canProfile=[
    new THREE.Vector2(0,0),new THREE.Vector2(.34,0),new THREE.Vector2(.405,.035),
    new THREE.Vector2(.447,.09),new THREE.Vector2(.462,.16),new THREE.Vector2(.462,1.46),
    new THREE.Vector2(.438,1.54),new THREE.Vector2(.378,1.62),new THREE.Vector2(.355,1.66),
    new THREE.Vector2(.355,1.72),new THREE.Vector2(0,1.72)
  ];
  const canBody=new THREE.Mesh(new THREE.LatheGeometry(canProfile,12),canRed);
  canBody.castShadow=true;canBody.receiveShadow=true;cola.add(canBody);
  const baseFoot=new THREE.Mesh(new THREE.CylinderGeometry(.345,.36,.035,12),darkFoot);
  baseFoot.position.y=.018;cola.add(baseFoot);
  const canLid=new THREE.Mesh(new THREE.CylinderGeometry(.352,.352,.028,12),silver);
  canLid.position.y=1.728;cola.add(canLid);
  const pullTab=new THREE.Mesh(new THREE.CapsuleGeometry(.065,.13,2,8),silver);
  pullTab.rotation.x=Math.PI/2;pullTab.position.set(0,1.75,.035);cola.add(pullTab);
  const tabOpening=new THREE.Mesh(new THREE.CylinderGeometry(.043,.043,.009,8),darkFoot);
  tabOpening.position.set(0,1.747,.035);cola.add(tabOpening);
  const tabRivet=new THREE.Mesh(new THREE.CylinderGeometry(.027,.027,.012,8),silver);
  tabRivet.position.set(0,1.748,-.075);cola.add(tabRivet);
  const colaTexture=makeTexture(1200,920,ctx=>{
    ctx.fillStyle="#e51b2b";ctx.fillRect(0,0,1200,920);
    const shine=ctx.createLinearGradient(0,0,1200,0);
    shine.addColorStop(0,"rgba(90,0,0,.30)");shine.addColorStop(.18,"rgba(255,255,255,.05)");
    shine.addColorStop(.48,"rgba(255,255,255,.20)");shine.addColorStop(.82,"rgba(255,255,255,.02)");
    shine.addColorStop(1,"rgba(90,0,0,.26)");ctx.fillStyle=shine;ctx.fillRect(0,0,1200,920);
    warning(ctx,65,35,285,210,"AZÚCARES");warning(ctx,390,35,285,210,"CALORÍAS");
    ctx.fillStyle="#101010";ctx.fillRect(705,55,430,170);
    ctx.strokeStyle="#f5f5f5";ctx.lineWidth=8;ctx.strokeRect(705,55,430,170);
    ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#fff";
    ctx.font="900 34px Arial";ctx.fillText("CONTIENE CAFEÍNA",920,115);
    ctx.font="700 25px Arial";ctx.fillText("EVITAR EN NIÑOS/AS",920,175);
    ctx.font="italic 900 188px 'Brush Script MT','Segoe Script',cursive";ctx.fillStyle="#fff";
    ctx.shadowColor="rgba(90,0,0,.14)";ctx.shadowBlur=5;ctx.fillText("Coca-Cola",600,470);
    ctx.shadowBlur=0;ctx.font="900 48px Arial";ctx.fillText("SABOR ORIGINAL",600,575);
    ctx.font="800 35px Arial";ctx.fillText("354 mL",250,805);
    ctx.font="600 24px Arial";ctx.textAlign="right";
    ctx.fillText("BEBIDA SIN ALCOHOL GASIFICADA",1125,760);
    ctx.fillText("DE EXTRACTOS VEGETALES",1125,800);
    ctx.font="700 22px Arial";ctx.fillText("INDUSTRIA ARGENTINA",1125,845);
  });
  addCurvedLabel(cola,.88,1.19,.468,1.02,colaTexture,16);
  cola.position.set(0,platformY,productZ);cola.scale.setScalar(1.67);display.add(cola);

  // JORGITO NEGRO 55 g — gold pillow wrapper, red top bands, warning octagons and the mascot badge.
  const alfajor=new THREE.Group();
  const goldFilm=new THREE.MeshStandardMaterial({color:"#d7ad64",roughness:.38,metalness:.34,flatShading:true});
  const packageShape=new THREE.Shape();
  packageShape.moveTo(-.80,-.34);packageShape.quadraticCurveTo(-.89,-.34,-.91,-.22);
  packageShape.lineTo(-.91,.22);packageShape.quadraticCurveTo(-.89,.34,-.80,.34);
  packageShape.lineTo(.80,.34);packageShape.quadraticCurveTo(.89,.34,.91,.22);
  packageShape.lineTo(.91,-.22);packageShape.quadraticCurveTo(.89,-.34,.80,-.34);packageShape.closePath();
  const wrapperGeometry=new THREE.ExtrudeGeometry(packageShape,{
    depth:.36,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.035,bevelThickness:.035,curveSegments:4
  });
  wrapperGeometry.translate(0,0,-.18);
  const wrapper=new THREE.Mesh(wrapperGeometry,goldFilm);wrapper.castShadow=true;wrapper.receiveShadow=true;alfajor.add(wrapper);
  for(const side of [-1,1]){
    const fin=box(alfajor,[.15,.70,.38],goldFilm,[side*.88,0,0],false);
    fin.rotation.y=side*.08;
    for(let ridge=0;ridge<4;ridge++){
      const line=box(alfajor,[.018,.64,.018],mat("#f2d394",.48,.2),[side*(.84+ridge*.025),0,.205],false);
      line.rotation.z=side*.04;
    }
    void fin;
  }
  const jorgitoTexture=makeTexture(1400,620,ctx=>{
    const goldGradient=ctx.createLinearGradient(0,0,0,620);goldGradient.addColorStop(0,"#f6d796");goldGradient.addColorStop(.5,"#d9ad67");goldGradient.addColorStop(1,"#f5d69b");
    ctx.fillStyle=goldGradient;ctx.fillRect(0,0,1400,620);
    ctx.fillStyle="#b72b24";ctx.fillRect(0,0,1400,38);ctx.fillRect(0,48,1400,14);ctx.fillRect(0,78,1400,9);
    warning(ctx,25,104,170,132,"AZÚCARES");warning(ctx,210,104,170,132,"GRASAS TOTALES");
    warning(ctx,395,104,170,132,"GRASAS SATURADAS");warning(ctx,580,104,170,132,"CALORÍAS");
    // Red round mascot badge with a simple cream face silhouette.
    ctx.beginPath();ctx.arc(240,415,142,0,Math.PI*2);ctx.fillStyle="#c93430";ctx.fill();
    ctx.beginPath();ctx.arc(240,415,112,0,Math.PI*2);ctx.fillStyle="#f6e3bd";ctx.fill();
    ctx.fillStyle="#6a3824";ctx.beginPath();ctx.arc(240,380,82,Math.PI,Math.PI*2);ctx.fill();
    ctx.fillStyle="#25201d";ctx.fillRect(190,404,22,14);ctx.fillRect(270,404,22,14);
    ctx.beginPath();ctx.arc(240,445,42,0,Math.PI);ctx.strokeStyle="#542d26";ctx.lineWidth=10;ctx.stroke();
    ctx.textAlign="left";ctx.textBaseline="middle";ctx.fillStyle="#28211d";
    ctx.font="900 70px Georgia";ctx.fillText("ALFAJOR",435,315);
    ctx.font="italic 900 150px Georgia";ctx.fillText("Jorgito",435,430);
    ctx.font="900 35px Arial";ctx.fillText("INDUSTRIA ARGENTINA",445,510);
    ctx.textAlign="right";ctx.font="900 39px Arial";ctx.fillText("PESO NETO",1350,330);ctx.fillText("55 g",1350,380);
    // Cut alfajor illustration: two biscuit layers, dulce de leche and dark coating.
    ctx.save();ctx.translate(1110,495);
    ctx.fillStyle="#3d211b";ctx.beginPath();ctx.ellipse(0,0,190,70,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#c88b4c";ctx.fillRect(-140,-32,280,40);
    ctx.fillStyle="#a54e27";ctx.fillRect(-140,8,280,30);
    ctx.fillStyle="#d7a05b";ctx.fillRect(-140,38,280,28);
    ctx.fillStyle="#4b241d";ctx.fillRect(-140,-38,280,16);ctx.restore();
    for(let y=560;y<620;y+=22){ctx.fillStyle="#28211d";ctx.fillRect(0,y,1400,10);}
  });
  const front=plane(alfajor,1.78,.70,new THREE.MeshBasicMaterial({map:jorgitoTexture,toneMapped:false}),[0,0,.226]);
  front.rotation.z=0;
  const topSeam=box(alfajor,[1.72,.025,.37],mat("#d6ad68",.42,.28),[0,.362,0],false);
  topSeam.rotation.z=0;
  wrapperGeometry.computeBoundingBox();
  const packageBottom=wrapperGeometry.boundingBox?.min.y??-.375;
  const packScale=1.65;
  // Place the actual beveled wrapper bounds exactly on the stage, not the label plane.
  alfajor.position.set(0,platformY-packageBottom*packScale,productZ);alfajor.scale.setScalar(packScale);display.add(alfajor);

  display.children.forEach(child=>child.visible=false);
  return display;
}
function createMora(x:number,z:number):ExtraRig{
  const root=new THREE.Group();root.position.set(x,-1.92,z);
  const skin=mat("#925d47"),hair=mat("#211915",.98),dress=mat("#783f98",.72),shade=mat("#5d2e78",.78),shoe=mat("#29252e");
  box(root,[.88,1.30,.56],dress,[0,2.05,-.035]);box(root,[.88,.38,.60],shade,[0,1.34,.02]);
  const legs:THREE.Group[]=[];
  for(const side of [-1,1]){const leg=new THREE.Group();leg.position.set(side*.24,.82,.025);root.add(leg);legs.push(leg);box(leg,[.44,.72,.39],skin,[0,0,0]);box(leg,[.44,.58,.34],skin,[0,-.41,.025]);box(leg,[.44,.18,.48],shoe,[0,-.91,.14]);}
  const head=new THREE.Group();head.position.set(0,3.02,.02);root.add(head);box(head,[.78,.84,.70],skin,[0,0,0]);box(head,[.90,.68,.79],hair,[0,.28,-.16]);
  const curls:Array<[number,number,number,number]>=[[-.4,.48,.53,.2],[-.22,.6,.48,.22],[0,.65,.46,.22],[.22,.6,.48,.22],[.4,.48,.53,.2],[-.46,.22,.49,.18],[.46,.22,.49,.18],[-.3,.72,.24,.22],[-.08,.78,.22,.22],[.18,.75,.22,.22],[.38,.66,.19,.2],[-.38,.66,-.22,.22],[-.18,.78,-.28,.22],[.08,.8,-.28,.22],[.32,.7,-.24,.22]];
  curls.forEach(([cx,cy,cz,s])=>box(head,[s,s,s],hair,[cx,cy,cz],false));
  const ivory=mat("#fff5e8"),pupil=mat("#211a18");
  for(const side of [-1,1]){box(head,[.14,.09,.022],ivory,[side*.17,.04,.356],false);box(head,[.052,.068,.016],pupil,[side*.17,.035,.372],false);box(head,[.15,.026,.016],hair,[side*.17,.15,.35],false);}
  const mouth=box(head,[.25,.085,.035],mat("#a92742"),[0,-.25,.365],false);
  const arm=(side:number)=>{const p=new THREE.Group();p.position.set(side*.54,2.52,.02);root.add(p);box(p,[.23,.68,.23],skin,[side*.02,-.30,.03]);box(p,[.21,.62,.21],skin,[side*.03,-.94,.075]);return p;};
  return {name:"mora",root,head,mouth,leftArm:arm(-1),rightArm:arm(1),leftLeg:legs[0],rightLeg:legs[1],x,z};
}
function makeCreatorCapBadge(){
  const canvas=document.createElement("canvas");canvas.width=640;canvas.height=180;
  const ctx=canvas.getContext("2d");if(!ctx)throw new Error("No se pudo crear la insignia de la gorra.");
  ctx.fillStyle="#f4efdc";ctx.fillRect(0,0,640,180);ctx.strokeStyle="#d7b76e";ctx.lineWidth=12;ctx.strokeRect(8,8,624,164);
  ctx.fillStyle="#17563c";ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="900 78px Arial Black,Arial,sans-serif";ctx.fillText("INGREDORA",320,94,580);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;return texture;
}
function createCreator(x:number,z:number):ExtraRig{
  const root=new THREE.Group();root.position.set(x,-1.92,z);
  const skin=mat("#c58f70"),hair=mat("#171719",.92),beard=mat("#211b1a",.98),beardEdge=mat("#302724",.98);
  const shirt=mat("#47718a",.72),shirtShade=mat("#345a72",.82),pants=mat("#333b45"),shoe=mat("#242a30");
  // Torso and a broad hip block overlap; the upper legs tuck into the pelvis.
  box(root,[.96,1.32,.58],shirt,[0,2.08,-.04]);box(root,[.98,.56,.62],pants,[0,1.25,.015]);box(root,[.98,.12,.64],shirtShade,[0,1.43,.005]);
  const legs:THREE.Group[]=[];
  for(const side of [-1,1]){
    const leg=new THREE.Group();leg.position.set(side*.24,.82,.025);root.add(leg);legs.push(leg);
    box(leg,[.50,.88,.46],pants,[0,.08,.02]);box(leg,[.47,.62,.42],pants,[0,-.43,.045]);box(leg,[.50,.18,.50],shoe,[0,-.91,.14]);
  }
  const head=new THREE.Group();head.position.set(0,3.02,.02);root.add(head);box(head,[.82,.86,.72],skin,[0,0,0]);
  // Black hair remains visible at the back and temples beneath the Ingredora cap.
  box(head,[.86,.44,.68],hair,[0,.08,-.105]);
  for(const side of [-1,1])box(head,[.14,.38,.20],hair,[side*.345,-.015,.22]);
  // Low-poly green cap with a forward brim and a clean, readable INGREDORA badge.
  const capMaterial=mat("#17643f",.86),capShade=mat("#104b32",.9),badge=mat("#f4efdc",.75);
  const crown=new THREE.Mesh(new THREE.CylinderGeometry(.36,.43,.25,8,1),capMaterial);crown.position.set(0,.435,-.025);crown.rotation.y=Math.PI/8;head.add(crown);
  box(head,[.86,.065,.34],capShade,[0,.355,.255],false);box(head,[.60,.205,.035],badge,[0,.445,.385],false);
  const badgeMap=makeCreatorCapBadge();plane(head,.565,.155,new THREE.MeshBasicMaterial({map:badgeMap,toneMapped:false}),[0,.445,.406]);
  // Restore the original blocky beard; complete it with painted sideburns and cheek edges.
  box(head,[.72,.35,.23],beard,[0,-.33,.29]);box(head,[.24,.21,.25],beard,[-.24,-.18,.30]);box(head,[.24,.21,.25],beard,[.24,-.18,.30]);
  for(const side of [-1,1]){
    box(head,[.14,.34,.18],beardEdge,[side*.345,-.105,.255]);box(head,[.18,.22,.16],beardEdge,[side*.285,-.31,.325]);
    box(head,[.17,.105,.11],beard,[side*.09,-.19,.405]);
  }
  box(head,[.30,.10,.10],beard,[0,-.38,.405]);
  const ivory=mat("#fff5e8"),pupil=mat("#211a18");
  for(const side of [-1,1]){
    box(head,[.14,.095,.025],ivory,[side*.18,.06,.374],false);box(head,[.052,.07,.02],pupil,[side*.18,.055,.395],false);
    box(head,[.15,.025,.03],hair,[side*.18,.17,.386],false);
  }
  const mouth=box(head,[.17,.035,.025],mat("#713d36"),[0,-.255,.455],false);
  const arm=(side:number)=>{const p=new THREE.Group();p.position.set(side*.59,2.50,.02);root.add(p);box(p,[.34,.72,.34],shirt,[side*.02,-.13,.02]);box(p,[.23,.68,.23],skin,[side*.03,-.82,.075]);return p;};
  root.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=false;o.receiveShadow=false;}});
  return {name:"creator",root,head,mouth,leftArm:arm(-1),rightArm:arm(1),leftLeg:legs[0],rightLeg:legs[1],x,z};
}
function createRival(x:number,z:number):ExtraRig{
  const root=new THREE.Group();root.position.set(x,-1.92,z);
  const skin=mat("#c99070"),hair=mat("#28252a",.94),navy=mat("#243545",.72);
  const cyan=mat("#31bec9",.6),pants=mat("#293641"),shoe=mat("#19232c");
  box(root,[.98,1.34,.60],navy,[0,2.08,-.04]);box(root,[1.0,.56,.62],pants,[0,1.25,.015]);// Float the cyan belt slightly in front of the trousers to prevent coplanar z-fighting.
  box(root,[1.02,.105,.10],cyan,[0,1.43,.37]);
  box(root,[.17,.075,.035],mat("#d7b76e",.55,.25),[0,1.43,.44],false);
  const legs:THREE.Group[]=[];
  for(const side of [-1,1]){const leg=new THREE.Group();leg.position.set(side*.24,.82,.025);root.add(leg);legs.push(leg);
    box(leg,[.50,.88,.46],pants,[0,.08,.02]);box(leg,[.47,.62,.42],pants,[0,-.43,.045]);box(leg,[.50,.18,.50],shoe,[0,-.91,.14]);}
  const head=new THREE.Group();head.position.set(0,3.02,.02);root.add(head);box(head,[.82,.86,.72],skin,[0,0,0]);
  box(head,[.86,.22,.70],hair,[0,.37,-.035]);box(head,[.60,.15,.43],hair,[.08,.43,.12]);
  box(head,[.14,.30,.18],hair,[-.34,.12,.19]);box(head,[.14,.30,.18],hair,[.34,.12,.19]);
  const ivory=mat("#fff5e8"),pupil=mat("#211a18");
  for(const side of [-1,1]){box(head,[.14,.095,.025],ivory,[side*.18,.06,.374],false);box(head,[.052,.07,.02],pupil,[side*.18,.055,.395],false);
    box(head,[.15,.025,.03],hair,[side*.18,.17,.386],false);}
  const mouth=box(head,[.20,.035,.025],mat("#713d36"),[0,-.255,.455],false);
  const arm=(side:number)=>{const p=new THREE.Group();p.position.set(side*.59,2.50,.02);root.add(p);box(p,[.34,.72,.34],navy,[side*.02,-.13,.02]);box(p,[.23,.68,.23],skin,[side*.03,-.82,.075]);return p;};
  root.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=false;o.receiveShadow=false;}});
  return {name:"rival",root,head,mouth,leftArm:arm(-1),rightArm:arm(1),leftLeg:legs[0],rightLeg:legs[1],x,z};
}
function createModoProTeam():THREE.Group{
  const team=new THREE.Group();
  const pants=mat("#293641",.84),shoe=mat("#17232c",.78),ivory=mat("#fff5e8");
  const designs=[
    {skin:"#925b49",hair:"#c77be8",shirt:"#243545",accent:"#31bec9",style:"bob"},
    {skin:"#e1b18e",hair:"#29b8d0",shirt:"#2b4055",accent:"#50d5db",style:"spikes"},
    {skin:"#b87857",hair:"#d94c91",shirt:"#26394b",accent:"#31bec9",style:"ponytail"},
    {skin:"#c9916c",hair:"#d87937",shirt:"#30465a",accent:"#4dd0d4",style:"curls"},
  ];
  const offsets=[-2.7,-.92,.92,2.7];
  designs.forEach((design,index)=>{
    const person=new THREE.Group();
    person.position.set(offsets[index],0,index%2===0?-.22:.22);
    person.scale.setScalar(.86);
    person.rotation.y=[-.06,.08,-.09,.05][index];
    team.add(person);
    const skin=mat(design.skin,.92),hair=mat(design.hair,.9),shirt=mat(design.shirt,.76),accent=mat(design.accent,.62);
    // Individually tailored jacket, shirt, waist and trousers.
    box(person,[.88,1.27,.54],shirt,[0,2.02,-.035]);
    box(person,[.92,.18,.56],accent,[0,1.48,.015]);
    box(person,[.62,.42,.055],mat("#344b5e",.76),[0,2.20,.275],false);
    box(person,[.10,.74,.035],accent,[0,2.0,.31],false);
    box(person,[.94,.34,.58],pants,[0,1.23,.015]);
    const legs:[THREE.Group,THREE.Group]=[new THREE.Group(),new THREE.Group()];
    for(let sideIndex=0;sideIndex<2;sideIndex++){
      const side=sideIndex===0?-1:1,leg=legs[sideIndex];
      leg.position.set(side*.24,.88,.02);person.add(leg);
      box(leg,[.39,.86,.39],pants,[0,-.06,0]);
      box(leg,[.38,.62,.37],pants,[0,-.56,.035]);
      box(leg,[.43,.18,.48],shoe,[0,-.92,.12]);
      box(leg,[.43,.045,.49],accent,[0,-.82,.12],false);
    }
    // Distinct upper-body silhouettes and expressive arms.
    const leftArm=new THREE.Group(),rightArm=new THREE.Group();
    leftArm.position.set(-.52,2.48,.015);rightArm.position.set(.52,2.48,.015);
    person.add(leftArm,rightArm);
    for(const [arm,side] of [[leftArm,-1],[rightArm,1]] as const){
      box(arm,[.31,.68,.35],shirt,[side*.015,-.12,0]);
      box(arm,[.24,.56,.26],skin,[side*.02,-.76,.045]);
      box(arm,[.13,.07,.13],accent,[side*.025,-.99,.19],false);
    }
    // Faces have visible eyes, brows, ears, nose and mouth, not blank NPC heads.
    const head=new THREE.Group();head.position.set(0,3.03,.015);person.add(head);
    box(head,[.72,.80,.66],skin,[0,0,0]);
    for(const side of [-1,1]){
      box(head,[.13,.18,.12],skin,[side*.39,-.02,.015],false);
      box(head,[.145,.09,.025],ivory,[side*.17,.075,.342],false);
      box(head,[.058,.072,.018],mat("#242126"),[side*.17,.07,.362],false);
      box(head,[.16,.035,.035],hair,[side*.17,.185,.342],false);
    }
    box(head,[.11,.15,.12],skin,[0,-.07,.355],false);
    box(head,[.20,.045,.025],mat("#743d3e"),[0,-.255,.346],false);
    // Four different colorful hair silhouettes.
    if(design.style==="bob"){
      box(head,[.82,.48,.72],hair,[0,.32,-.045]);
      // Keep the forehead fringe above the eyes; leave the face fully unobstructed.
      box(head,[.82,.12,.07],hair,[0,.29,.365],false);
      box(head,[.16,.54,.22],hair,[-.35,-.04,.15],false);
      box(head,[.16,.54,.22],hair,[.35,-.04,.15],false);
      box(head,[.42,.18,.12],hair,[-.07,.37,.34],false);
    }else if(design.style==="spikes"){
      box(head,[.78,.25,.70],hair,[0,.40,-.04]);
      for(const [x,y,z,tilt] of [[-.28,.54,.12,-.35],[-.10,.64,.10,-.10],[.10,.63,.08,.15],[.29,.52,.05,.38]]){
        const spike=new THREE.Mesh(new THREE.ConeGeometry(.16,.42,5),hair);
        spike.position.set(x,y,z);spike.rotation.z=tilt;head.add(spike);
      }
      box(head,[.16,.24,.18],hair,[.33,.17,.19],false);
    }else if(design.style==="ponytail"){
      box(head,[.80,.35,.68],hair,[0,.37,-.035]);
      box(head,[.77,.18,.16],hair,[0,.23,.34],false);
      box(head,[.19,.46,.22],hair,[-.34,-.12,.15],false);
      box(head,[.19,.46,.22],hair,[.34,-.12,.15],false);
      const pony=new THREE.Mesh(new THREE.CylinderGeometry(.15,.23,.92,7),hair);
      pony.position.set(.30,.03,-.42);pony.rotation.z=-.42;head.add(pony);
      box(head,[.22,.12,.18],mat("#f4cb55"),[.34,.15,-.10],false);
    }else{
      box(head,[.80,.28,.68],hair,[0,.39,-.03]);
      for(const [x,y,z] of [[-.30,.48,.10],[-.10,.57,.13],[.11,.54,.08],[.29,.45,.10],[-.24,.34,.22],[.15,.35,.24]]){
        const curl=new THREE.Mesh(new THREE.IcosahedronGeometry(.17,0),hair);
        curl.position.set(x,y,z);head.add(curl);
      }
      box(head,[.15,.26,.19],hair,[-.35,.12,.12],false);
    }
    // Different poses and details: folded arms, phone, and confident hand-on-hip.
    if(index===0){
      box(person,[.34,.16,.05],accent,[.30,2.12,.31],false);
      leftArm.rotation.z=.65;rightArm.rotation.z=-.65;leftArm.rotation.x=-.45;rightArm.rotation.x=-.45;
    }else if(index===1){
      box(person,[.22,.34,.10],accent,[-.28,2.32,.31],false);
      rightArm.rotation.z=-.38;rightArm.rotation.x=-.25;
    }else if(index===2){
      const phone=mat("#18242d",.55);box(rightArm,[.19,.32,.07],phone,[.025,-.38,.13],false);
      rightArm.rotation.z=-.32;rightArm.rotation.x=-.30;leftArm.rotation.z=.24;
    }else{
      box(person,[.42,.14,.05],accent,[-.08,2.18,.31],false);
      leftArm.rotation.z=.38;rightArm.rotation.z=-.38;leftArm.rotation.x=-.35;rightArm.rotation.x=-.35;
    }
    person.userData.cheerArms=[leftArm,rightArm];
    person.userData.cheerBase={
      y:person.position.y,z:person.rotation.z,
      leftZ:leftArm.rotation.z,rightZ:rightArm.rotation.z,
      leftX:leftArm.rotation.x,rightX:rightArm.rotation.x
    };
  });
  return team;
}
function animateModoProTeam(team:THREE.Group,cue:Season3Episode1Cue|undefined,time:number){
  const cheering=cue?.id==="42-modo-pro-celebra"||cue?.id==="54-modo-pro-celebra-cola";
  team.children.forEach((child,index)=>{
    const person=child as THREE.Group;
    const [leftArm,rightArm]=(person.userData.cheerArms as THREE.Group[]|undefined)??[];
    const base=person.userData.cheerBase as {y:number;z:number;leftZ:number;rightZ:number;leftX:number;rightX:number}|undefined;
    if(!leftArm||!rightArm||!base)return;
    if(cheering){
      const wave=Math.sin(time*10+index*.8)*.10;
      person.position.y=base.y+Math.abs(Math.sin(time*7+index*.7))*.075;
      person.rotation.z=base.z+Math.sin(time*4.5+index)*.035;
      leftArm.rotation.z=-1.02+wave;rightArm.rotation.z=1.02-wave;
      leftArm.rotation.x=-.16;rightArm.rotation.x=-.16;
    }else{
      person.position.y=base.y;person.rotation.z=base.z;
      leftArm.rotation.z=base.leftZ;rightArm.rotation.z=base.rightZ;
      leftArm.rotation.x=base.leftX;rightArm.rotation.x=base.rightX;
    }
  });
}
function createSeason3Episode1Set():Season3Episode1Set{
  const scene=new THREE.Scene();scene.background=new THREE.Color("#a5d5ed");scene.fog=new THREE.Fog("#d7edf4",92,190);
  const loft=new THREE.Group(),exterior=new THREE.Group(),auditorium=new THREE.Group();scene.add(loft,exterior,auditorium);
  const daylight=new THREE.DirectionalLight(0xffe5bf,3.1);daylight.position.set(-14,24,18);scene.add(daylight);
  const fill=new THREE.DirectionalLight(0xc8eaff,1.9);fill.position.set(16,13,-18);scene.add(fill);
  scene.add(new THREE.HemisphereLight(0xeaf8ff,0x75816b,2.2));
  const concrete=mat("#d6d8cf",.95),white=mat("#f0eee3",.9),dark=mat("#263b3c",.82),ivory=mat("#fff5e8");
  const green=mat("#17613f",.88),gold=mat("#d7b76e",.78),navy=mat("#213b51",.82);
  const wood=mat("#a97850",.9);
  const glass=new THREE.MeshStandardMaterial({color:"#a8d8e8",roughness:.28,metalness:.02,transparent:true,opacity:.72,flatShading:true});
  const logo=textTexture(["INGREDORA"],{width:1000,height:260,fontSize:160,accent:"#d8bd7b"});
  // EXTERIOR — a six-level Ingredora headquarters with strong, simple architectural masses.
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(60,56),mat("#c0c9c1",.98));
  ground.rotation.x=-Math.PI/2;ground.position.set(0,-2.12,1);ground.receiveShadow=true;exterior.add(ground);
  box(exterior,[19.4,27.6,3.2],concrete,[0,12.0,-13.5],false);
  box(exterior,[20.8,.8,4.1],dark,[0,-1.72,-13.25],false);
  box(exterior,[20.6,.62,4.0],white,[0,26.15,-13.35],false);
  box(exterior,[19.8,.42,3.5],gold,[0,26.72,-13.45],false);
  // Broad corner piers and horizontal floor bands make each storey easy to read.
  for(const x of [-9.3,9.3]){
    box(exterior,[.42,26.0,.62],white,[x,11.9,-11.76],false);
    box(exterior,[.62,26.4,.72],concrete,[x*1.035,11.8,-12.35],false);
  }
  for(let floor=0;floor<5;floor++){
    const y=7.0+floor*3.75;
    box(exterior,[19.65,.22,3.45],white,[0,y+1.58,-13.05],false);
    for(const x of [-6.45,-2.15,2.15,6.45]){
      box(exterior,[3.25,2.35,.10],dark,[x,y,-11.77],false);
      box(exterior,[3.02,2.12,.07],glass,[x,y,-11.69],false);
      box(exterior,[.075,2.14,.08],white,[x,y,-11.62],false);
    }
  }
  // Crown sign over the top floor.
  box(exterior,[10.2,1.55,.42],green,[0,24.68,-11.00],false);
  plane(exterior,9.25,1.05,new THREE.MeshBasicMaterial({map:logo,toneMapped:false}),[0,24.68,-10.76]);

  // Monumental palace-like entrance: a clean arched stone portal and paired green doors.
  const portal=new THREE.Shape();
  portal.moveTo(-3.25,-1.9);portal.lineTo(-3.25,4.45);
  portal.quadraticCurveTo(-3.25,6.65,0,7.05);portal.quadraticCurveTo(3.25,6.65,3.25,4.45);
  portal.lineTo(3.25,-1.9);portal.closePath();
  const portalHole=new THREE.Path();
  portalHole.moveTo(-2.58,-1.9);portalHole.lineTo(2.58,-1.9);portalHole.lineTo(2.58,4.35);
  portalHole.quadraticCurveTo(2.58,6.0,0,6.42);portalHole.quadraticCurveTo(-2.58,6.0,-2.58,4.35);portalHole.closePath();
  portal.holes.push(portalHole);
  const portalMesh=new THREE.Mesh(new THREE.ExtrudeGeometry(portal,{depth:.58,bevelEnabled:false,steps:1}),white);
  portalMesh.position.set(0,0,-10.95);portalMesh.castShadow=true;exterior.add(portalMesh);
  box(exterior,[5.12,6.10,.16],dark,[0,1.12,-10.68],false);
  for(const side of [-1,1]){
    box(exterior,[2.50,5.75,.20],green,[side*1.24,1.00,-10.48],false);
    box(exterior,[.10,4.9,.06],gold,[side*1.24,1.00,-10.34],false);
    box(exterior,[.08,.56,.10],gold,[side*.18,1.0,-10.30],false);
    const column=new THREE.Mesh(new THREE.CylinderGeometry(.36,.42,6.2,8),white);
    column.position.set(side*3.65,1.15,-10.48);exterior.add(column);
    const plinth=new THREE.Mesh(new THREE.CylinderGeometry(.55,.58,.42,8),concrete);
    plinth.position.set(side*3.65,-1.75,-10.48);exterior.add(plinth);
    box(exterior,[1.05,.38,1.05],gold,[side*3.65,4.45,-10.48],false);
  }
  box(exterior,[8.7,.48,1.2],white,[0,5.1,-10.48],false);
  const entranceCrest=new THREE.Shape();entranceCrest.moveTo(-4.3,0);entranceCrest.lineTo(0,2.35);entranceCrest.lineTo(4.3,0);entranceCrest.closePath();
  const crestMesh=new THREE.Mesh(new THREE.ExtrudeGeometry(entranceCrest,{depth:.42,bevelEnabled:false}),green);
  crestMesh.position.set(0,5.15,-10.45);exterior.add(crestMesh);
  plane(exterior,4.3,.82,new THREE.MeshBasicMaterial({map:logo,toneMapped:false}),[0,6.28,-9.98]);
  // Broad shallow steps lead up to the doors.
  box(exterior,[13.8,.22,3.1],white,[0,-1.88,-7.95],false);
  box(exterior,[11.8,.22,2.1],concrete,[0,-1.66,-8.72],false);
  box(exterior,[9.8,.20,1.35],white,[0,-1.45,-9.36],false);
  // Two simple low-poly planters frame the approach without competing with the building.
  const shrubMat=new THREE.MeshStandardMaterial({color:"#3d8550",roughness:.98,flatShading:true});
  for(const x of [-8.0,8.0]){
    const planter=new THREE.Mesh(new THREE.CylinderGeometry(.82,.72,.72,7),wood);planter.position.set(x,-1.57,-7.0);exterior.add(planter);
    const shrub=new THREE.Mesh(new THREE.IcosahedronGeometry(1.08,0),shrubMat);shrub.scale.set(1,1.1,.92);shrub.position.set(x,-.72,-7.0);exterior.add(shrub);
  }
  // A separate banner announces the event without changing the approved facade.
  const championshipBanner=textTexture(["INGREDORA CREATORS CHAMPIONSHIP","TEMPORADA 3"],{
    width:1800,height:300,background:"#213b51",accent:"#d7b76e",fontSize:92
  });
  box(exterior,[14.2,1.0,.42],navy,[0,8.88,-10.12],false);
  plane(exterior,13.45,.82,new THREE.MeshBasicMaterial({map:championshipBanner,toneMapped:false}),[0,8.88,-9.88]);
  const street=new THREE.Mesh(new THREE.PlaneGeometry(62,54),mat("#737b78",.98));
  street.rotation.x=-Math.PI/2;street.position.set(0,-2.16,1);exterior.add(street);
  box(exterior,[42,.16,15],mat("#aaa99f",.96),[0,-2.04,-2.6],false);
  box(exterior,[38,.10,4.8],mat("#c7c4b8",.96),[0,-1.91,-7.3],false);
  const hqConcrete=mat("#c9c8be",.94),hqShadow=mat("#8f928b",.94);
  const hqGlass=new THREE.MeshStandardMaterial({color:"#78aeb8",roughness:.22,metalness:.08,transparent:true,opacity:.86,flatShading:true});
  const hqDarkGlass=new THREE.MeshStandardMaterial({color:"#294c56",roughness:.22,metalness:.12,flatShading:true});
  // Monolithic brutalist volume, recessed glazing, central entry and a broad canopy.
  box(exterior,[25,13.2,9.2],hqConcrete,[0,4.55,-12.1],false);
  box(exterior,[27,.55,10.0],hqShadow,[0,10.9,-12.0],false);
  box(exterior,[25.8,.38,9.7],hqConcrete,[0,-1.88,-12.0],false);
  box(exterior,[21.6,3.9,.18],hqGlass,[0,1.0,-7.44],false);
  box(exterior,[21.6,3.75,.18],hqGlass,[0,6.0,-7.44],false);
  box(exterior,[21.6,.32,.28],hqShadow,[0,3.15,-7.34],false);
  box(exterior,[21.6,.32,.28],hqShadow,[0,8.0,-7.34],false);
  for(const x of [-10.2,-5.1,0,5.1,10.2])box(exterior,[.30,9.1,.42],hqConcrete,[x,3.9,-7.22],false);
  box(exterior,[3.5,3.1,.12],hqDarkGlass,[0,-.42,-7.28],false);
  box(exterior,[.12,3.1,.18],hqConcrete,[0,-.42,-7.17],false);
  box(exterior,[8.2,.36,2.4],hqShadow,[0,1.25,-6.1],false);
  box(exterior,[10,.22,2.5],hqConcrete,[0,-1.72,-5.7],false);
  box(exterior,[12,.20,2.7],hqShadow,[0,-1.88,-4.0],false);
  box(exterior,[10.8,1.45,.35],navy,[0,9.35,-7.20],false);
  const hqSign=textTexture(["INGREDORA"],{width:1500,height:220,background:"#183d32",accent:"#d7b76e",fontSize:142});
  plane(exterior,10.15,1.05,new THREE.MeshBasicMaterial({map:hqSign,toneMapped:false}),[0,9.35,-7.00]);
  // Sparse planters and geometric trees frame, but do not hide, the entrance.
  const planter=mat("#566b5c",.95),foliage=mat("#4c805a",.96);
  for(const x of [-15.0,15.0]){
    box(exterior,[2.0,.78,2.0],planter,[x,-1.43,-4.6],false);
    const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.13,.18,2.0,6),hqShadow);
    trunk.position.set(x,-.03,-4.6);exterior.add(trunk);
    const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(1.45,1),foliage);
    crown.position.set(x,1.60,-4.6);exterior.add(crown);
  }
  for(const x of [-7.0,7.0]){
    box(exterior,[.18,1.0,.18],gold,[x,.2,-5.8],false);
    const lamp=new THREE.PointLight(0xffd99a,.55,7,2);lamp.position.set(x,.95,-5.8);exterior.add(lamp);
  }
  // LOFT — spacious brutalist apartment, bright daylight and uncluttered geometry.
  const loftFloor=new THREE.Mesh(new THREE.PlaneGeometry(42,38),mat("#b9b5a9",.94));
  loftFloor.rotation.x=-Math.PI/2;loftFloor.position.set(0,-2.12,-1);loft.add(loftFloor);
  box(loft,[42,.55,38],mat("#d9d7ce",.92),[0,9.6,-1],false);
  box(loft,[42,12,.55],concrete,[0,3.65,-19.5],false);
  box(loft,[.55,12,38],concrete,[-21,3.65,-1],false);
  box(loft,[.55,12,38],concrete,[21,3.65,-1],false);
  // Tall windows, strong structural beams and a large amount of open floor.
  const windowGlass=new THREE.MeshStandardMaterial({color:"#a9d6e3",roughness:.24,metalness:.02,transparent:true,opacity:.58,flatShading:true});
  box(loft,[25,6.8,.10],windowGlass,[0,4.7,-19.16],false);
  for(const x of [-12.5,-6.25,0,6.25,12.5])box(loft,[.16,6.9,.16],white,[x,4.7,-19.02],false);
  box(loft,[25,.18,.16],white,[0,8.1,-19.02],false);
  box(loft,[25,.18,.16],white,[0,1.25,-19.02],false);
  box(loft,[.10,7,27],windowGlass,[20.65,4.55,-2.2],false);
  for(const z of [-12,-5,2,9])box(loft,[.16,7,.16],white,[20.53,4.55,z],false);
  box(loft,[10,5.8,.50],mat("#c6c5bc",.95),[-13.8,2.2,-17.9],false);
  const loftTitle=textTexture(["ENTRE PARTIDAS"],{width:1200,height:300,background:"#1a4e3a",accent:"#d7b76e",fontSize:132});
  plane(loft,7.6,1.9,new THREE.MeshBasicMaterial({map:loftTitle,toneMapped:false}),[-13.8,4.0,-17.61]);
  // A modest sofa and coffee table stay at the edge of the room.
  const sofaMat=mat("#667c73",.92),sofaShade=mat("#52675f",.95),tableMat=mat("#8f7258",.84);
  box(loft,[5.3,.72,1.3],sofaMat,[-13.4,-1.40,-9.8],false);
  box(loft,[5.3,1.9,.42],sofaShade,[-13.4,-.58,-10.42],false);
  for(const x of [-15.25,-13.4,-11.55])box(loft,[1.62,.24,1.05],sofaMat,[x,-.92,-9.78],false);
  box(loft,[4.2,.18,1.45],tableMat,[-7.7,-1.15,-8.2],false);
  for(const x of [-9.3,-6.1])box(loft,[.16,.9,.16],tableMat,[x,-1.62,-8.2],false);
  // Kitchen counter at the opposite end; keep the central acting floor clear.
  const kitchenMat=mat("#dedbd1",.88),cabinet=mat("#a28b72",.9);
  box(loft,[7.2,1.1,1.25],cabinet,[12.7,-1.1,-14.8],false);
  box(loft,[7.35,.12,1.40],kitchenMat,[12.7,-.49,-14.8],false);
  for(const x of [10.5,12.7,14.9])box(loft,[.10,.82,1.15],tableMat,[x,-1.08,-14.8],false);
  box(loft,[.46,11.0,.62],white,[-3.8,3.3,-18.8],false);
  box(loft,[.46,11.0,.62],white,[7.1,3.3,-18.8],false);

  // GRAND AUDITORIUM — one enclosed championship amphitheatre for every scene after the opening.
  const auditoriumFloor=new THREE.Mesh(new THREE.PlaneGeometry(46,52),mat("#303d43",.94));
  auditoriumFloor.rotation.x=-Math.PI/2;auditoriumFloor.position.set(0,-2.10,-2);auditorium.add(auditoriumFloor);
  // A solid roof, rear wall and side walls keep the entire venue visibly indoors.
  box(auditorium,[44,.82,52],mat("#1a3030",.88),[0,15.15,-2],false);
  box(auditorium,[44,18,.72],concrete,[0,6.55,-22.0],false);
  box(auditorium,[.72,18,52],dark,[-22,6.55,-2],false);
  box(auditorium,[.72,18,52],dark,[22,6.55,-2],false);
  box(auditorium,[44,.42,.82],gold,[0,14.55,-2],false);
  // Recessed ceiling panels and long luminous ribs emphasize the scale of the hall.
  for(const x of [-15,-10,-5,0,5,10,15]){
    const rib=box(auditorium,[.16,.10,38],mat("#dfc77f",.5),[x,14.55,-2],false);
    (rib.material as THREE.MeshStandardMaterial).emissive=new THREE.Color("#d9b96b");
    (rib.material as THREE.MeshStandardMaterial).emissiveIntensity=.22;
  }
  for(const z of [8,0,-8,-16]){
    const lamp=box(auditorium,[30,.16,1.0],mat("#fff0cc",.38),[0,14.45,z],false);
    (lamp.material as THREE.MeshStandardMaterial).emissive=new THREE.Color("#ffe3a2");
    (lamp.material as THREE.MeshStandardMaterial).emissiveIntensity=.34;
  }
  // Broad stage and the championship screen form the visual focus at the far end.
  box(auditorium,[35,.54,8.4],green,[0,-1.58,-15.4],false);
  box(auditorium,[31,.20,7.6],gold,[0,-1.19,-15.4],false);
  box(auditorium,[22.0,10.4,.82],navy,[0,7.25,-21.05],false);
  box(auditorium,[19.9,9.0,.24],dark,[0,7.25,-20.53],false);
  const matchTexture=textTexture(["INGREDORA"],{width:1800,height:900,fontSize:66,accent:"#dfc37e"});
  const screen=plane(auditorium,17.6,8.0,new THREE.MeshBasicMaterial({map:matchTexture,toneMapped:false}),[0,7.25,-20.36]);
  screen.visible=true;
  const productDisplay=createCompetitionProducts();auditorium.add(productDisplay);
  const stations=[createCompetitionStation("ENTRE PARTIDAS",-6.1),createCompetitionStation("MODO PRO",6.4)];
  stations.forEach(station=>auditorium.add(station.root));
  // Team banners flank the screen and make both identities readable in the wide shots.
  const entreLabel=textTexture(["ENTRE","PARTIDAS"],{width:700,height:520,fontSize:112,accent:"#dfc37e"});
  const modoLabel=textTexture(["MODO","PRO"],{width:700,height:520,fontSize:112,accent:"#52dce2"});
  for(const side of [-1,1]){
    box(auditorium,[.42,5.3,5.8],side<0?green:navy,[side*19.7,5.6,-10.2],false);
    const label=plane(auditorium,4.8,4.2,new THREE.MeshBasicMaterial({map:side<0?entreLabel:modoLabel,toneMapped:false}),[side*19.43,5.65,-10.2]);
    label.rotation.y=side<0?Math.PI/2:-Math.PI/2;
    box(auditorium,[.55,6.3,.65],gold,[side*19.55,5.6,-13.1],false);
  }
  // FULL CATERING TABLE — abundant food, drinks, plates and cups on one side of the open floor.
  const buffet=new THREE.Group();buffet.position.set(-12.4,-2.10,-5.3);auditorium.add(buffet);
  const tableWood=mat("#6c4938",.88),tableGreen=mat("#17613f",.8),steel=mat("#cbd3d0",.44,.18);
  const bread=mat("#d9ad70",.96),breadLight=mat("#f0cf93",.95),ham=mat("#b85b54",.92);
  const lettuce=mat("#67a65b",.94),cheese=mat("#edc65e",.9),pastry=mat("#bd713b",.92);
  const fruitRed=mat("#d34e49",.74),fruitGreen=mat("#71b75d",.78),fruitYellow=mat("#edc34a",.8);
  const drinkRed=mat("#be4647",.48),drinkOrange=mat("#e28b35",.48),drinkBlue=mat("#438eaf",.48);
  box(buffet,[3.55,.24,10.2],tableWood,[0,1.22,0],false);
  box(buffet,[3.59,.08,10.24],tableGreen,[0,1.34,0],false);
  box(buffet,[3.57,.88,.12],tableWood,[0,.78,5.0],false);
  box(buffet,[3.57,.88,.12],tableWood,[0,.78,-5.0],false);
  for(const x of [-1.48,1.48])for(const z of [-4.35,4.35]){
    box(buffet,[.16,1.12,.16],tableWood,[x,.56,z],false);
    box(buffet,[.22,.12,.22],steel,[x,.06,z],false);
  }
  box(buffet,[.12,.09,9.75],mat("#d7b76e",.55),[0,1.37,0],false);
  const tray=(x:number,z:number,w=1.45)=>{
    box(buffet,[w,.08,1.12],steel,[x,1.46,z],false);
    box(buffet,[w-.10,.035,1.02],mat("#f6f1e5",.55),[x,1.515,z],false);
  };
  tray(0,-4.05,2.25);
  for(let i=0;i<6;i++){
    const x=-.78+(i%3)*.78,z=-4.38+Math.floor(i/3)*.62;
    box(buffet,[.54,.14,.40],bread,[x,1.64,z],false);
    box(buffet,[.50,.045,.35],ham,[x,1.72,z],false);
    box(buffet,[.53,.035,.38],lettuce,[x,1.76,z],false);
    box(buffet,[.54,.14,.40],breadLight,[x,1.84,z],false);
  }
  tray(0,-2.05,2.1);
  for(let i=0;i<8;i++){
    const item=new THREE.Mesh(new THREE.DodecahedronGeometry(.24,0),pastry);
    item.position.set(-.78+(i%4)*.52,1.72,-2.48+Math.floor(i/4)*.66);
    item.scale.set(1,.56,.72);item.rotation.y=(i%3)*.5;buffet.add(item);
  }
  tray(0,-.05,2.1);
  for(let i=0;i<5;i++){
    const pizza=new THREE.Mesh(new THREE.CylinderGeometry(.31,.31,.07,8),breadLight);
    pizza.position.set(-.66+(i%3)*.66,1.69,-.34+Math.floor(i/3)*.55);buffet.add(pizza);
    for(let topping=0;topping<3;topping++){
      const dot=new THREE.Mesh(new THREE.SphereGeometry(.055,6,5),topping===1?lettuce:fruitRed);
      dot.position.set(pizza.position.x+(topping-1)*.12,1.74,pizza.position.z+(topping%2)*.12);buffet.add(dot);
    }
  }
  tray(0,1.95,2.1);
  for(let i=0;i<7;i++){
    const sweet=new THREE.Mesh(new THREE.TorusGeometry(.16,.075,5,9),i%2?pastry:breadLight);
    sweet.rotation.x=Math.PI/2;sweet.position.set(-.74+(i%4)*.48,1.73,1.65+Math.floor(i/4)*.58);buffet.add(sweet);
  }
  tray(0,2.85,2.15);
  const bowl=new THREE.Mesh(new THREE.SphereGeometry(.62,8,6,0,Math.PI*2,0,Math.PI*.52),steel);
  bowl.rotation.x=Math.PI;bowl.position.set(0,1.66,2.85);buffet.add(bowl);
  const fruitMats=[fruitRed,fruitGreen,fruitYellow,fruitRed,fruitGreen,fruitYellow,fruitRed,fruitGreen];
  fruitMats.forEach((fruit,index)=>{
    const item=new THREE.Mesh(new THREE.SphereGeometry(.17,7,6),fruit);
    const angle=index*Math.PI/4;item.position.set(Math.cos(angle)*.40,1.92,2.85+Math.sin(angle)*.40);buffet.add(item);
  });
  tray(0,4.25,1.9);
  for(let i=0;i<5;i++){
    const cake=box(buffet,[.34,.22,.34],i%2?breadLight:cheese,[-.68+(i%3)*.65,1.68,4.05+Math.floor(i/3)*.48],false);
    box(buffet,[.30,.035,.30],mat("#fff1d7",.7),[cake.position.x,1.80,cake.position.z],false);
  }
  const bottle=(x:number,z:number,color:THREE.Material)=>{
    // All drink bottles use a clear side lane, away from every food tray and sandwich.
    const body=new THREE.Mesh(new THREE.CylinderGeometry(.16,.20,.72,8),color);body.position.set(x,1.74,z);buffet.add(body);
    const neck=new THREE.Mesh(new THREE.CylinderGeometry(.075,.09,.18,8),color);neck.position.set(x,2.19,z);buffet.add(neck);
    box(buffet,[.15,.10,.15],mat("#d7b76e",.55),[x,2.33,z],false);
  };
  bottle(-1.43,-3.7,drinkRed);bottle(-1.43,-1.2,drinkOrange);
  bottle(-1.43,1.2,drinkBlue);bottle(-1.43,3.7,drinkRed);
  for(let i=0;i<5;i++){
    const cup=new THREE.Mesh(new THREE.CylinderGeometry(.12,.15,.25,8),ivory);
    cup.position.set(1.40,1.505,-2.90+i*.62);buffet.add(cup);
  }
  for(let stack=0;stack<3;stack++)for(let layer=0;layer<3;layer++){
    const plate=new THREE.Mesh(new THREE.CylinderGeometry(.31,.31,.035,12),ivory);
    plate.position.set(1.40,1.3975+layer*.035,4.0);buffet.add(plate);
  }
  for(const z of [.05,.65,1.25,1.85,2.45]){
    const napkin=box(buffet,[.28,.055,.32],ivory,[1.40,1.4075,z],false);
    napkin.rotation.y=.12;
  }
  const cateringLabel=textTexture(["CATERING"],{width:700,height:220,fontSize:126,accent:"#dfc37e"});
  const cateringSign=plane(buffet,1.45,.42,new THREE.MeshBasicMaterial({map:cateringLabel,toneMapped:false}),[1.415,.82,0]);
  cateringSign.rotation.y=Math.PI/2;
  const revealLight=new THREE.PointLight(0x75ffb0,0,34,1.65);revealLight.position.set(0,7.4,-13.0);auditorium.add(revealLight);

  const names:DinnerSpeaker[]=["bruno","martina","tomas","valentina","ernesto"];const actors:CastRig[]=[];
  names.forEach(name=>{
    const actor=createDiner(name,0,0,0,false,true,false,false,false,true,name==="martina"||name==="valentina",true,name==="martina"||name==="valentina");
    actor.root.scale.setScalar(.72);
    if(name==="martina"||name==="valentina")actor.head.scale.setScalar(.92);
    scene.add(actor.root);actors.push(actor);
  });
  const mora=createMora(0,0);mora.root.scale.setScalar(.72);scene.add(mora.root);actors.push(mora);
  const creator=createCreator(0,0);creator.root.scale.setScalar(.72);scene.add(creator.root);
  const rival=createRival(0,0);rival.root.scale.setScalar(.72);scene.add(rival.root);
  const rivalTeam=createModoProTeam();scene.add(rivalTeam);
  loft.visible=true;auditorium.visible=false;
  return {scene,loft,exterior,auditorium,actors,creator,rival,rivalTeam,screen,revealLight,productDisplay,stations};
}
function findActor(actors:CastRig[],name:Season3Episode1Speaker|undefined):CastRig|undefined{
  return name?actors.find(actor=>actor.name===name):undefined;
}
function placeActors(actors:CastRig[],creator:ExtraRig,rival:ExtraRig,rivalTeam:THREE.Group,zone:Season3Episode1Zone){
  const positions:Record<Season3Episode1Zone,Record<string,[number,number]>>={
    loft:{bruno:[-4.8,-2.5],martina:[-3.0,-2.2],tomas:[-1.2,-2.6],valentina:[.7,-2.2],ernesto:[2.6,-2.5],mora:[4.5,-2.2],creator:[6.2,-4.3],rival:[8.0,-2.5]},
    exterior:{bruno:[-4.8,-2.5],martina:[-3.0,-2.2],tomas:[-1.2,-2.6],valentina:[.7,-2.2],ernesto:[2.6,-2.5],mora:[4.5,-2.2],creator:[6.2,-4.3],rival:[8.0,-2.5]},
    auditorium:{
      tomas:[-9.1,2.55],valentina:[-7.9,2.55],bruno:[-6.8,2.55],
      martina:[-5.4,2.55],ernesto:[-4.0,2.55],mora:[0,3.8],
      creator:[3.0,-4.3],rival:[10.2,2.55]
    },
  };
  for(const actor of actors){
    const [x,z]=positions[zone][actor.name];actor.x=x;actor.z=z;
    actor.root.position.set(x,-1.92,z);
    actor.root.rotation.y=zone==="auditorium"&&actor.name!=="mora"?Math.PI:0;
    actor.root.visible=zone!=="exterior";
  }
  const [cx,cz]=positions[zone].creator;creator.x=cx;creator.z=cz;
  creator.root.position.set(cx,-1.92,cz);creator.root.rotation.y=0;creator.root.visible=false;
  const [rx,rz]=positions[zone].rival;rival.x=rx;rival.z=rz;
  rival.root.position.set(rx,-1.92,rz);rival.root.rotation.y=zone==="auditorium"?Math.PI:0;
  rival.root.visible=zone==="auditorium";
  rivalTeam.position.set(6.4,-2.43,2.55);
  rivalTeam.rotation.y=zone==="auditorium"?Math.PI:0;
  rivalTeam.visible=zone==="auditorium";
}
function animateActors(
  actors:CastRig[],creator:ExtraRig,rival:ExtraRig,cue:Season3Episode1Cue|undefined,time:number,typing:boolean
){
  const all=[...actors,creator,rival];
  all.forEach((actor,index)=>{
    const talking=actor.name===cue?.speaker,phase=index*.77;
    const isTypist=typing&&(actor.name==="martina"||actor.name==="rival");
    const progress=cue?Math.max(0,Math.min(.999,(time-cue.start)/Math.max(.1,cue.end-cue.start))):0;
    const syllables=cue?.text.toLowerCase().match(/[aeiouáéíóúü]/g)?.length??2;
    const open=talking?.035+Math.pow(Math.max(0,Math.sin(progress*Math.max(2,syllables)*Math.PI*2)),.8)*.40:.025;
    actor.mouth.scale.set(1,open,1);
    actor.head.rotation.y=THREE.MathUtils.lerp(actor.head.rotation.y,cue?.look===actor.name?-.04:Math.sin(time*.38+phase)*.014,.12);
    actor.head.rotation.x=isTypist?.12:(talking?Math.sin(time*3.0+phase)*.018:Math.sin(time*.60+phase)*.008);
    const amplitude=talking?.075:.022;
    const cheering=cue?.id==="42-modo-pro-celebra"||cue?.id==="54-modo-pro-celebra-cola";
    if(cheering&&actor.name==="rival"){
      const wave=Math.sin(time*10+phase)*.10;
      actor.leftArm.rotation.z=-1.0+wave;actor.rightArm.rotation.z=1.0-wave;
      actor.leftArm.rotation.x=-.18;actor.rightArm.rotation.x=-.18;
    }else if(isTypist){
      const keys=Math.sin(time*15+phase)*.045;
      actor.leftArm.rotation.z=-.035+keys;
      actor.rightArm.rotation.z=.035-keys;
      actor.leftArm.rotation.x=-.58+Math.sin(time*13+phase)*.035;
      actor.rightArm.rotation.x=-.66+Math.sin(time*14+phase+.6)*.035;
    }else{
      actor.leftArm.rotation.z=-.05-Math.sin(time*1.6+phase)*amplitude;
      actor.rightArm.rotation.z=.05+Math.sin(time*1.6+phase+.6)*amplitude;
      actor.leftArm.rotation.x=-.08+Math.sin(time*1.2+phase)*.02-(talking?.045:0);
      actor.rightArm.rotation.x=-.08+Math.sin(time*1.25+phase+.7)*.02-(talking?.045:0);
    }
    if(actor.leftLeg&&actor.rightLeg){
      actor.leftLeg.rotation.x=Math.sin(time*.7+phase)*.012;
      actor.rightLeg.rotation.x=Math.sin(time*.7+phase+Math.PI)*.012;
    }
    actor.root.position.y=-1.92+(cheering&&actor.name==="rival"?Math.abs(Math.sin(time*7+phase))*.075:Math.abs(Math.sin(time*.75+phase))*.006);
  });
}
function frameCamera(camera:THREE.PerspectiveCamera,actor:CastRig|ExtraRig|undefined,shot:string){
  if(shot==="building-exterior"){
    camera.position.set(0,12.2,26);camera.lookAt(0,12.8,-13.3);camera.fov=50.5;
  }else if(shot==="loft-wide"){
    camera.position.set(0,5.0,18.5);camera.lookAt(0,1.3,-5.7);camera.fov=64;
  }else if(shot==="loft-group"){
    camera.position.set(0,3.9,15.5);camera.lookAt(0,1.05,-1.45);camera.fov=52;
  }else if(shot==="auditorium-wide"||shot==="group"){
    camera.position.set(0,9.5,31);camera.lookAt(0,4.8,-8.0);camera.fov=64;
  }else if(shot==="ep-station"){
    camera.position.set(-5.85,13.2,15.5);camera.lookAt(-5.85,-.10,-.15);camera.fov=49;
  }else if(shot==="pro-station"){
    camera.position.set(6.4,13.2,15.5);camera.lookAt(6.4,-.10,-.15);camera.fov=49;
  }else if(shot==="match-screen"||shot==="championship-screen"){
    camera.position.set(0,.15,-2.3);camera.lookAt(0,.20,-12.1);camera.fov=37;
  }else if(actor){
    // Every dialogue close-up/detail cue is reframed from the complete rig bounds:
    // head, torso, legs and shoes stay inside the vertical 9:16 composition.
    const bounds=new THREE.Box3().setFromObject(actor.root);
    if(!bounds.isEmpty()){
      const size=bounds.getSize(new THREE.Vector3());
      const center=bounds.getCenter(new THREE.Vector3());
      const fov=34;
      const fitDistance=(size.y*.5)/Math.tan(THREE.MathUtils.degToRad(fov*.5))*1.38;
      const distance=Math.max(9.4,fitDistance);
      camera.position.set(center.x+.34,center.y+.30,center.z+distance);
      camera.lookAt(center.x,center.y,center.z);
      camera.fov=fov;
    }else{
      camera.position.set(actor.x+.34,2.1,actor.z+9.4);
      camera.lookAt(actor.x,0,actor.z);camera.fov=34;
    }
  }else{
    camera.position.set(0,2.1,9.4);camera.lookAt(0,0,0);camera.fov=34;
  }
  camera.updateProjectionMatrix();
}
function drawCaptions(ctx:CanvasRenderingContext2D,pkg:Season3Episode1Package,time:number){
  const cue=pkg.dialogue.find(item=>time>=item.start&&time<=item.end);if(!cue||!cue.text.trim())return;
  const labels:Record<Season3Episode1Speaker,string>={rival:"DAMIÁN · MODO PRO",bruno:"BRUNO",martina:"MARTINA",tomas:"TOMÁS",valentina:"VALENTINA",ernesto:"ERNESTO",mora:"MORA",creator:"CREADOR DE INGREDORA"};
  const scale=pkg.width/720,maxWidth=pkg.width*.88;let font=27*scale,lines:string[]=[];
  const wrap=()=>{ctx.font="900 "+Math.round(font)+"px Arial";const result:string[]=[];let line="";for(const word of cue.text.split(/\s+/)){const next=line?line+" "+word:word;if(ctx.measureText(next).width>maxWidth&&line){result.push(line);line=word;}else line=next;}if(line)result.push(line);return result;};
  lines=wrap();while(lines.length>2&&font>18*scale){font-=1*scale;lines=wrap();}
  const visible=lines.slice(0,2),nameY=pkg.height*.875,firstY=pkg.height*.912,lineH=30*scale;
  ctx.save();ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="rgba(4,12,15,.82)";
  ctx.fillRect(pkg.width*.045,pkg.height*.858,pkg.width*.91,pkg.height*.13);
  ctx.fillStyle="#dfc37e";ctx.font="900 "+Math.round(15*scale)+"px Arial";ctx.fillText(labels[cue.speaker],pkg.width/2,nameY);
  ctx.fillStyle="#fffaf0";ctx.font="900 "+Math.round(font)+"px Arial";ctx.lineWidth=5*scale;ctx.strokeStyle="rgba(0,0,0,.82)";
  visible.forEach((line,index)=>{ctx.strokeText(line,pkg.width/2,firstY+index*lineH);ctx.fillText(line,pkg.width/2,firstY+index*lineH);});
  ctx.restore();
}

function drawCompetitionOverlay(ctx:CanvasRenderingContext2D,pkg:Season3Episode1Package,time:number){
  // The final card replaces the live scoreboard; never let the last round panel cover it.
  if(!pkg.rounds.length||time<pkg.rounds[0].start||time>=pkg.endCardStart)return;
  const round=pkg.rounds.filter(item=>time>=item.start).slice(-1)[0];
  if(!round)return;
  const completed=time>=round.end;
  const proScore=completed?round.proTotal:round.proTotal-round.proPoints;
  const teamScore=completed?round.teamTotal:round.teamTotal-round.teamPoints;
  const scale=pkg.width/720,x=pkg.width*.13,y=pkg.height*.035,w=pkg.width*.74,h=pkg.height*.132;
  ctx.save();ctx.fillStyle="rgba(7,20,28,.97)";ctx.fillRect(x,y,w,h);
  ctx.strokeStyle="#d7b76e";ctx.lineWidth=1.6*scale;ctx.strokeRect(x,y,w,h);
  ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.fillStyle="#e8c97e";ctx.font="900 "+Math.round(12*scale)+"px Arial";
  ctx.fillText("PRIMERA PRUEBA · RONDA "+round.roundIndex+"/3",pkg.width/2,y+h*.20);
  ctx.fillStyle="#fffaf0";ctx.font="900 "+Math.round(19*scale)+"px Arial";
  ctx.fillText(round.productName,pkg.width/2,y+h*.47);
  ctx.fillStyle="#50d5db";ctx.font="900 "+Math.round(15*scale)+"px Arial";
  ctx.fillText("MODO PRO  "+proScore,pkg.width*.31,y+h*.79);
  ctx.fillStyle="#d8bd7b";ctx.fillText("ENTRE PARTIDAS  "+teamScore,pkg.width*.69,y+h*.79);
  ctx.restore();
}

function drawBranding(ctx:CanvasRenderingContext2D,pkg:Season3Episode1Package,time:number){
  const scale=pkg.width/720;
  if(time>=.18&&time<3.6){
    const alpha=Math.max(0,Math.min(1,(time-.18)/.25,(3.6-time)/.3));ctx.save();ctx.globalAlpha=alpha;
    const x=pkg.width*.07,y=pkg.height*.035,w=pkg.width*.86,h=pkg.height*.205;
    ctx.fillStyle="rgba(5,23,21,.86)";ctx.fillRect(x,y,w,h);ctx.strokeStyle="#dfc37e";ctx.lineWidth=2*scale;ctx.strokeRect(x,y,w,h);
    ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#dfc37e";ctx.font="900 "+Math.round(18*scale)+"px Arial";
    ctx.fillText("INGREDORA ORIGINALS",pkg.width/2,pkg.height*.078);
    ctx.fillStyle="#fffaf0";ctx.font="900 "+Math.round(42*scale)+"px Arial Black,Arial";
    ctx.fillText("ENTRE PARTIDAS",pkg.width/2,pkg.height*.145);
    ctx.fillStyle="#f0d18b";ctx.font="900 "+Math.round(16*scale)+"px Arial";
    ctx.fillText("T3E1 · LA HUMILLACIÓN",pkg.width/2,pkg.height*.207);
    ctx.restore();
  }
  if(time>=pkg.endCardStart){
    const alpha=Math.max(0,Math.min(1,(time-pkg.endCardStart)/.5));ctx.save();ctx.globalAlpha=alpha;
    const veil=ctx.createLinearGradient(0,0,0,pkg.height);veil.addColorStop(0,"rgba(13,39,31,.97)");veil.addColorStop(.55,"rgba(17,56,38,.99)");veil.addColorStop(1,"rgba(5,14,12,1)");
    ctx.fillStyle=veil;ctx.fillRect(0,0,pkg.width,pkg.height);ctx.strokeStyle="rgba(223,195,126,.8)";ctx.lineWidth=2*scale;
    ctx.strokeRect(pkg.width*.10,pkg.height*.18,pkg.width*.80,pkg.height*.64);
    ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#dfc37e";ctx.font="900 "+Math.round(23*scale)+"px Arial";
    ctx.fillText("INGREDORA ORIGINALS",pkg.width/2,pkg.height*.265);
    ctx.fillStyle="#fffaf0";ctx.font="900 "+Math.round(54*scale)+"px Arial Black,Arial";
    ctx.fillText("ENTRE PARTIDAS",pkg.width/2,pkg.height*.385);
    ctx.fillStyle="#f0d18b";ctx.font="900 "+Math.round(25*scale)+"px Arial";
    ctx.fillText("MODO PRO 31 — ENTRE PARTIDAS 7",pkg.width/2,pkg.height*.49);
    ctx.fillStyle="#fffaf0";ctx.font="900 "+Math.round(29*scale)+"px Arial";
    ctx.fillText("LOWER BRACKET",pkg.width/2,pkg.height*.605);
    ctx.fillStyle="#dfc37e";ctx.font="900 "+Math.round(36*scale)+"px Arial Black,Arial";
    ctx.font="900 "+Math.round(23*scale)+"px Arial Black,Arial";
    ctx.fillText("UNA DERROTA MÁS Y QUEDAN ELIMINADOS",pkg.width/2,pkg.height*.715);
    ctx.restore();
  }
}
export async function renderEntrePartidasSeason3Episode1ToMP4(pkg:Season3Episode1Package,onProgress:(progress:Season3Episode1Progress)=>void,signal?:AbortSignal):Promise<Blob>{
  if(pkg.schemaVersion!==1||pkg.engineVersion!=="entre-partidas-season3-episode1-1.0.0"||pkg.chapterNumber!==1||pkg.chapterTitle!=="La humillación")
    throw new Error("El paquete T3E1 no es compatible con este renderer.");
  if(pkg.width!==720||pkg.height!==1280||pkg.fps!==30||!pkg.dialogue.length||pkg.durationSeconds<=0||pkg.dialogue.some(c=>c.end<=c.start))
    throw new Error("T3E1 requiere un paquete vertical 720×1280 válido a 30 FPS.");
  const format=new Mp4OutputFormat({fastStart:"in-memory"}),quality=new Quality({bitrate:6_700_000});
  const codec=await getFirstEncodableVideoCodec(format.getSupportedVideoCodecs(),{width:pkg.width,height:pkg.height,frameRate:pkg.fps,quality});
  if(!codec)throw new Error("Chromium no ofrece un codificador MP4 compatible.");
  const scale=.75,renderer=new THREE.WebGLRenderer({antialias:false,alpha:false,powerPreference:"high-performance"});
  renderer.setSize(Math.round(pkg.width*scale),Math.round(pkg.height*scale),false);renderer.setPixelRatio(1);
  renderer.shadowMap.enabled=false;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
  const set=createSeason3Episode1Set(),camera=new THREE.PerspectiveCamera(48,pkg.width/pkg.height,.1,180),desired=new THREE.PerspectiveCamera(48,pkg.width/pkg.height,.1,180);
  const canvas=document.createElement("canvas");canvas.width=pkg.width;canvas.height=pkg.height;
  const ctx=canvas.getContext("2d");if(!ctx)throw new Error("No se pudo crear el lienzo de T3E1.");
  const target=new BufferTarget(),output=new Output({format,target}),video=new CanvasSource(canvas,{codec,quality});output.addVideoTrack(video,{frameRate:pkg.fps});
  output.setMetadataTags({title:pkg.title,artist:"Ingredora — Entre Partidas · Temporada 3",date:new Date(pkg.createdAt)});
  const totalFrames=Math.round(pkg.durationSeconds*pkg.fps);let started=false,previousShot="";
  try{
    await output.start();started=true;
    for(let frame=0;frame<totalFrames;frame++){
      if(signal?.aborted)throw new Error("Render cancelado.");
      const time=frame/pkg.fps,cue=pkg.dialogue.find(item=>time>=item.start&&time<=item.end);
      const held=cue?undefined:pkg.dialogue.reduce<Season3Episode1Cue|undefined>((latest,item)=>item.end<time?item:latest,undefined);
      const active=cue??held,zone=active?.zone??"loft",shot=active?.shot??"loft-wide";
      set.loft.visible=zone==="loft";set.exterior.visible=zone==="exterior";set.auditorium.visible=zone==="auditorium";
      placeActors(set.actors,set.creator,set.rival,set.rivalTeam,zone);
      set.screen.visible=zone==="auditorium";
      set.revealLight.intensity=zone==="auditorium"?.45:0;
      const activeRound=pkg.rounds.filter(round=>time>=round.start).slice(-1)[0];
      const productRound=activeRound&&time<=activeRound.end+2.0?activeRound.roundIndex:0;
      set.productDisplay.visible=zone==="auditorium"&&productRound>0;
      set.productDisplay.children.forEach((product,index)=>{product.visible=productRound===index+1;});
      const roundProgress=activeRound
        ?Math.max(0,Math.min(1,(time-activeRound.start)/Math.max(.1,activeRound.end-activeRound.start)))
        :0;
      const stationsVisible=zone==="auditorium";
      set.stations.forEach(station=>{
        station.root.visible=stationsVisible;
        if(stationsVisible&&frame%6===0){
          drawCompetitionStationScreen(
            station,activeRound?.productName??"Esperando producto",roundProgress,
            activeRound?Math.min(5,Math.max(1,Math.floor(roundProgress*(station.team==="MODO PRO"?activeRound.proPoints:activeRound.teamPoints))+1)):0
          );
        }
      });
      if(zone==="auditorium"){
        const facingStations=shot==="ep-station"||shot==="pro-station"||shot==="match-screen";
        [...set.actors,set.creator,set.rival].forEach(actor=>{actor.root.rotation.y=actor.name==="mora"?0:(facingStations?Math.PI:0);});
        set.rivalTeam.rotation.y=facingStations?Math.PI:0;
      }
      animateActors(set.actors,set.creator,set.rival,active,time,Boolean(activeRound&&time<=activeRound.end));
      animateModoProTeam(set.rivalTeam,active,time);
      const subject=cue?findActor([...set.actors,set.creator,set.rival],cue.speaker):undefined;
      frameCamera(desired,subject,shot);
      const shotId=zone+":"+shot+":"+(active?.speaker??"hold");
      // Hard cuts directly to the speaker; no empty frames or camera interpolation.
      if(shotId!==previousShot||frame===0){
        camera.position.copy(desired.position);camera.quaternion.copy(desired.quaternion);camera.fov=desired.fov;previousShot=shotId;
      }
      camera.updateProjectionMatrix();renderer.render(set.scene,camera);
      ctx.filter="saturate(1.40) brightness(1.045) contrast(1.055)";
      ctx.drawImage(renderer.domElement,0,0,pkg.width,pkg.height);ctx.filter="none";
      drawBranding(ctx,pkg,time);drawCompetitionOverlay(ctx,pkg,time);drawCaptions(ctx,pkg,time);await video.add(time,1/pkg.fps);
      if(frame%8===0||frame===totalFrames-1)onProgress({frame:frame+1,totalFrames,percent:Math.round((frame+1)/totalFrames*100)});
    }
    video.close();await output.finalize();if(!target.buffer?.byteLength)throw new Error("El render terminó sin generar el MP4.");
    return new Blob([target.buffer],{type:"video/mp4"});
  }catch(error){
    if(started&&output.state!=="finalized"&&output.state!=="canceled")await output.cancel().catch(()=>undefined);
    throw error instanceof Error?error:new Error("Falló el render de T3E1.");
  }finally{
    renderer.dispose();set.scene.traverse(object=>{
      if(!(object instanceof THREE.Mesh))return;object.geometry.dispose();
      const material=object.material;if(Array.isArray(material))material.forEach(m=>m.dispose());else material.dispose();
    });
  }
}
