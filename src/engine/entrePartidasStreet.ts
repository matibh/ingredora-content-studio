import * as THREE from "three";
import {
  BufferTarget, CanvasSource, Output, Quality, Mp4OutputFormat, getFirstEncodableVideoCodec,
} from "mediabunny";
import { createDiner, type DinnerSpeaker } from "./entrePartidasDinner";

export type StreetSpeaker = DinnerSpeaker | "mora" | "vecina";
export type StreetCue = {
  id: string; speaker: StreetSpeaker; text: string; start: number; end: number;
  scene: "street" | "plaza"; shot: string; look?: StreetSpeaker | "paper"; laugh?: boolean;
};
export type StreetPackage = {
  schemaVersion: 1; engineVersion: "entre-partidas-street-1.0.0";
  id: string; title: string; chapterNumber: 7; chapterTitle: "Ingredora sale a la calle";
  outputFileName: string; createdAt: string; fps: number; width: number; height: number;
  durationSeconds: number; endCardStart: number; dialogue: StreetCue[];
};
export type StreetProgress = { frame: number; totalFrames: number; percent: number };
type Actor = {
  name: string; root: THREE.Group; head: THREE.Group; mouth: THREE.Mesh;
  leftArm: THREE.Group; rightArm: THREE.Group; leftLeg?: THREE.Group; rightLeg?: THREE.Group;
  x: number; z: number;
};
type MovingCar = { root: THREE.Group; offset: number; speed: number; direction: number; lane: number };

const mat = (color: string, roughness = .82, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });
const box = (parent: THREE.Object3D, size: [number,number,number], material: THREE.Material,
  pos: [number,number,number], cast = true) => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...pos); mesh.castShadow = cast; mesh.receiveShadow = true; parent.add(mesh); return mesh;
};
const cyl = (parent: THREE.Object3D, radiusTop: number, radiusBottom: number, height: number,
  material: THREE.Material, pos: [number,number,number], segments = 16) => {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop,radiusBottom,height,segments),material);
  mesh.position.set(...pos); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
};

function logoTexture() {
  const canvas=document.createElement("canvas");canvas.width=1000;canvas.height=300;
  const ctx=canvas.getContext("2d");if(!ctx)throw new Error("No se pudo crear el logo de Ingredora.");
  const g=ctx.createLinearGradient(0,0,1000,300);g.addColorStop(0,"#123629");g.addColorStop(1,"#286347");
  ctx.fillStyle=g;ctx.fillRect(0,0,1000,300);ctx.strokeStyle="#e4d39b";ctx.lineWidth=10;ctx.strokeRect(18,18,964,264);
  ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#fffaf0";ctx.font="900 150px Arial";ctx.fillText("INGREDORA",500,142);
  ctx.fillStyle="#e9d18f";ctx.font="800 42px Arial";ctx.fillText("DESCUBRÍ LOS INGREDIENTES",500,235);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;return texture;
}
function makeSurfaceMaterial(kind:"sidewalk"|"road"|"plaza"|"path"|"grass",repeatX=1,repeatY=1) {
  const canvas=document.createElement("canvas");canvas.width=512;canvas.height=512;
  const ctx=canvas.getContext("2d");if(!ctx)throw new Error("No se pudo crear una textura de superficie.");
  const colors:Record<typeof kind,string>={sidewalk:"#b8b2a5",road:"#343a3d",plaza:"#cfc7b8",path:"#d6cfbf",grass:"#639454"};
  ctx.fillStyle=colors[kind];ctx.fillRect(0,0,512,512);
  if(kind==="sidewalk"||kind==="plaza"||kind==="path"){
    const size=kind==="sidewalk"?128:kind==="plaza"?128:160;
    for(let y=0;y<512;y+=size)for(let x=0;x<512;x+=size){
      const shade=((x/size+y/size)%3)*4;
      ctx.fillStyle="rgba(255,255,255,"+(0.045+shade*.002)+")";ctx.fillRect(x+2,y+2,size-4,size-4);
      ctx.strokeStyle="rgba(72,67,58,.34)";ctx.lineWidth=3;ctx.strokeRect(x+1.5,y+1.5,size-3,size-3);
      ctx.strokeStyle="rgba(255,255,255,.22)";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x+5,y+5);ctx.lineTo(x+size-5,y+5);ctx.stroke();
    }
  }
  if(kind==="road"){
    for(let i=0;i<1700;i++){
      const x=(i*73)%512,y=(i*137)%512,r=1+(i%3);
      ctx.fillStyle=i%2?"rgba(255,255,255,.035)":"rgba(0,0,0,.065)";ctx.fillRect(x,y,r,r);
    }
    ctx.strokeStyle="rgba(255,255,255,.035)";ctx.lineWidth=1;
    for(let i=0;i<15;i++){ctx.beginPath();ctx.moveTo(0,i*41);ctx.lineTo(512,i*41+9);ctx.stroke();}
  }
  if(kind==="grass"){
    for(let i=0;i<2400;i++){
      const x=(i*67)%512,y=(i*131)%512;
      ctx.fillStyle=i%3===0?"rgba(31,89,43,.22)":"rgba(227,231,161,.16)";
      ctx.fillRect(x,y,1+(i%3),1+(i%2));
    }
  }
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  texture.wrapS=THREE.RepeatWrapping;texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(repeatX,repeatY);texture.anisotropy=8;
  return new THREE.MeshStandardMaterial({map:texture,color:"#ffffff",roughness:kind==="road"?.98:.94,metalness:0});
}
function surfacePlane(parent:THREE.Group,width:number,depth:number,x:number,z:number,y:number,material:THREE.Material) {
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(width,depth),material);
  mesh.rotation.x=-Math.PI/2;mesh.position.set(x,y,z);mesh.receiveShadow=true;parent.add(mesh);return mesh;
}

function capPatchTexture() {
  const canvas=document.createElement("canvas");canvas.width=768;canvas.height=320;
  const ctx=canvas.getContext("2d");if(!ctx)throw new Error("No se pudo crear el parche de la gorra.");
  const g=ctx.createLinearGradient(0,0,0,320);g.addColorStop(0,"#1b5b3e");g.addColorStop(1,"#103c2b");
  ctx.fillStyle=g;ctx.fillRect(0,0,768,320);
  ctx.strokeStyle="#e8d69d";ctx.lineWidth=13;ctx.strokeRect(12,12,744,296);
  ctx.strokeStyle="rgba(255,255,255,.25)";ctx.lineWidth=3;ctx.strokeRect(28,28,712,264);
  ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#fffaf0";
  ctx.font="900 118px Arial";ctx.fillText("INGREDORA",384,150);
  ctx.fillStyle="#e8d69d";ctx.font="800 35px Arial";ctx.fillText("CREADORES",384,245);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;return texture;
}
function simpleCap(parent: THREE.Object3D, logo?: THREE.Texture) {
  const cap=new THREE.Group();cap.name="creator-cap";
  const green=mat("#245b3f",.48),dark=mat("#173c2c",.60),thread=mat("#e0ce98",.64),seam=mat("#83a58b",.76);
  const dome=new THREE.Mesh(new THREE.SphereGeometry(1,24,16,0,Math.PI*2,0,Math.PI/2),green);
  dome.scale.set(.405,.325,.34);dome.position.set(0,.17,-.035);dome.castShadow=true;cap.add(dome);
  const frontPanel=box(cap,[.49,.30,.045],green,[0,.235,.255],false);frontPanel.rotation.x=-.08;
  const visorShape=new THREE.Shape();visorShape.moveTo(-.39,.12);visorShape.quadraticCurveTo(-.47,0,-.32,-.13);
  visorShape.quadraticCurveTo(0,-.22,.32,-.13);visorShape.quadraticCurveTo(.47,0,.39,.12);visorShape.lineTo(-.39,.12);
  const visor=new THREE.Mesh(new THREE.ExtrudeGeometry(visorShape,{depth:.055,bevelEnabled:true,bevelThickness:.025,bevelSize:.025,bevelSegments:3,curveSegments:10}),green);
  visor.rotation.x=-Math.PI/2;visor.position.set(0,.055,.20);cap.add(visor);
  const patch=capPatchTexture();if(logo)patch.anisotropy=Math.max(8,logo.anisotropy);
  const badge=new THREE.Mesh(new THREE.PlaneGeometry(.53,.22),new THREE.MeshBasicMaterial({map:patch,side:THREE.DoubleSide,toneMapped:false}));
  badge.position.set(0,.235,.283);cap.add(badge);
  const button=new THREE.Mesh(new THREE.SphereGeometry(.055,12,8),dark);button.scale.y=.45;button.position.set(0,.486,-.035);cap.add(button);
  for(const side of [-1,1]){
    const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(0,.46,-.035),new THREE.Vector3(side*.16,.40,.10),new THREE.Vector3(side*.30,.29,.20),new THREE.Vector3(side*.37,.17,.14)]);
    cap.add(new THREE.Mesh(new THREE.TubeGeometry(curve,18,.008,5,false),seam));
  }
  const brimLine=new THREE.Mesh(new THREE.TorusGeometry(.31,.008,5,32,Math.PI),thread);
  brimLine.rotation.x=Math.PI/2;brimLine.position.set(0,.105,.28);cap.add(brimLine);
  for(const side of [-1,-.48,.48,1]){
    const seamCurve=new THREE.CatmullRomCurve3([new THREE.Vector3(0,.485,-.035),new THREE.Vector3(side*.12,.405,.10),new THREE.Vector3(side*.22,.30,.22),new THREE.Vector3(side*.30,.17,.19)]);
    cap.add(new THREE.Mesh(new THREE.TubeGeometry(seamCurve,18,.006,5,false),thread));
  }
  for(let row=0;row<3;row++){
    const curve=new THREE.QuadraticBezierCurve3(new THREE.Vector3(-.29,.092+row*.018,.27),new THREE.Vector3(0,.07+row*.018,.39-row*.035),new THREE.Vector3(.29,.092+row*.018,.27));
    cap.add(new THREE.Mesh(new THREE.TubeGeometry(curve,22,.005,5,false),thread));
  }
  for(const side of [-1,1]){
    const eyelet=new THREE.Mesh(new THREE.TorusGeometry(.025,.007,5,12),thread);
    eyelet.position.set(side*.28,.30,.12);eyelet.rotation.x=.2;cap.add(eyelet);
  }
  box(cap,[.018,.12,.018],thread,[-.30,.15,.04],false);box(cap,[.018,.12,.018],thread,[.30,.15,.04],false);
  cap.position.set(0,.49,-.02);parent.add(cap);return cap;
}
function createMora(x:number,z:number):Actor {
  const root=new THREE.Group();root.position.set(x,-1.92,z);
  const skin=mat("#925d47"),hair=mat("#211915",.98),dress=mat("#783f98",.72),shade=mat("#5d2e78",.78),shoe=mat("#29252e");
  box(root,[.88,1.30,.56],dress,[0,2.05,-.035]);box(root,[.88,.38,.60],shade,[0,1.34,.02]);
  for(const side of [-1,1]){
    const leg=new THREE.Group();leg.position.set(side*.24,.82,.025);root.add(leg);
    box(leg,[.44,.72,.39],skin,[0,0,0]);box(leg,[.44,.58,.34],skin,[0,-.41,.025]);box(leg,[.44,.18,.48],shoe,[0,-.91,.14]);
  }
  const head=new THREE.Group();head.position.set(0,3.02,.02);root.add(head);
  box(head,[.78,.84,.70],skin,[0,0,0]);box(head,[.90,.68,.79],hair,[0,.28,-.16]);
  const curls:Array<[number,number,number,number]>=[[-.4,.48,.53,.2],[-.22,.6,.48,.22],[0,.65,.46,.22],[.22,.6,.48,.22],[.4,.48,.53,.2],[-.46,.22,.49,.18],[.46,.22,.49,.18],[-.3,.72,.24,.22],[-.08,.78,.22,.22],[.18,.75,.22,.22],[.38,.66,.19,.2]];
  curls.forEach(([cx,cy,cz,s])=>box(head,[s,s,s],hair,[cx,cy,cz],false));
  const ivory=mat("#fff5e8"),pupil=mat("#211a18");
  for(const side of [-1,1]){box(head,[.14,.09,.022],ivory,[side*.17,.04,.356],false);box(head,[.052,.068,.016],pupil,[side*.17,.035,.372],false);box(head,[.15,.026,.016],hair,[side*.17,.15,.35],false);}
  const mouth=box(head,[.25,.085,.035],mat("#a92742"),[0,-.25,.365],false);
  const makeArm=(side:number)=>{const p=new THREE.Group();p.position.set(side*.54,2.52,.02);root.add(p);box(p,[.22,.48,.22],skin,[side*.02,-.20,.03]);box(p,[.19,.46,.20],skin,[side*.03,-.64,.075]);box(p,[.19,.16,.19],skin,[side*.03,-.91,.10]);return p;};
  return {name:"mora",root,head,mouth,leftArm:makeArm(-1),rightArm:makeArm(1),x,z};
}
function createVecina(x:number,z:number):Actor {
  const root=new THREE.Group();root.position.set(x,-1.92,z);
  const skin=mat("#d6a18a"),hair=mat("#c8cbc8",.98),jacket=mat("#c36f50"),skirt=mat("#4c665c"),shoe=mat("#36363a"),ivory=mat("#fff8ec"),blue=mat("#3f8fc6"),pupil=mat("#202d42");
  box(root,[.94,1.25,.58],jacket,[0,2.02,-.02]);box(root,[.96,.48,.62],skirt,[0,1.28,.02]);
  const legs:THREE.Group[]=[];
  for(const side of [-1,1]){
    const leg=new THREE.Group();leg.position.set(side*.24,.82,.025);root.add(leg);legs.push(leg);
    box(leg,[.44,.72,.40],skin,[0,0,0]);box(leg,[.44,.58,.35],skin,[0,-.41,.04]);box(leg,[.46,.18,.48],shoe,[0,-.91,.16]);
  }
  const head=new THREE.Group();head.position.set(0,3.00,.02);root.add(head);
  box(head,[.82,.86,.72],skin,[0,0,0]);box(head,[.92,.58,.78],hair,[0,.34,-.15]);
  for(const side of [-1,1]){
    box(head,[.15,.105,.025],ivory,[side*.18,.035,.375],false);
    box(head,[.075,.082,.018],blue,[side*.18,.032,.396],false);
    box(head,[.034,.055,.014],pupil,[side*.18,.03,.409],false);
    box(head,[.16,.035,.025],hair,[side*.18,.15,.37],false);
    box(head,[.22,.48,.64],hair,[side*.39,-.12,-.07]);
  }
  const mouth=box(head,[.22,.06,.035],mat("#984f4a"),[0,-.25,.38],false);
  const makeArm=(side:number)=>{const p=new THREE.Group();p.position.set(side*.58,2.42,.02);root.add(p);box(p,[.22,.48,.22],skin,[side*.02,-.2,.03]);box(p,[.20,.46,.20],skin,[side*.03,-.64,.075]);box(p,[.19,.16,.19],skin,[side*.03,-.91,.10]);return p;};
  const actor:Actor={name:"vecina",root,head,mouth,leftArm:makeArm(-1),rightArm:makeArm(1),leftLeg:legs[0],rightLeg:legs[1],x,z};
  const cap=simpleCap(head);cap.name="award-cap";cap.visible=false;return actor;
}
function createExtra(index:number,x:number,z:number):Actor {
  const palette=[
    ["#d19a7b","#d7d9d4","#367a78"],["#a96d51","#352a25","#b78343"],["#e0b18c","#332b29","#557a9e"],
    ["#b77f62","#c6b5a2","#6d7c59"],["#d8a38b","#30251f","#ab6d86"],["#98664c","#433a34","#4e8192"],
    ["#ddb090","#d3c6b3","#a76c45"],["#c28d70","#2f2927","#55856b"],
  ];
  const c=palette[index%palette.length],root=new THREE.Group();root.position.set(x,-1.92,z);
  const skin=mat(c[0]),hair=mat(c[1]),shirt=mat(c[2]),pants=mat("#45515a"),shoe=mat("#272b2d");
  box(root,[.82,1.20,.53],shirt,[0,2.0,-.02]);box(root,[.82,.42,.56],pants,[0,1.28,.02]);
  const legs:THREE.Group[]=[];
  for(const side of [-1,1]){
    const leg=new THREE.Group();leg.position.set(side*.21,.82,.02);root.add(leg);legs.push(leg);
    box(leg,[.40,.72,.38],pants,[0,0,0]);box(leg,[.40,.54,.32],pants,[0,-.39,.04]);box(leg,[.42,.17,.45],shoe,[0,-.80,.15]);
  }
  const head=new THREE.Group();head.position.set(0,2.95,.02);root.add(head);
  box(head,[.76,.82,.68],skin,[0,0,0]);box(head,[.84,.55,.72],hair,[0,.34,-.14]);
  for(const side of [-1,1]){box(head,[.12,.08,.02],mat("#fff7e9"),[side*.16,.02,.355],false);box(head,[.05,.07,.02],mat("#252321"),[side*.16,.02,.375],false);}
  const mouth=box(head,[.19,.055,.025],mat("#924d4d"),[0,-.22,.36],false);
  const makeArm=(side:number)=>{const p=new THREE.Group();p.position.set(side*.49,2.4,.02);root.add(p);box(p,[.19,.46,.20],skin,[0,-.20,.03]);box(p,[.18,.42,.18],skin,[0,-.62,.06]);return p;};
  return {name:"extra-"+index,root,head,mouth,leftArm:makeArm(-1),rightArm:makeArm(1),leftLeg:legs[0],rightLeg:legs[1],x,z};
}
function dinerActor(name:DinnerSpeaker,x:number,z:number,logo:THREE.Texture):Actor {
  const female=name==="martina"||name==="valentina";
  const rig=createDiner(name,x,z,0,false,true,false,false,false,true,female,true,female);
  rig.root.scale.setScalar(.74);simpleCap(rig.head,logo);
  return {name,root:rig.root,head:rig.head,mouth:rig.mouth,leftArm:rig.leftArm,rightArm:rig.rightArm,leftLeg:rig.leftLeg,rightLeg:rig.rightLeg,x,z};
}
function building(parent:THREE.Group,x:number,z:number,w:number,h:number,d:number,color:string,windows:THREE.Material,style=0) {
  const baseY=-2.19,front=z+d/2,wall=mat(color,.92),trim=mat(style%3===0?"#e7dfcf":style%3===1?"#d8c7aa":"#b8c4c0",.76),darkTrim=mat(style%3===0?"#555e58":style%3===1?"#65564c":"#4d5e64",.82);
  const facade=box(parent,[w+.10,h,d],wall,[x,baseY+h/2,z],false);
  box(parent,[w+.38,.36,d+.38],darkTrim,[x,baseY+.16,z],false);
  box(parent,[w+.22,.13,d+.24],trim,[x,baseY+.40,z],false);
  const floors=Math.max(3,Math.floor((h-3.2)/3.15)),cols=w>=12?3:2,usable=w-2.0,step=usable/cols,winW=Math.min(1.75,step*.62),winH=1.34;
  for(let row=0;row<floors;row++){
    const wy=baseY+3.78+row*3.05;if(wy+winH/2>baseY+h-1.35)continue;
    for(let col=0;col<cols;col++){
      const wx=x-usable/2+step*(col+.5),balcony=(style%4===1&&(row+col)%2===0)||(style%4===3&&row===1&&col===1);
      box(parent,[winW+.34,winH+.34,.18],darkTrim,[wx,wy,front+.10],false);
      box(parent,[winW,winH,.065],windows,[wx,wy,front+.205],false);
      box(parent,[.075,winH,.055],trim,[wx,wy,front+.245],false);
      box(parent,[winW,.065,.06],trim,[wx,wy+.02,front+.25],false);
      box(parent,[winW+.36,.15,.30],trim,[wx,wy-winH/2-.12,front+.26],false);
      box(parent,[.045,winH-.08,.045],darkTrim,[wx,wy,front+.29],false);
      if(balcony){
        const bw=winW+.72,by=wy-winH/2-.22;
        box(parent,[bw,.16,.80],darkTrim,[wx,by,front+.54],false);
        box(parent,[bw,.10,.08],trim,[wx,by+.66,front+.91],false);
        box(parent,[bw,.08,.08],trim,[wx,by+.29,front+.91],false);
        for(let k=0;k<7;k++)box(parent,[.045,.43,.06],trim,[wx-bw/2+.10+k*(bw-.20)/6,by+.48,front+.91],false);
        for(const side of [-1,1])box(parent,[.10,.58,.78],darkTrim,[wx+side*bw/2,by+.31,front+.54],false);
      }else if((row+col+style)%4===0){
        box(parent,[winW+.46,.14,.62],darkTrim,[wx,wy-winH/2-.20,front+.48],false);
        box(parent,[winW+.40,.08,.64],trim,[wx,wy+winH/2+.02,front+.48],false);
      }
    }
    if(row>0&&style%3!==2)box(parent,[w+.18,.12,.20],trim,[x,baseY+3.14+row*3.05,front+.08],false);
  }
  const doorX=x+(style%2===0?0:-w*.15),doorW=Math.min(1.72,w*.22),doorH=2.42,doorY=baseY+doorH/2;
  const shopGlass=mat("#5e8990",.20,.18),doorMat=mat("#344f4e",.5,.10),shopW=Math.max(1.15,(w-doorW-1.35)/2);
  for(const side of [-1,1]){
    const sx=doorX+side*(doorW/2+.48+shopW/2);
    box(parent,[shopW,2.02,.16],darkTrim,[sx,baseY+1.07,front+.09],false);
    box(parent,[shopW-.18,1.84,.055],shopGlass,[sx,baseY+1.07,front+.19],false);
    box(parent,[.055,1.84,.06],trim,[sx,baseY+1.07,front+.23],false);
    box(parent,[shopW,.11,.20],trim,[sx,baseY+2.12,front+.18],false);
    box(parent,[.10,.10,.12],mat("#f5d58c",.35,.15),[sx,baseY+2.28,front+.26],false);
  }
  box(parent,[doorW+.38,doorH+.30,.23],trim,[doorX,doorY,front+.13],false);
  box(parent,[doorW+.12,doorH+.10,.11],darkTrim,[doorX,doorY,front+.25],false);
  box(parent,[doorW,doorH,.075],doorMat,[doorX,doorY,front+.33],false);
  box(parent,[doorW-.22,doorH-.28,.05],shopGlass,[doorX,doorY+.02,front+.39],false);
  box(parent,[.06,doorH-.28,.055],trim,[doorX,doorY+.02,front+.42],false);
  box(parent,[.045,.29,.06],trim,[doorX+doorW*.28,doorY-.10,front+.46],false);
  box(parent,[doorW+.72,.18,.82],darkTrim,[doorX,baseY+2.69,front+.42],false);
  box(parent,[doorW+.48,.10,.84],trim,[doorX,baseY+2.84,front+.43],false);
  for(let stepN=0;stepN<3;stepN++)box(parent,[doorW+.82-stepN*.16,.13,.48],mat("#aaa99e",.94),[doorX,baseY-.02+stepN*.11,front+.49+stepN*.39],false);
  box(parent,[w-.48,.58,.23],darkTrim,[x,baseY+3.10,front+.08],false);
  box(parent,[w-.70,.08,.28],trim,[x,baseY+3.42,front+.11],false);
  box(parent,[w-.95,.16,.08],mat("#f4d58e",.40,.12),[x,baseY+3.24,front+.23],false);
  for(const side of [-1,1])box(parent,[.17,h-.72,.30],trim,[x+side*(w/2-.15),baseY+(h-.72)/2+.36,front+.13],false);
  box(parent,[w+.52,.26,d+.56],darkTrim,[x,baseY+h-.15,z],false);
  box(parent,[w+.30,.22,d+.36],trim,[x,baseY+h+.08,z],false);
  if(style%3===0){
    box(parent,[w*.62,.66,d*.56],darkTrim,[x,baseY+h+.48,z-.10],false);
    box(parent,[w*.66,.12,d*.60],trim,[x,baseY+h+.85,z-.10],false);
  }else if(style%3===1){
    for(let k=0;k<5;k++)box(parent,[.14,.44,.28],trim,[x-w*.38+k*w*.19,baseY+h+.28,front+.08],false);
  }else box(parent,[w*.38,.42,d*.42],darkTrim,[x,baseY+h+.29,z],false);
  return facade;
}
function makeCityRow(parent:THREE.Group,z:number,depth:number,widths:number[],heights:number[],colors:string[],windows:THREE.Material,offset=0) {
  const total=widths.reduce((a,b)=>a+b,0);let left=-total/2;
  widths.forEach((w,i)=>{
    building(parent,left+w/2,z,w,heights[i%heights.length],depth,colors[(i+offset)%colors.length],windows,(i+offset)%6);
    left+=w;
  });
}
function makeCar(parent:THREE.Group,color:string,x:number,z:number,offset:number,speed:number,direction:number):MovingCar {
  const root=new THREE.Group();parent.add(root);root.position.set(x,-1.55,z);
  const bodyMat=mat(color,.36,.16),dark=mat("#202629",.72),rubber=mat("#171b1d",.76),chrome=mat("#aab4b4",.34,.72);
  const glass=new THREE.MeshPhysicalMaterial({color:"#8db9c6",roughness:.16,metalness:.18,transparent:true,opacity:.94,clearcoat:.8,clearcoatRoughness:.12});
  const bodyShape=new THREE.Shape();
  bodyShape.moveTo(-.88,-.20);bodyShape.quadraticCurveTo(-1.12,-.18,-1.12,.02);
  bodyShape.lineTo(-1.03,.39);bodyShape.quadraticCurveTo(-.96,.53,-.76,.56);
  bodyShape.lineTo(.76,.56);bodyShape.quadraticCurveTo(.99,.54,1.03,.34);
  bodyShape.lineTo(1.12,.02);bodyShape.quadraticCurveTo(1.12,-.18,.88,-.20);bodyShape.closePath();
  const shell=new THREE.Mesh(new THREE.ExtrudeGeometry(bodyShape,{depth:3.92,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.055,bevelThickness:.055,curveSegments:8}),bodyMat);
  shell.position.z=-1.96;shell.castShadow=true;shell.receiveShadow=true;root.add(shell);
  box(root,[1.72,.10,.92],bodyMat,[0,.47,1.34],false);box(root,[1.72,.09,.70],bodyMat,[0,.44,-1.48],false);
  box(root,[1.72,.07,.10],chrome,[0,.42,1.83],false);box(root,[1.72,.07,.10],dark,[0,.34,-1.84],false);
  const cabinShape=new THREE.Shape();
  cabinShape.moveTo(-.74,.43);cabinShape.lineTo(-.62,.89);cabinShape.quadraticCurveTo(-.56,1.02,-.38,1.02);
  cabinShape.lineTo(.38,1.02);cabinShape.quadraticCurveTo(.56,1.02,.62,.89);cabinShape.lineTo(.74,.43);cabinShape.closePath();
  const cabin=new THREE.Mesh(new THREE.ExtrudeGeometry(cabinShape,{depth:2.05,bevelEnabled:true,bevelSegments:2,bevelSize:.035,bevelThickness:.035}),bodyMat);
  cabin.position.z=-1.10;cabin.castShadow=true;root.add(cabin);
  box(root,[1.28,.07,1.72],dark,[0,1.015,-.10],false);
  const wind=box(root,[1.37,.48,.055],glass,[0,.70,.985],false);wind.rotation.x=-.27;
  const rear=box(root,[1.30,.42,.055],glass,[0,.69,-1.18],false);rear.rotation.x=.28;
  for(const side of [-1,1]){
    for(const zz of [-.62,.34])box(root,[.055,.43,.82],glass,[side*.775,.70,zz],false);
    box(root,[.07,.48,.06],dark,[side*.77,.70,-.13],false);
    box(root,[.055,.60,1.15],chrome,[side*1.055,.06,-.10],false);
    box(root,[.13,.045,.08],chrome,[side*1.13,.25,.38],false);
    const mirror=box(root,[.20,.15,.27],bodyMat,[side*1.10,.54,.79],false);mirror.rotation.y=side*.16;
    box(root,[.22,.06,.10],dark,[side*1.08,.49,.82],false);
    for(const zz of [-1.30,1.28]){
      const arch=new THREE.Mesh(new THREE.TorusGeometry(.39,.065,7,18,Math.PI),dark);
      arch.position.set(side*1.02,-.05,zz);arch.rotation.x=Math.PI/2;arch.rotation.y=Math.PI/2;root.add(arch);
      const wheel=cyl(root,.34,.34,.22,rubber,[side*1.02,-.18,zz],20);wheel.rotation.z=Math.PI/2;
      const rim=cyl(root,.215,.215,.235,chrome,[side*1.035,-.18,zz],16);rim.rotation.z=Math.PI/2;
      const hub=cyl(root,.105,.105,.245,dark,[side*1.045,-.18,zz],12);hub.rotation.z=Math.PI/2;
    }
  }
  box(root,[1.0,.22,.055],dark,[0,.08,1.985],false);box(root,[.56,.13,.065],chrome,[0,.06,2.02],false);
  for(let i=0;i<5;i++)box(root,[.035,.14,.018],chrome,[-.22+i*.11,.06,2.055],false);
  for(const side of [-1,1]){
    box(root,[.43,.20,.08],mat("#f8e8b7",.3,.12),[side*.70,.25,1.98],false);
    box(root,[.16,.12,.07],mat("#e7a64b",.32),[side*.91,.18,1.91],false);
    box(root,[.38,.15,.065],mat("#b94b3d",.38),[side*.70,.24,-1.99],false);
    box(root,[.10,.12,.07],mat("#e7b55b",.36),[side*.92,.20,-1.95],false);
  }
  box(root,[.65,.13,.05],mat("#f1eee0",.48),[0,-.02,2.025],false);
  box(root,[1.92,.16,.12],dark,[0,-.13,2.0],false);box(root,[1.92,.16,.12],dark,[0,-.13,-2.0],false);
  for(const side of [-1,1]){
    box(root,[.38,.48,.36],dark,[side*.40,.35,.12],false);
    box(root,[.48,.09,.78],dark,[side*.35,.14,-.22],false);
  }
  box(root,[1.15,.09,.22],dark,[0,.39,.55],false);
  for(const side of [-1,1]){
    box(root,[.035,.025,2.22],dark,[side*1.125,.37,-.02],false);
    box(root,[.055,.11,.30],chrome,[side*1.145,.66,.02],false);
    box(root,[.055,.10,.30],chrome,[side*1.145,.66,-1.02],false);
    box(root,[.045,.08,.10],dark,[side*1.145,.51,.18],false);
    box(root,[.045,.08,.10],dark,[side*1.145,.51,-.78],false);
    box(root,[.075,.16,2.8],bodyMat,[side*1.05,-.03,-.03],false);
  }
  box(root,[1.34,.08,.65],bodyMat,[0,1.04,-.08],false);
  box(root,[.74,.05,.26],chrome,[0,.98,-.88],false);
  return {root,offset,speed,direction,lane:z};
}
function makeStreetWorld(street:THREE.Group) {
  const asphalt=makeSurfaceMaterial("road",18,2.0),sidewalk=makeSurfaceMaterial("sidewalk",22,2.5),farWalk=makeSurfaceMaterial("sidewalk",20,1.2);
  const curb=mat("#8d8980",.9),line=mat("#f5edcf",.82),tactile=mat("#d5ad50",.86),metal=mat("#37464a",.62,.25);
  box(street,[224,.72,280],mat("#958f82",.98),[0,-2.55,-10],false);
  surfacePlane(street,190,20,0,3.0,-2.105,sidewalk);
  surfacePlane(street,190,16,0,-9.0,-2.105,asphalt);
  surfacePlane(street,190,8,0,-19.0,-2.105,farWalk);
  box(street,[184,.20,.38],curb,[0,-2.02,-2.12],false);box(street,[184,.20,.38],curb,[0,-2.02,-15.92],false);
  for(let x=-90;x<=90;x+=10){
    box(street,[.12,.018,8.8],mat("#9b9589",.95),[x,-2.091,3.0],false);
    box(street,[.95,.035,.96],tactile,[x+4.5,-2.085,-1.1],false);
    box(street,[.8,.08,.13],metal,[x+5,-2.035,-18.4],false);
    box(street,[.035,.012,17.2],mat("#8d887e",.92),[x+8.5,-2.092,3.0],false);
    box(street,[1.8,.025,.24],mat("#444b4b",.86),[x+2.6,-2.085,-1.90],false);
    for(let k=0;k<7;k++)box(street,[.035,.028,.18],mat("#b7b3a9",.78),[x+1.9+k*.23,-2.065,-1.90],false);
  }
  for(let x=-88;x<=88;x+=22){
    box(street,[.08,.015,8.5],mat("#a19b90",.92),[x,-2.088,3.0],false);
    box(street,[.11,.025,7.8],mat("#a19b90",.92),[x,-2.088,-19.0],false);
  }
  const lanePaint=mat("#f4edcf",.72);
  for(let x=-88;x<=88;x+=9.0)box(street,[4.2,.025,.15],lanePaint,[x,-2.10,-9.0],false);
  for(let x=-88;x<=88;x+=6.5)box(street,[.08,.02,.06],line,[x,-2.10,-4.2],false);
  for(let x=-88;x<=88;x+=6.5)box(street,[.08,.02,.06],line,[x,-2.10,-13.8],false);
  const win=mat("#8cb9c5",.22,.18),warmWin=mat("#c7b995",.38,.08);
  const palette=["#b7aa96","#839ca2","#d2b77d","#b87f6d","#8f9e90","#c5b9a8","#7f9aa4","#d1a78d","#9ba8a1","#a88e79","#8d9c91","#c4a878"];
  makeCityRow(street,-40,12,[12,10,14,11,13,9,15,12,10,14,11,13,10,12,14],[21,28,19,26,33,22,25,31,20,27,24,32,23,29,25],palette,win,0);
  makeCityRow(street,-78,18,[18,16,14,20,17,15,19,16,18,17],[32,38,29,35,41,31,37,34,30,39],["#84959a","#b6a28c","#8b9ba1","#c5a987","#a77868","#84978c","#aeb7b2","#8f8b9b"],warmWin,3);
  makeCityRow(street,-122,24,[20,18,17,19,22,18,21,20,17,19],[40,34,42,36,39,32,44,35,40,33],["#84959a","#b6a28c","#8b9ba1","#c5a987","#a77868","#84978c","#aeb7b2","#8f8b9b"],win,1);
  for(let x=-50;x<=50;x+=10){
    const awning=mat(x%20===0?"#2c6958":"#c27950",.76);
    box(street,[6.2,.20,1.05],awning,[x,-.12,-33.3],false);
    box(street,[.12,.94,.12],metal,[x-2.7,-.70,-33.0],false);box(street,[.12,.94,.12],metal,[x+2.7,-.70,-33.0],false);
  }
  for(const x of [-46,-23,0,23,46]){
    makeLampPost(street,x,-19.0);
    cyl(street,.13,.16,.92,metal,[x+4,-1.60,-1.15],12);
  }
  for(const x of [-33,-5,27]){
    box(street,[.72,1.05,.62],mat("#51716b",.74),[x,-1.55,5.1],false);
    box(street,[.56,.08,.68],mat("#d6d0c1",.6,.08),[x,-1.0,5.1],false);
  }
  box(street,[4.6,.10,1.05],metal,[18,-.60,-18.6],false);
  for(const x of [16.1,19.9])box(street,[.10,2.2,.10],metal,[x,-.98,-18.6],false);
  box(street,[4.5,.08,.98],mat("#a6c1c0",.24,.16),[18,.12,-18.6],false);
  const cars:MovingCar[]=[];const colors=["#c54f3f","#e5bd57"];
  for(let i=0;i<2;i++){
    const car=makeCar(street,colors[i],0,-9.0,i*88,2.15,1);car.root.rotation.y=Math.PI/2;cars.push(car);
  }
  return cars;
}
function makeTree(parent:THREE.Group,x:number,z:number,scale=1,variant=0) {
  const trunk=mat(variant%3===0?"#76503a":variant%3===1?"#81563c":"#6f4c37",.98),branch=mat("#81583d",.96);
  const leafA=mat("#286b3e",.98),leafB=mat("#3b8248",.96),leafC=mat("#57994f",.94),leafD=mat("#79a957",.94);
  cyl(parent,.24*scale,.39*scale,3.9*scale,trunk,[x,-.37*scale,z],18);
  for(let k=0;k<7;k++){
    const a=k*Math.PI*2/7,root=new THREE.Mesh(new THREE.ConeGeometry(.22*scale,.78*scale,10),trunk);
    root.position.set(x+Math.cos(a)*.29*scale,-1.68,z+Math.sin(a)*.29*scale);
    root.rotation.z=Math.cos(a)*.54;root.rotation.x=Math.sin(a)*.54;root.castShadow=true;parent.add(root);
  }
  const limbs:Array<[number,number,number,number]>=[[-.50,.75,-.48,0],[.52,.82,.54,.04],[-.22,1.38,-.20,.10],[.28,1.55,.32,-.08],[-.92,1.70,-.72,.03],[.94,1.82,.72,-.02]];
  limbs.forEach(([dx,dy,rz,dz])=>{
    const arm=cyl(parent,.09*scale,.16*scale,1.85*scale,branch,[x+dx*scale,dy*scale,z+dz*scale],12);arm.rotation.z=rz;
    const twig=cyl(parent,.045*scale,.085*scale,1.12*scale,branch,[x+(dx+Math.sign(rz)*.42)*scale,(dy+.55)*scale,z+dz*scale],9);twig.rotation.z=rz*1.35;
  });
  const clusters:Array<[number,number,number,number,number,number,THREE.Material]>=[
    [0,2.05,0,1.02,1.0,.95,leafA],[-.88,1.92,.05,.78,1.08,.91,leafB],[.88,1.94,-.06,.82,1.04,.95,leafC],
    [-.46,2.78,-.04,.78,1.13,.90,leafC],[.50,2.78,.05,.84,1.06,.95,leafB],[0,3.40,-.05,.80,.92,.92,leafA],
    [-1.20,2.40,-.12,.57,1.08,.94,leafD],[1.20,2.39,.12,.62,1.00,.93,leafB],
    [-.34,1.62,.35,.62,.90,.88,leafD],[.42,1.64,-.28,.65,.98,.94,leafC],
    [-.72,3.18,.18,.53,1.02,.96,leafB],[.78,3.20,-.15,.58,.99,.94,leafD],
    [-1.02,2.85,.32,.47,1.06,.88,leafC],[1.03,2.82,-.32,.49,1.00,.90,leafA],
    [-.12,2.30,.70,.56,1.00,.86,leafD],[.18,2.42,-.68,.58,.96,.90,leafB],
  ];
  const crownGeometry=new THREE.IcosahedronGeometry(1,1);
  for(const [dx,dy,dz,rx,ry,rz,m] of clusters){
    const crown=new THREE.Mesh(crownGeometry,m);crown.scale.set(rx*scale,rx*ry*scale,rx*rz*scale);
    crown.position.set(x+dx*scale,dy*scale,z+dz*scale);crown.rotation.set(dx*.09,dy*.07,dz*.08);
    crown.castShadow=true;crown.receiveShadow=true;parent.add(crown);
  }
  for(let i=0;i<24;i++){
    const a=i*2.399963,ring=1.20+((i*7)%5)*.13;
    const leaf=new THREE.Mesh(new THREE.IcosahedronGeometry(.24*scale,0),i%4===0?leafD:i%3===0?leafC:i%2===0?leafB:leafA);
    leaf.position.set(x+Math.cos(a)*ring*scale,2.55*scale+Math.sin(i*1.71)*.88*scale,z+Math.sin(a)*ring*scale);
    leaf.scale.set(1.15,.78,1.0);leaf.rotation.set(a*.2,a*.4,a*.15);parent.add(leaf);
  }
}
function makeLampPost(parent:THREE.Group,x:number,z:number) {
  const metal=mat("#33464b",.58,.32),warm=mat("#fff0bb",.36,.12);
  cyl(parent,.09,.13,4.5,metal,[x,.18,z],12);
  cyl(parent,.065,.09,.85,metal,[x+.24,2.25,z],10).rotation.z=-Math.PI/2;
  box(parent,[.48,.18,.42],metal,[x+.43,2.60,z],false);
  const glass=box(parent,[.34,.20,.30],warm,[x+.43,2.45,z],false);glass.material=warm;
  cyl(parent,.20,.23,.14,metal,[x,-2.0,z],12);
}
function makeFlowerBed(parent:THREE.Group,x:number,z:number) {
  const rim=mat("#8b6041",.86),soil=mat("#624c36",.98),green=mat("#4e8751",.92);
  box(parent,[4.6,.32,1.72],rim,[x,-1.90,z],false);
  box(parent,[4.22,.13,1.38],soil,[x,-1.68,z],false);
  for(let i=0;i<11;i++){
    const px=x-1.82+(i%6)*.72,pz=z+(i%2?-.34:.34);
    cyl(parent,.035,.045,.48,green,[px,-1.40,pz],7);
    const bloom=new THREE.Mesh(new THREE.SphereGeometry(.19,9,8),mat(["#e6a0a0","#f2d26f","#c2a2df","#fff0d0"][i%4],.82));
    bloom.position.set(px,-1.15,pz);parent.add(bloom);
  }
}
function makeFountain(parent:THREE.Group,x:number,z:number) {
  const stone=mat("#a5a49a",.88),rim=mat("#d0c9b9",.78),darkStone=mat("#7e8988",.86);
  const water=new THREE.MeshPhysicalMaterial({color:"#68b7ca",roughness:.14,metalness:.12,transparent:true,opacity:.86,clearcoat:1,clearcoatRoughness:.08});
  for(let i=0;i<20;i++){
    const a=i*Math.PI*2/20,tile=box(parent,[1.25,.065,1.05],mat(i%2?"#c5bdad":"#b2ab9d",.94),[x+Math.cos(a)*4.12,-2.075,z+Math.sin(a)*4.12],false);tile.rotation.y=-a;
  }
  cyl(parent,3.28,3.42,.60,stone,[x,-1.82,z],48);cyl(parent,3.13,3.25,.18,darkStone,[x,-1.48,z],48);
  const outerLip=new THREE.Mesh(new THREE.TorusGeometry(3.22,.18,12,64),rim);outerLip.rotation.x=Math.PI/2;outerLip.position.set(x,-1.39,z);parent.add(outerLip);
  cyl(parent,2.96,3.02,.055,water,[x,-1.455,z],48);
  const innerLip=new THREE.Mesh(new THREE.TorusGeometry(2.83,.08,10,56),stone);innerLip.rotation.x=Math.PI/2;innerLip.position.set(x,-1.40,z);parent.add(innerLip);
  cyl(parent,1.22,1.34,.28,darkStone,[x,-1.28,z],32);cyl(parent,.94,1.10,.28,rim,[x,-1.05,z],32);
  cyl(parent,.56,.74,.86,stone,[x,-.49,z],28);cyl(parent,.76,.92,.16,darkStone,[x,-.95,z],28);
  const crown=new THREE.Mesh(new THREE.TorusGeometry(.98,.11,10,40),rim);crown.rotation.x=Math.PI/2;crown.position.set(x,-.87,z);parent.add(crown);
  cyl(parent,.38,.52,.42,stone,[x,-.18,z],24);cyl(parent,.18,.25,.18,darkStone,[x,.11,z],20);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,px=x+Math.cos(a)*1.04,pz=z+Math.sin(a)*1.04;
    const spout=cyl(parent,.065,.085,.28,darkStone,[px,-.72,pz],10);spout.rotation.z=Math.cos(a)*.35;spout.rotation.x=Math.sin(a)*.35;
    const bead=new THREE.Mesh(new THREE.SphereGeometry(.11,10,8),water);bead.position.set(px,-.54,pz);parent.add(bead);
  }
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3,sx=x+Math.cos(a)*.22,sz=z+Math.sin(a)*.22,ex=x+Math.cos(a)*1.72,ez=z+Math.sin(a)*1.72;
    const curve=new THREE.QuadraticBezierCurve3(new THREE.Vector3(sx,.26,sz),new THREE.Vector3(x+Math.cos(a)*1.4,.62,z+Math.sin(a)*1.4),new THREE.Vector3(ex,-1.37,ez));
    parent.add(new THREE.Mesh(new THREE.TubeGeometry(curve,22,.045,8,false),water));
    const splash=new THREE.Mesh(new THREE.SphereGeometry(.15,10,8),water);splash.scale.set(.7,.5,.7);splash.position.set(ex,-1.34,ez);parent.add(splash);
  }
  cyl(parent,.055,.075,.78,water,[x,.45,z],10);
  const plume=new THREE.Mesh(new THREE.SphereGeometry(.20,12,10),water);plume.scale.set(.6,1.6,.6);plume.position.set(x,.83,z);parent.add(plume);
  // Broad circular apron with individually laid stone pavers.
  for(let i=0;i<32;i++){
    const a=i*Math.PI*2/32,px=x+Math.cos(a)*4.92,pz=z+Math.sin(a)*4.92;
    const tile=box(parent,[1.18,.075,.88],mat(i%3===0?"#d8d2c4":i%3===1?"#bdb8ab":"#c9c2b2",.92),[px,-2.055,pz],false);
    tile.rotation.y=-a;
    const inlay=box(parent,[.58,.025,.045],mat("#928b7d",.95),[px,-2.012,pz],false);inlay.rotation.y=-a;
  }
  // Carved stone panels around the outer bowl and a second decorative lip.
  const carved=mat("#d9d2c3",.82),recess=mat("#737d7d",.9);
  const lowerRing=new THREE.Mesh(new THREE.TorusGeometry(3.40,.075,8,64),carved);
  lowerRing.rotation.x=Math.PI/2;lowerRing.position.set(x,-1.96,z);parent.add(lowerRing);
  for(let i=0;i<24;i++){
    const a=i*Math.PI*2/24,px=x+Math.cos(a)*3.34,pz=z+Math.sin(a)*3.34;
    const panel=box(parent,[.48,.30,.07],carved,[px,-1.82,pz],false);panel.rotation.y=-a;
    const inset=box(parent,[.20,.12,.025],recess,[px,-1.81,pz+Math.cos(a)*.045],false);inset.rotation.y=-a;
  }
  // Gentle concentric ripples make the surface read as water rather than a flat disc.
  for(const [radius,tube] of [[1.05,.025],[1.78,.018],[2.42,.022]] as Array<[number,number]>){
    const ripple=new THREE.Mesh(new THREE.TorusGeometry(radius,tube,6,64),water);
    ripple.rotation.x=Math.PI/2;ripple.position.set(x,-1.405,z);parent.add(ripple);
  }
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,px=x+Math.cos(a)*2.48,pz=z+Math.sin(a)*2.48;
    const drop=new THREE.Mesh(new THREE.SphereGeometry(.075,8,7),water);
    drop.position.set(px,-1.20+(i%3)*.08,pz);drop.scale.set(.65,1.45,.65);parent.add(drop);
  }
}
function createPlazaCamera(plaza:THREE.Group) {
  const rig=new THREE.Group();rig.name="tomas-tripod-camera";rig.position.set(4.75,-1.92,-1.10);plaza.add(rig);
  const metal=mat("#30383d",.52,.35),body=mat("#20282c",.48,.32),rubber=mat("#111719",.7),glass=mat("#6fa8bc",.22,.4);
  cyl(rig,.055,.075,1.95,metal,[0,1.48,0],10);
  for(const [x,z,rz,rx] of [[-.52,.38,-.27,.12],[.52,.38,.27,.12],[0,-.62,0,-.35]] as Array<[number,number,number,number]>){
    const leg=cyl(rig,.035,.065,2.55,metal,[x*.54,1.03,z*.50],9);leg.rotation.z=rz;leg.rotation.x=rx;
    cyl(rig,.055,.07,.12,rubber,[x,.02,z],8);
  }
  box(rig,[.98,.60,.82],body,[0,2.95,0],false);
  box(rig,[.40,.30,.05],glass,[0,3.06,.43],false);
  cyl(rig,.30,.36,.58,metal,[0,2.95,-.60],18).rotation.x=-Math.PI/2;
  cyl(rig,.25,.28,.08,glass,[0,2.95,-.93],18).rotation.x=-Math.PI/2;
  cyl(rig,.39,.39,.08,rubber,[0,2.95,-.53],18).rotation.x=-Math.PI/2;
  box(rig,[.12,.52,.12],metal,[.58,2.86,.08],false);
  box(rig,[.22,.12,.20],mat("#bf9b55",.5,.22),[-.42,3.26,.02],false);
  const monitor=box(rig,[.52,.34,.075],mat("#111a1d",.42,.18),[.46,3.12,.52],false);
  monitor.rotation.y=.12;
  box(rig,[.42,.23,.025],mat("#6f9f9d",.26,.12),[.46,3.12,.565],false);
  // The modelled lens faces local -Z; rotate that axis toward the table, not away from it.
  rig.rotation.y=Math.atan2(4.75,5.80);
  return rig;
}
function makePlazaWorld(plaza:THREE.Group,logo:THREE.Texture) {
  const grass=makeSurfaceMaterial("grass",18,12),path=makeSurfaceMaterial("path",18,9),edge=mat("#b9ad92",.92),wood=mat("#93694b",.8),metal=mat("#37494a",.68,.2),road=makeSurfaceMaterial("road",22,2);
  box(plaza,[264,.72,340],mat("#918b7e",.98),[0,-2.55,-45],false);
  surfacePlane(plaza,222,108,0,-8,-2.105,grass);
  surfacePlane(plaza,18,102,0,-8,-2.095,path);surfacePlane(plaza,210,13,0,-11,-2.095,path);
  surfacePlane(plaza,14,96,-42,-8,-2.095,path);surfacePlane(plaza,14,96,42,-8,-2.095,path);
  surfacePlane(plaza,42,10,-63,-9,-2.09,path);surfacePlane(plaza,42,10,63,-9,-2.09,path);
  surfacePlane(plaza,34,9,0,28,-2.095,path);surfacePlane(plaza,210,7,0,-51,-2.095,path);
  surfacePlane(plaza,224,15,0,-64.4,-2.09,road);
  const roadLine=mat("#f5edcf",.82);
  for(let x=-109;x<=109;x+=9)box(plaza,[4.5,.025,.14],roadLine,[x,-2.065,-64.4],false);
  box(plaza,[224,.20,.34],edge,[0,-1.96,-56.78],false);box(plaza,[224,.20,.34],edge,[0,-1.96,-72.02],false);
  surfacePlane(plaza,222,6,0,-74.9,-2.09,makeSurfaceMaterial("sidewalk",22,1.2));
  for(let x=-105;x<=105;x+=14){
    box(plaza,[.045,.012,5.6],mat("#a39c8d",.92),[x,-2.083,-8],false);
    box(plaza,[.045,.012,6.4],mat("#a39c8d",.92),[x,-2.083,-51],false);
  }
  const win=mat("#92bfca",.26,.16),warmWin=mat("#c5b798",.38,.10);
  makeCityRow(plaza,-87,15,[15,12,17,13,16,11,18,14,12,17,13,16,14],[23,29,21,27,33,22,26,31,20,28,24,32,25],["#9da9a0","#c5a58e","#8b9eae","#d2b66d","#b27c6d","#8a9a8c","#b6a79a","#8e9eaa","#c7a987","#899991","#a88d83","#9caeab"],win,0);
  makeCityRow(plaza,-128,20,[18,16,20,17,19,15,21,18,16,20,17,19],[31,38,28,35,41,32,36,30,39,34,37,33],["#899ba1","#b4a18f","#8c9da2","#c5aa84","#a77568","#84958a","#a9b1b1","#8b899b"],warmWin,2);
  makeCityRow(plaza,-174,25,[22,18,21,19,23,17,20,22,18,21,19],[42,36,45,38,41,34,43,37,40,35,44],["#899ba1","#b4a18f","#8c9da2","#c5aa84","#a77568","#84958a","#a9b1b1","#8b899b"],win,4);
  const treeSpecs:Array<[number,number,number]>=[
    [-66,8,1.20],[-54,-16,1.25],[-43,20,1.02],[-34,-31,.92],[-23,24,1.08],
    [23,24,1.08],[34,-31,.92],[43,20,1.02],[54,-16,1.25],[66,8,1.20],
    [-58,-35,1.1],[-45,-40,.95],[45,-40,.95],[58,-35,1.1],[-14,-26,.90],[14,-26,.90],[-72,-22,.95],[72,-22,.95],[-18,10,1.0],[18,10,1.0],[-20,-17,1.0],[20,-17,1.0],
    [-92,14,1.20],[-84,-18,1.12],[-76,-42,1.08],[-60,34,1.05],[-48,38,.98],[-32,39,1.04],
    [32,39,1.04],[48,38,.98],[60,34,1.05],[76,-42,1.08],[84,-18,1.12],[92,14,1.20],
    [-94,-34,1.12],[-82,36,1.10],[82,36,1.10],[94,-34,1.12],[-6,40,.94],[6,40,.94]
  ];
  treeSpecs.forEach(([x,z,sc],i)=>makeTree(plaza,x,z,sc,i));
  for(const [x,z] of [[-48,-5],[48,-5],[-28,15],[28,15],[-27,-35],[27,-35],[-62,-32],[62,-32]] as Array<[number,number]>){
    makeFlowerBed(plaza,x,z);
  }
  for(const [x,z] of [[-68,-4],[-43,4],[43,4],[68,-4],[-54,-33],[54,-33]] as Array<[number,number]>)makeLampPost(plaza,x,z);
  for(const [x,z] of [[-30,-9],[30,-9],[-30,13],[30,13],[-58,-22],[58,-22],[-78,14],[78,14],[-78,-28],[78,-28]] as Array<[number,number]>){
    box(plaza,[3.8,.20,.92],wood,[x,-.72,z],false);
    for(let slat=0;slat<6;slat++)box(plaza,[3.55,.035,.11],mat(slat%2?"#a67b55":"#8b6042",.82),[x,-.59,z-.34+slat*.13],false);
    box(plaza,[3.8,.94,.18],wood,[x,-.15,z-.42],false);
    for(const dx of [-1.38,1.38]){
      box(plaza,[.18,.78,.18],metal,[x+dx,-1.20,z],false);
      box(plaza,[.20,.12,.96],metal,[x+dx,-.70,z],false);
    }
  }
  for(const [x,z] of [[-17,-5],[17,-5],[-47,-14],[47,-14]] as Array<[number,number]>){
    cyl(plaza,.25,.28,1.0,metal,[x,-1.63,z],12);
    box(plaza,[.50,.08,.50],mat("#d0c8b7",.9),[x,-1.12,z],false);
  }
  for(const x of [-9,-6,-3,3,6,9]){
    cyl(plaza,.045,.055,1.15,metal,[x,-1.45,-17],10);box(plaza,[.07,.07,.07],mat("#d9ba76",.62),[x,-.84,-17],false);
  }
  makeFountain(plaza,0,-31);
  for(const x of [-3.7,3.7]){
    box(plaza,[.18,5.78,.22],mat("#74563d",.9),[x,.82,-43.30],false);
    box(plaza,[.34,.18,.38],mat("#96704c",.84),[x,-2.04,-43.30],false);
    box(plaza,[.24,.16,.28],mat("#96704c",.84),[x,3.78,-43.30],false);
  }
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(6.8,1.85),new THREE.MeshBasicMaterial({map:logo,side:THREE.DoubleSide,toneMapped:false}));
  sign.position.set(0,2.63,-43.24);plaza.add(sign);

  const tableZ=-4.6;
  box(plaza,[5.8,.22,1.5],wood,[0,-.58,tableZ],false);
  for(const x of [-2.55,2.55])for(const z of [-.56,.56])box(plaza,[.16,1.5,.16],metal,[x,-1.28,tableZ+z],false);
  box(plaza,[1.12,.035,.76],mat("#f5f0df",.95),[-1.25,-.445,tableZ],false);
  box(plaza,[1.12,.035,.76],mat("#f5f0df",.95),[1.25,-.445,tableZ],false);
  const pack=mat("#e2a34e",.72),cream=mat("#f2dfb4",.82);
  box(plaza,[.78,1.0,.18],pack,[2.0,.0,tableZ],false);box(plaza,[.62,.24,.035],cream,[2.0,.04,tableZ+.105],false);
  box(plaza,[5.8,.82,.12],mat("#174c37",.72),[0,-1.14,tableZ+.82],false);
  const banner=new THREE.Mesh(new THREE.PlaneGeometry(5.45,.68),new THREE.MeshBasicMaterial({map:logo,side:THREE.DoubleSide,toneMapped:false}));
  banner.position.set(0,-1.12,tableZ+.89);plaza.add(banner);
  cyl(plaza,.12,.15,.12,metal,[-3.1,-1.92,tableZ+.6],12);
  cyl(plaza,.045,.045,1.3,metal,[-3.1,-1.22,tableZ+.6],10).rotation.z=-.12;
  cyl(plaza,.12,.12,.20,mat("#252d30",.56,.24),[-3.18,-.55,tableZ+.6],12).rotation.z=Math.PI/2;
  createPlazaCamera(plaza);
  const cars:MovingCar[]=[];
  for(let i=0;i<2;i++){
    const car=makeCar(plaza,i===0?"#547f8e":"#d0a44d",0,-55.4,i*75,2.35,1);car.root.rotation.y=Math.PI/2;cars.push(car);
  }
  return cars;
}
function buildStreetSet() {
  const scene=new THREE.Scene();scene.background=new THREE.Color("#39b7f4");scene.fog=new THREE.Fog("#b2ddf1",100,240);
  const root=new THREE.Group();scene.add(root);
  const street=new THREE.Group(),plaza=new THREE.Group();root.add(street,plaza);plaza.visible=false;
  const sky=new THREE.Mesh(new THREE.PlaneGeometry(250,150),new THREE.MeshBasicMaterial({color:"#56bdf4",side:THREE.DoubleSide}));
  sky.position.set(0,30,-90);root.add(sky);
  const sun=new THREE.DirectionalLight(0xffe6b3,4.35);sun.position.set(-22,34,24);root.add(sun);
  const fill=new THREE.DirectionalLight(0xd5f0ff,1.55);fill.position.set(22,19,-28);root.add(fill);
  const ambient=new THREE.HemisphereLight(0xf0fbff,0x6f8052,2.35);root.add(ambient);
  const key=new THREE.PointLight(0xffd28e,12,64,1.7);key.position.set(-6,14,10);root.add(key);
  const logo=logoTexture(),cars=makeStreetWorld(street),plazaCars=makePlazaWorld(plaza,logo);
  const actors:Actor[]=[],names:DinnerSpeaker[]=["bruno","martina","tomas","valentina","ernesto"];
  const startPositions:Array<[number,number]>=[[-3.8,3.0],[-2.1,3.15],[5.9,.45],[0.0,3.15],[3.7,3.0]];
  names.forEach((name,i)=>{const actor=dinerActor(name,startPositions[i][0],startPositions[i][1],logo);root.add(actor.root);actors.push(actor);});
  const mora=createMora(-5.5,3.05);mora.root.scale.setScalar(.74);simpleCap(mora.head,logo);root.add(mora.root);actors.push(mora);
  const guest=createVecina(16,-7.05);guest.root.scale.setScalar(.78);root.add(guest.root);guest.root.visible=false;
  const crowdPositions:Array<[number,number]>=[[-12,-11],[-15,-19],[-11,-28],[12,-11],[15,-19],[11,-28],[0,-34]];
  const extras:Actor[]=[];
  crowdPositions.forEach(([x,z],i)=>{const extra=createExtra(i,x,z);extra.root.scale.setScalar(.72);extra.root.visible=false;root.add(extra.root);extras.push(extra);});
  return {scene,root,street,plaza,actors,guest,extras,cars,plazaCars,logo};
}
function actorByName(actors:Actor[],name:string|undefined):Actor|undefined {
  if(!name)return undefined;
  return name==="vecina" ? undefined : actors.find(actor=>actor.name===name);
}
function animateActors(actors:Actor[],cue:StreetCue|undefined,time:number,walking:boolean|((actor:Actor)=>boolean)) {
  actors.forEach((actor,index)=>{
    const isWalking=typeof walking==="function"?walking(actor):walking,talking=actor.name===cue?.speaker;
    const progress=cue?Math.max(0,Math.min(.999,(time-cue.start)/Math.max(.1,cue.end-cue.start))):0;
    const syllables=cue?.text.toLowerCase().match(/[aeiouáéíóúü]/g)?.length??2;
    actor.mouth.scale.set(1,talking?.035+Math.pow(Math.max(0,Math.sin(progress*Math.max(2,syllables)*Math.PI*2)),.8)*.40:.025,1);
    const phase=index*.73;
    actor.head.rotation.y=THREE.MathUtils.lerp(actor.head.rotation.y,cue?.look===actor.name?-.04:Math.sin(time*.35+phase)*.014,.12);
    actor.head.rotation.x=cue?.look==="paper" ? .24 : (talking?Math.sin(time*3+phase)*.018:Math.sin(time*.55+phase)*.008);
    const amp=talking?.068:.018;
    actor.leftArm.rotation.z=-.045-Math.sin(time*1.55+phase)*amp;
    actor.rightArm.rotation.z=.045+Math.sin(time*1.55+phase+.6)*amp;
    if(actor.name==="tomas"&&cue?.id==="13-tomas-camara"){
      actor.leftArm.rotation.x=-2.15;actor.rightArm.rotation.x=-2.15;
      actor.leftArm.rotation.z=.50;actor.rightArm.rotation.z=-.50;
    }
    if(actor.leftLeg&&actor.rightLeg){
      actor.leftLeg.rotation.x=isWalking?Math.sin(time*4.8+phase)*.25:Math.sin(time*.8+phase)*.012;
      actor.rightLeg.rotation.x=isWalking?Math.sin(time*4.8+phase+Math.PI)*.25:Math.sin(time*.8+phase+Math.PI)*.012;
    }
    actor.root.position.y=-1.92+(isWalking?Math.abs(Math.sin(time*4.8+phase))*.026:0);
  });
}
function setZonePositions(actors:Actor[],scene:"street"|"plaza",guest:Actor,walkOffset=0) {
  const positions:Record<string,[number,number]>=scene==="street"?{
    bruno:[-3.8,3.0],martina:[-2.1,3.15],tomas:[5.9,.45],valentina:[0.0,3.15],ernesto:[3.7,3.0],mora:[-5.5,3.05],
  }:{
    bruno:[-1.15,-7.05],martina:[-4.55,-5.45],tomas:[4.75,1.2],valentina:[-4.05,-8.5],ernesto:[4.1,-8.45],mora:[0,-9.65],
  };
  for(const actor of actors){
    const p=positions[actor.name]??[actor.x,actor.z],x=p[0]+(scene==="street"?walkOffset:0);
    actor.root.position.set(x,-1.92,p[1]);actor.x=x;actor.z=p[1];
    actor.root.rotation.y=actor.name==="tomas"&&scene==="plaza"?Math.PI:0;
  }
  guest.root.position.set(scene==="plaza"?16:16,-1.92,-7.05);guest.x=16;guest.z=-7.05;guest.root.rotation.y=0;
}
function frameCamera(camera:THREE.PerspectiveCamera,shot:string,actor:Actor|undefined,guest:Actor,scene:"street"|"plaza") {
  const plaza=scene==="plaza";
  if(shot==="city-wide"){
    camera.position.set(0,9.2,30);camera.lookAt(0,1,-17);camera.fov=67;
  }else if(shot==="street-wide"){
    camera.position.set(0,7.0,24);camera.lookAt(0,.2,-9);camera.fov=70;
  }else if(shot==="walk"){
    camera.position.set(0,5.4,20);camera.lookAt(0,.6,-6);camera.fov=70;
  }else if(shot==="plaza-wide"||plaza&&shot==="wide"){
    camera.position.set(0,12.5,36);camera.lookAt(0,-.05,-21);camera.fov=69;
  }else if(shot==="plaza-group"||shot==="crowd"){
    camera.position.set(0,7.1,25);camera.lookAt(0,-.10,-10.2);camera.fov=64;
  }else if(shot==="camera-setup"){
    camera.position.set(-5.8,6.6,16);camera.lookAt(3.8,.8,-4.8);camera.fov=60;
  }else if(shot==="table"){
    camera.position.set(0,4.7,11.8);camera.lookAt(0,.05,-6.1);camera.fov=56;
  }else{
    const target=actor??guest;
    camera.position.set(target.x+1.0,2.3,target.z+6.7);
    camera.lookAt(target.x,1.23,target.z);
    camera.fov=38;
  }
  camera.updateProjectionMatrix();
}
function drawSubtitles(ctx:CanvasRenderingContext2D,pkg:StreetPackage,time:number) {
  const cue=pkg.dialogue.find(item=>time>=item.start&&time<=item.end);if(!cue)return;
  const scale=pkg.width/720,labels:Record<StreetSpeaker,string>={bruno:"BRUNO",martina:"MARTINA",tomas:"TOMÁS",valentina:"VALENTINA",ernesto:"ERNESTO",mora:"MORA",vecina:"VECINA"};
  const maxWidth=pkg.width*.87;
  let font=27*scale,lines:string[]=[];
  const wrap=()=>{
    ctx.font="900 "+Math.round(font)+"px Arial";
    const result:string[]=[];let line="";
    for(const word of cue.text.split(/\s+/)){
      const candidate=line?line+" "+word:word;
      if(ctx.measureText(candidate).width>maxWidth&&line){result.push(line);line=word;}else line=candidate;
    }
    if(line)result.push(line);
    return result;
  };
  lines=wrap();
  while(lines.length>3&&font>19*scale){font-=1*scale;lines=wrap();}
  const visible=lines.slice(0,3),nameY=pkg.height*.872,firstY=pkg.height*.907,lineH=29*scale;
  ctx.save();ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.fillStyle="rgba(4,12,15,.82)";ctx.fillRect(pkg.width*.045,pkg.height*.858,pkg.width*.91,pkg.height*.132);
  ctx.fillStyle="#e4d39b";ctx.font="900 "+Math.round(16*scale)+"px Arial";ctx.fillText(labels[cue.speaker],pkg.width/2,nameY);
  ctx.fillStyle="#fffaf0";ctx.font="900 "+Math.round(font)+"px Arial";ctx.lineWidth=5*scale;ctx.strokeStyle="rgba(0,0,0,.82)";
  visible.forEach((value,i)=>{ctx.strokeText(value,pkg.width/2,firstY+i*lineH);ctx.fillText(value,pkg.width/2,firstY+i*lineH);});
  ctx.restore();
}
function drawBranding(ctx:CanvasRenderingContext2D,pkg:StreetPackage,time:number) {
  const scale=pkg.width/720;
  if(time>=.18&&time<3.55){
    const alpha=Math.max(0,Math.min(1,(time-.18)/.25,(3.55-time)/.3));ctx.save();ctx.globalAlpha=alpha;
    const x=pkg.width*.075,y=pkg.height*.30,w=pkg.width*.85,h=pkg.height*.34;
    ctx.fillStyle="rgba(8,28,25,.84)";ctx.fillRect(x,y,w,h);ctx.strokeStyle="#dfcf9a";ctx.lineWidth=2*scale;ctx.strokeRect(x,y,w,h);
    ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#e8d79f";ctx.font="900 "+Math.round(22*scale)+"px Arial";ctx.fillText("INGREDORA ORIGINALS",pkg.width/2,pkg.height*.37);
    ctx.fillStyle="#fffaf0";ctx.font="900 "+Math.round(47*scale)+"px Arial Black,Arial";ctx.fillText("ENTRE PARTIDAS",pkg.width/2,pkg.height*.47);
    ctx.fillStyle="#f1d28e";ctx.font="900 "+Math.round(25*scale)+"px Arial";ctx.fillText("CAPÍTULO 7 - INGREDORA",pkg.width/2,pkg.height*.535);ctx.fillStyle="#fffaf0";ctx.font="900 "+Math.round(28*scale)+"px Arial";ctx.fillText("SALE A LA CALLE",pkg.width/2,pkg.height*.595);
    ctx.restore();
  }
  if(time>=pkg.endCardStart){
    const alpha=Math.max(0,Math.min(1,(time-pkg.endCardStart)/.48));ctx.save();ctx.globalAlpha=alpha;
    const veil=ctx.createLinearGradient(0,0,0,pkg.height);veil.addColorStop(0,"rgba(17,35,34,.96)");veil.addColorStop(.55,"rgba(17,50,39,.99)");veil.addColorStop(1,"rgba(5,15,13,1)");
    ctx.fillStyle=veil;ctx.fillRect(0,0,pkg.width,pkg.height);
    ctx.strokeStyle="rgba(226,211,155,.82)";ctx.lineWidth=2*scale;ctx.strokeRect(pkg.width*.10,pkg.height*.20,pkg.width*.80,pkg.height*.60);
    ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#e8d79f";ctx.font="900 "+Math.round(22*scale)+"px Arial";ctx.fillText("INGREDORA ORIGINALS",pkg.width/2,pkg.height*.29);
    ctx.fillStyle="#fffaf0";ctx.font="900 "+Math.round(57*scale)+"px Arial Black,Arial";ctx.fillText("ENTRE PARTIDAS",pkg.width/2,pkg.height*.41);
    ctx.fillStyle="#f1d28e";ctx.font="900 "+Math.round(28*scale)+"px Arial";ctx.fillText("CAPÍTULO 7 - INGREDORA",pkg.width/2,pkg.height*.49);ctx.fillStyle="#fffaf0";ctx.font="900 "+Math.round(30*scale)+"px Arial";ctx.fillText("SALE A LA CALLE",pkg.width/2,pkg.height*.555);
    ctx.font="900 "+Math.round(36*scale)+"px Arial";ctx.fillText("CONTINUARÁ…",pkg.width/2,pkg.height*.65);
    ctx.restore();
  }
}
export async function renderEntrePartidasStreetToMP4(pkg:StreetPackage,onProgress:(progress:StreetProgress)=>void,signal?:AbortSignal):Promise<Blob>{
  if(pkg.schemaVersion!==1||pkg.engineVersion!=="entre-partidas-street-1.0.0"||pkg.chapterNumber!==7||pkg.chapterTitle!=="Ingredora sale a la calle")
    throw new Error("El paquete T2E7 no es compatible con este renderer.");
  if(pkg.width!==720||pkg.height!==1280||pkg.fps!==30||!pkg.dialogue.length||pkg.durationSeconds<=0)
    throw new Error("T2E7 requiere un paquete vertical válido a 30 FPS.");
  const format=new Mp4OutputFormat({fastStart:"in-memory"}),quality=new Quality({bitrate:6_600_000});
  const codec=await getFirstEncodableVideoCodec(format.getSupportedVideoCodecs(),{width:pkg.width,height:pkg.height,frameRate:pkg.fps,quality});
  if(!codec)throw new Error("Chromium no ofrece un codificador MP4 compatible.");
  const renderScale=.75,renderWidth=Math.round(pkg.width*renderScale),renderHeight=Math.round(pkg.height*renderScale);
  const renderer=new THREE.WebGLRenderer({antialias:false,alpha:false,powerPreference:"high-performance"});
  renderer.setSize(renderWidth,renderHeight,false);renderer.setPixelRatio(1);renderer.shadowMap.enabled=false;
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.10;
  const set=buildStreetSet(),camera=new THREE.PerspectiveCamera(50,pkg.width/pkg.height,.1,180),desired=new THREE.PerspectiveCamera(50,pkg.width/pkg.height,.1,180);
  const canvas=document.createElement("canvas");canvas.width=pkg.width;canvas.height=pkg.height;const ctx=canvas.getContext("2d");
  if(!ctx)throw new Error("No se pudo crear el lienzo del render T2E7.");
  const target=new BufferTarget(),output=new Output({format,target}),video=new CanvasSource(canvas,{codec,quality});output.addVideoTrack(video,{frameRate:pkg.fps});
  output.setMetadataTags({title:pkg.title,artist:"Ingredora — Entre Partidas",date:new Date(pkg.createdAt)});
  const totalFrames=Math.round(pkg.durationSeconds*pkg.fps),guestEnter=pkg.dialogue.find(c=>c.speaker==="vecina")?.start??60;
  const crowdStart=pkg.dialogue.find(c=>c.id==="35-tomas-se-junta-gente")?.start??120;
  const awardStart=pkg.dialogue.find(c=>c.id==="31-mora-entrega-gorra")?.start??130;
  let started=false,previousShot="",transitionStart=0;
  const fromPosition=new THREE.Vector3(),fromQuaternion=new THREE.Quaternion();
  let fromFov=50;
  try{
    await output.start();started=true;
    for(let frame=0;frame<totalFrames;frame++){
      if(signal?.aborted)throw new Error("Render cancelado.");
      const time=frame/pkg.fps,cue=pkg.dialogue.find(item=>time>=item.start&&time<=item.end);
      const held=cue?undefined:pkg.dialogue.reduce<StreetCue|undefined>((latest,item)=>item.end<time?item:latest,undefined);
      const active=cue??held,zone=active?.scene??"street",sceneName=zone==="plaza"?"plaza":"street";
      set.street.visible=zone==="street";set.plaza.visible=zone==="plaza";
      const streetProgress=zone==="street"?Math.max(0,Math.min(1,(time-4.45)/44.0)):0;
      const walkOffset=streetProgress*3.2;
      setZonePositions(set.actors,zone,set.guest,walkOffset);
      const guestArrivalStart=guestEnter-10.0,guestDuration=9.5;
      const guestProgress=Math.max(0,Math.min(1,(time-guestArrivalStart)/guestDuration)),guestEase=guestProgress*guestProgress*(3-2*guestProgress);
      set.guest.root.visible=zone==="plaza"&&guestProgress>0;
      if(zone==="plaza"){
        set.guest.root.position.set(THREE.MathUtils.lerp(16,1.15,guestEase),-1.92,-7.05);
        set.guest.x=set.guest.root.position.x;set.guest.z=-7.05;set.guest.root.rotation.y=-.22;
      }
      const awardCap=set.guest.head.children.find(child=>child instanceof THREE.Group&&child.name==="award-cap");
      if(awardCap)awardCap.visible=time>=awardStart;
      const walkingExtras:Actor[]=[];
      set.extras.forEach((extra,index)=>{
        const startTime=crowdStart-15.0+index*2.0,duration=18.0;
        const progress=Math.max(0,Math.min(1,(time-startTime)/duration)),ease=progress*progress*(3-2*progress);
        const targetX=extra.x,targetZ=extra.z;
        const startX=index<3?-39:index<6?39:0,startZ=index===6?-49:targetZ;
        extra.root.visible=zone==="plaza"&&progress>0;
        extra.root.position.set(THREE.MathUtils.lerp(startX,targetX,ease),-1.92,THREE.MathUtils.lerp(startZ,targetZ,ease));
        extra.root.rotation.y=index<3?Math.PI/2:index<6?-Math.PI/2:0;
        if(progress>0&&progress<1)walkingExtras.push(extra);
      });
      const animateCars=(cars:MovingCar[],track:number)=>cars.forEach(car=>{
        const travel=(time*car.speed+car.offset)%track;
        car.root.position.x=-track/2+travel;
      });
      animateCars(set.cars,176);animateCars(set.plazaCars,150);
      const walking=zone==="street"&&time>=4.45&&time<49.5;
      animateActors([...set.actors,set.guest],cue,time,actor=>actor.name==="vecina"?(zone==="plaza"&&guestProgress>0&&guestProgress<1):walking);
      animateActors(set.extras,undefined,time,actor=>walkingExtras.includes(actor));
      const subject=cue?.speaker==="vecina"?set.guest:actorByName(set.actors,cue?.speaker);
      frameCamera(desired,active?.shot??(zone==="plaza"?"plaza-group":"street-wide"),subject,set.guest,zone);
      const shotId=sceneName+"-"+(active?.shot??"wide");
      if(shotId!==previousShot||frame===0){
        fromPosition.copy(camera.position);fromQuaternion.copy(camera.quaternion);fromFov=camera.fov;
        transitionStart=time;previousShot=shotId;
      }
      const transition=Math.max(0,Math.min(1,(time-transitionStart)/.30)),ease=transition*transition*(3-2*transition);
      camera.position.lerpVectors(fromPosition,desired.position,ease);
      camera.quaternion.slerpQuaternions(fromQuaternion,desired.quaternion,ease);
      camera.fov=THREE.MathUtils.lerp(fromFov,desired.fov,ease);
      camera.updateProjectionMatrix();renderer.render(set.scene,camera);
      ctx.filter="saturate(1.42) brightness(1.045) contrast(1.055)";
      ctx.drawImage(renderer.domElement,0,0,pkg.width,pkg.height);ctx.filter="none";
      drawSubtitles(ctx,pkg,time);drawBranding(ctx,pkg,time);
      await video.add(time,1/pkg.fps);
      if(frame%8===0||frame===totalFrames-1)onProgress({frame:frame+1,totalFrames,percent:Math.round((frame+1)/totalFrames*100)});
    }
    video.close();await output.finalize();if(!target.buffer?.byteLength)throw new Error("El render terminó sin generar el MP4.");
    return new Blob([target.buffer],{type:"video/mp4"});
  }catch(error){
    if(started&&output.state!=="finalized"&&output.state!=="canceled")await output.cancel().catch(()=>undefined);
    throw error instanceof Error?error:new Error("Falló el render de T2E7.");
  }finally{
    renderer.dispose();set.scene.traverse(object=>{if(!(object instanceof THREE.Mesh))return;object.geometry.dispose();const m=object.material;if(Array.isArray(m))m.forEach(v=>v.dispose());else m.dispose();});
  }
}
