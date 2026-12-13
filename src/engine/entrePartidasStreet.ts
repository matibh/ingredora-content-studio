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
function capPatchTexture() {
  const canvas=document.createElement("canvas");canvas.width=640;canvas.height=192;
  const ctx=canvas.getContext("2d");if(!ctx)throw new Error("No se pudo crear el parche de la gorra.");
  ctx.fillStyle="#174833";ctx.fillRect(0,0,640,192);
  ctx.strokeStyle="#e6d39a";ctx.lineWidth=10;ctx.strokeRect(8,8,624,176);
  ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#fff9e9";
  ctx.font="900 86px Arial";ctx.fillText("INGREDORA",320,101);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;return texture;
}
function simpleCap(parent: THREE.Object3D, logo?: THREE.Texture) {
  const cap=new THREE.Group();cap.name="creator-cap";
  const green=mat("#245b3f",.58),dark=mat("#173c2c",.66),thread=mat("#d8c58f",.62);
  box(cap,[.76,.075,.54],dark,[0,.035,.015],false);
  const dome=new THREE.Mesh(new THREE.SphereGeometry(1,18,12,0,Math.PI*2,0,Math.PI/2),green);
  dome.scale.set(.405,.30,.335);dome.position.set(0,.17,-.035);dome.castShadow=true;cap.add(dome);
  const visor=new THREE.Mesh(new THREE.SphereGeometry(1,16,10,0,Math.PI,0,Math.PI/2),green);
  visor.scale.set(.43,.055,.31);visor.rotation.x=Math.PI;visor.position.set(0,.045,.20);cap.add(visor);
  const badgeTexture=capPatchTexture();if(logo)badgeTexture.anisotropy=Math.max(8,logo.anisotropy);
  const badge=new THREE.Mesh(new THREE.PlaneGeometry(.48,.145),new THREE.MeshBasicMaterial({map:badgeTexture,side:THREE.DoubleSide,toneMapped:false}));
  badge.position.set(0,.17,.286);cap.add(badge);
  box(cap,[.018,.22,.018],thread,[-.29,.17,.07],false);
  box(cap,[.018,.22,.018],thread,[.29,.17,.07],false);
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
function building(parent:THREE.Group,x:number,z:number,w:number,h:number,d:number,color:string,windows:THREE.Material) {
  const wall=mat(color,.92),body=box(parent,[w,h,d],wall,[x,-2+h/2,z],false);
  box(parent,[w+.22,.26,d+.22],mat("#515e62",.82),[x,-2+h+.12,z],false);
  const cols=Math.max(2,Math.floor(w/1.5)),rows=Math.max(3,Math.floor(h/2.2));
  for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
    const wx=x-w/2+(col+.5)*w/cols,wy=-2+1.25+row*(h-2.1)/rows;
    box(parent,[Math.min(.82,w/cols*.62),.82,.045],windows,[wx,wy,z+d/2+.025],false);
    if(row%2===0)box(parent,[Math.min(.92,w/cols*.72),.06,.10],mat("#c9c8bd",.74),[wx,wy-.51,z+d/2+.07],false);
  }
  return body;
}
function makeCar(parent:THREE.Group,color:string,x:number,z:number,offset:number,speed:number,direction:number):MovingCar {
  const root=new THREE.Group();parent.add(root);root.position.set(x,-1.52,z);
  const body=mat(color,.56,.12),glass=new THREE.MeshPhysicalMaterial({color:"#b8dce6",roughness:.2,metalness:.12,transparent:true,opacity:.9});
  box(root,[2.2,.72,4.1],body,[0,0,0]);box(root,[1.62,.82,2.1],body,[0,.67,-.12]);
  box(root,[1.48,.57,.06],glass,[0,.70,.96],false);box(root,[1.48,.57,.06],glass,[0,.70,-1.18],false);
  for(const side of [-1,1]){
    box(root,[.06,.5,1.0],glass,[side*.82,.69,-.12],false);
    for(const zz of [-1.32,1.32]){
      const wheel=cyl(root,.37,.37,.19,mat("#232629",.72),[side*1.02,-.30,zz],16);wheel.rotation.z=Math.PI/2;
      cyl(root,.17,.17,.205,mat("#aab5b5",.44,.6),[side*1.03,-.30,zz],12).rotation.z=Math.PI/2;
    }
  }
  box(root,[.62,.16,.045],mat("#fff0b3",.4),[-.66,.06,2.07],false);box(root,[.62,.16,.045],mat("#fff0b3",.4),[.66,.06,2.07],false);
  return {root,offset,speed,direction,lane:z};
}
function makeStreetWorld(street:THREE.Group) {
  const asphalt=mat("#343b40",.96),sidewalk=mat("#cec7b9",.94),line=mat("#f5edcf",.82),window=mat("#8dc1d2",.28,.18);
  const curb=mat("#8d8980",.9),tile=mat("#b4aa98",.94);
  box(street,[76,.16,66],mat("#b7b4a9",.98),[0,-2.20,-7],false);
  // The cast stays on the near sidewalk. The road is a horizontal band behind them.
  box(street,[72,.16,10],sidewalk,[0,-2.12,3.0],false);
  box(street,[72,.14,4],tile,[0,-2.12,-18.2],false);
  box(street,[72,.12,14],asphalt,[0,-2.08,-9.1],false);
  box(street,[72,.22,.28],curb,[0,-2.00,-2.0],false);
  box(street,[72,.22,.28],curb,[0,-2.00,-16.2],false);
  // Dashed lane markings run left-to-right in the picture, parallel with the traffic.
  for(let x=-33;x<=33;x+=6.2)box(street,[3.4,.025,.13],line,[x,-1.99,-9.1],false);
  box(street,[72,.025,.12],line,[0,-1.99,-3.4],false);
  box(street,[72,.025,.12],line,[0,-1.99,-14.8],false);
  // A pedestrian crossing is perpendicular to the horizontal road at the plaza corner.
  for(let z=-15.5;z<=-3;z+=1.35)box(street,[.68,.03,.82],line,[27,-1.985,z],false);
  const colors=["#b9a58f","#86a8b2","#d0b36e","#c47f69","#9ba69a","#7f98b3","#cfb5a2","#8d9d9a"];
  for(let i=0;i<8;i++)building(street,-26+i*7.45,-39,6.9,17+(i%3)*5.0,7.5,colors[i],window);
  // Shop fronts, street trees and lamp posts stay on the far sidewalk, not in the road.
  for(const x of [-29,29]){
    box(street,[8.0,1.0,.22],mat("#285c4d",.75),[x,-.95,-20.0],false);
    for(let i=0;i<3;i++)box(street,[2.3,.22,.68],mat(["#e2a45e","#477f91","#bd6b58"][i],.66),[x+(i-1)*2.4,-.1,-19.6],false);
  }
  const cars:MovingCar[]=[];
  const carColors=["#d64f39","#e0b944","#4c7f99","#f0eee5","#39705b","#9a587b"];
  for(let i=0;i<6;i++){
    const lane=i%2===0?-6.2:-12.0,dir=i%2===0?1:-1;
    const car=makeCar(street,carColors[i],0,lane,i*10.4,2.25+(i%3)*.55,dir);
    car.root.rotation.y=Math.PI/2;cars.push(car);
  }
  const bus=makeCar(street,"#d7cfaa",0,-12.0,32,.88,-1);bus.root.scale.set(1.32,1.08,1.5);bus.root.rotation.y=Math.PI/2;cars.push(bus);
  return cars;
}
function makeTree(parent:THREE.Group,x:number,z:number,scale=1) {
  const trunk=mat("#76503a",.94),branch=mat("#81583d",.92),leafA=mat("#34794a",.92),leafB=mat("#4c9853",.9),leafC=mat("#70ad55",.92);
  cyl(parent,.20*scale,.34*scale,3.15*scale,trunk,[x,-.55,z],12);
  for(const side of [-1,1]){
    const limb=cyl(parent,.085*scale,.12*scale,1.55*scale,branch,[x+side*.46*scale,.55*scale,z],9);
    limb.rotation.z=side*.52;
  }
  const clusters:Array<[number,number,number,number,THREE.Material]>=[
    [0,2.02,0,1.08,leafA],[-.72,1.72,.03,.82,leafB],[.72,1.72,-.02,.84,leafC],
    [-.42,2.48,-.04,.76,leafC],[.42,2.48,.02,.80,leafB],[0,2.86,-.02,.72,leafA],
    [-.95,2.15,-.15,.55,leafC],[.94,2.16,.12,.58,leafB],
  ];
  for(const [dx,dy,dz,r,m] of clusters){
    const crown=new THREE.Mesh(new THREE.SphereGeometry(r*scale,14,12),m);
    crown.position.set(x+dx*scale,dy*scale,z+dz*scale);crown.castShadow=true;crown.receiveShadow=true;parent.add(crown);
  }
  // A little ring of low roots makes the trunk sit naturally in its planter.
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2,root=new THREE.Mesh(new THREE.ConeGeometry(.16*scale,.48*scale,8),trunk);
    root.position.set(x+Math.cos(a)*.22*scale,-1.72,z+Math.sin(a)*.22*scale);
    root.rotation.z=Math.cos(a)*.48;root.rotation.x=Math.sin(a)*.48;parent.add(root);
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
  box(parent,[4.2,.30,1.55],rim,[x,-1.90,z],false);box(parent,[3.85,.12,1.22],soil,[x,-1.68,z],false);
  for(let i=0;i<9;i++){
    const px=x-1.65+(i%5)*.82,pz=z+(i%2?-.28:.28);
    cyl(parent,.035,.045,.48,green,[px,-1.40,pz],7);
    const bloom=new THREE.Mesh(new THREE.SphereGeometry(.20,9,8),mat(["#e6a0a0","#f2d26f","#c2a2df"][i%3],.82));
    bloom.position.set(px,-1.15,pz);parent.add(bloom);
  }
}
function createPlazaCamera(plaza:THREE.Group) {
  const rig=new THREE.Group();rig.name="tomas-tripod-camera";rig.position.set(4.75,-1.92,-1.10);rig.rotation.y=-.94;plaza.add(rig);
  const metal=mat("#30383d",.52,.35),body=mat("#20282c",.48,.32),rubber=mat("#111719",.7),glass=mat("#6fa8bc",.22,.4);
  cyl(rig,.055,.075,1.95,metal,[0,1.48,0],10);
  for(const [x,z,rz,rx] of [[-.52,.38,-.27,.12],[.52,.38,.27,.12],[0,-.62,0,-.35]] as Array<[number,number,number,number]>){
    const leg=cyl(rig,.035,.065,2.55,metal,[x*.54,1.03,z*.50],9);leg.rotation.z=rz;leg.rotation.x=rx;
    cyl(rig,.055,.07,.12,rubber,[x,.02,z],8);
  }
  // Camera body and lens sit at eye height; the lens points over the game table.
  box(rig,[.98,.60,.82],body,[0,2.95,0],false);
  box(rig,[.40,.30,.05],glass,[0,3.06,.43],false);
  cyl(rig,.30,.36,.58,metal,[0,2.95,-.60],18).rotation.x=-Math.PI/2;
  cyl(rig,.25,.28,.08,glass,[0,2.95,-.93],18).rotation.x=-Math.PI/2;
  cyl(rig,.39,.39,.08,rubber,[0,2.95,-.53],18).rotation.x=-Math.PI/2;
  box(rig,[.12,.52,.12],metal,[.58,2.86,.08],false);
  return rig;
}
function makePlazaWorld(plaza:THREE.Group,logo:THREE.Texture) {
  const grass=mat("#609456",.98),path=mat("#d7cfb9",.92),edge=mat("#b9ad92",.92),wood=mat("#93694b",.8),metal=mat("#37494a",.68,.2);
  // A broad city park foreground; a separate cross street clearly divides it from the buildings.
  box(plaza,[62,.12,58],grass,[0,-2.15,-3.0],false);
  box(plaza,[10,.06,56],path,[0,-2.06,-3.0],false);
  box(plaza,[54,.06,6],path,[0,-2.05,-3.0],false);
  for(let i=0;i<18;i++)box(plaza,[.62,.025,.62],mat("#c2b8a6",.94),[-5.0+(i%3)*.2,-1.99,18-i*2.5],false);
  box(plaza,[62,.12,12],mat("#343b40",.96),[0,-2.08,-39.0],false);
  box(plaza,[62,.20,.25],edge,[0,-2.0,-32.9],false);
  box(plaza,[62,.20,.25],edge,[0,-2.0,-45.1],false);
  const roadLine=mat("#f5edcf",.82);
  for(let x=-29;x<=29;x+=6.0)box(plaza,[3.2,.025,.13],roadLine,[x,-1.99,-39],false);
  for(let z=-44;z<=-34;z+=1.3)box(plaza,[.7,.03,.78],roadLine,[28,-1.985,z],false);
  const win=mat("#92bfca",.26,.16);
  const facades=["#9da9a0","#c5a58e","#8b9eae","#d2b66d","#b27c6d","#8a9a8c","#b6a79a"];
  for(let i=0;i<7;i++)building(plaza,-26+i*8.5,-57,7.9,18+(i%3)*4.5,7.0,facades[i],win);
  // Park trees have layered crowns and visible branches, with all trunks on the green side of the road.
  for(const [x,z,sc] of [[-20,-19,1.18],[20,-19,1.18],[-18,5,1.0],[18,5,1.0],[-12,-27,.82],[12,-27,.82]] as Array<[number,number,number]>)makeTree(plaza,x,z,sc);
  for(const [x,z] of [[-13,-13],[13,-13],[-13,9],[13,9]] as Array<[number,number]>)makeFlowerBed(plaza,x,z);
  for(const [x,z] of [[-22,-8],[22,-8],[-22,13],[22,13]] as Array<[number,number]>)makeLampPost(plaza,x,z);
  // Benches face the central paved path; extra planters make the square feel occupied.
  for(const x of [-9.3,9.3]){
    box(plaza,[3.2,.22,.78],wood,[x,-.72,-7.6],false);
    box(plaza,[3.2,.95,.18],wood,[x,-.15,-7.98],false);
    for(const dx of [-1.18,1.18])box(plaza,[.16,.72,.16],metal,[x+dx,-1.22,-7.6],false);
  }
  // Fountain with a broad stone rim and a stepped center.
  cyl(plaza,2.45,2.70,.66,edge,[0,-1.64,-21],28);
  cyl(plaza,2.06,2.18,.16,mat("#7eb8c7",.2,.2),[0,-1.22,-21],28);
  cyl(plaza,.58,.68,.82,path,[0,-.75,-21],18);
  cyl(plaza,.36,.42,.56,metal,[0,-.07,-21],16);
  // Ingredora sign is visibly carried by two uprights, like a real outdoor event banner.
  for(const x of [-3.55,3.55]){
    cyl(plaza,.10,.13,5.1,metal,[x,.54,-15.3],12);
    cyl(plaza,.18,.20,.16,edge,[x,-1.98,-15.3],12);
  }
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(7.3,2.0),new THREE.MeshBasicMaterial({map:logo,side:THREE.DoubleSide,toneMapped:false}));
  sign.position.set(0,2.62,-15.24);plaza.add(sign);
  // The game table is in the park foreground, with Bruno and the participant on the far side.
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
  const carColors=["#d64f39","#e0b944","#4c7f99","#f0eee5"];
  for(let i=0;i<4;i++){
    const car=makeCar(plaza,carColors[i],0,i%2===0?-36.0:-42.1,i*15.2,1.65+(i%2)*.38,i%2===0?1:-1);
    car.root.rotation.y=Math.PI/2;cars.push(car);
  }
  return cars;
}
function buildStreetSet() {
  const scene=new THREE.Scene();scene.background=new THREE.Color("#54b7ed");
  scene.fog=new THREE.Fog("#9bcfe9",58,135);
  const root=new THREE.Group();scene.add(root);
  const street=new THREE.Group(),plaza=new THREE.Group();root.add(street,plaza);plaza.visible=false;
  const sky=new THREE.Mesh(new THREE.PlaneGeometry(150,110),new THREE.MeshBasicMaterial({color:"#56bdf4",side:THREE.DoubleSide}));
  sky.position.set(0,25,-68);root.add(sky);
  const sun=new THREE.DirectionalLight(0xffe1a0,3.75);sun.position.set(-15,28,18);root.add(sun);
  const fill=new THREE.DirectionalLight(0xd5f0ff,1.25);fill.position.set(18,15,-22);root.add(fill);
  const ambient=new THREE.HemisphereLight(0xeaf8ff,0x66724e,2.15);root.add(ambient);
  const key=new THREE.PointLight(0xffd28e,10,52,1.7);key.position.set(-4,12,8);root.add(key);
  const logo=logoTexture();
  const cars=makeStreetWorld(street);
  const plazaCars=makePlazaWorld(plaza,logo);
  const actors:Actor[]=[];
  const names:DinnerSpeaker[]=["bruno","martina","tomas","valentina","ernesto"];
  const startPositions:Array<[number,number]>=[[-3.8,3.0],[-2.1,3.15],[1.9,3.0],[0.0,3.15],[3.7,3.0]];
  names.forEach((name,i)=>{const actor=dinerActor(name,startPositions[i][0],startPositions[i][1],logo);root.add(actor.root);actors.push(actor);});
  const mora=createMora(-5.5,3.05);mora.root.scale.setScalar(.74);simpleCap(mora.head,logo);root.add(mora.root);actors.push(mora);
  const guest=createVecina(12,-1.0);guest.root.scale.setScalar(.78);root.add(guest.root);guest.root.visible=false;
  const extras:Actor[]=[];
  const crowdPositions:Array<[number,number]>=[[-7.5,-2.8],[-6.5,-9.7],[-5.8,-13.0],[7.5,-2.8],[6.5,-9.7],[5.8,-13.0],[0,-15.0]];
  crowdPositions.forEach(([x,z],i)=>{const extra=createExtra(i,x,z);extra.root.scale.setScalar(.72);extra.root.visible=false;root.add(extra.root);extras.push(extra);});
  return {scene,root,street,plaza,actors,guest,extras,cars,plazaCars,logo};
}
function actorByName(actors:Actor[],name:string|undefined):Actor|undefined {
  if(!name)return undefined;
  return name==="vecina" ? undefined : actors.find(actor=>actor.name===name);
}
function animateActors(actors:Actor[],cue:StreetCue|undefined,time:number,walking:boolean|((actor:Actor)=>boolean)) {
  actors.forEach((actor,index)=>{
    const isWalking=typeof walking==="function"?walking(actor):walking;
    const talking=actor.name===cue?.speaker;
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
      actor.leftLeg.rotation.x=isWalking?Math.sin(time*7+phase)*.34:Math.sin(time*.8+phase)*.012;
      actor.rightLeg.rotation.x=isWalking?Math.sin(time*7+phase+Math.PI)*.34:Math.sin(time*.8+phase+Math.PI)*.012;
    }
    actor.root.position.y=-1.92+(isWalking?Math.abs(Math.sin(time*7+phase))*.045:0);
  });
}
function setZonePositions(actors:Actor[],scene:"street"|"plaza",guest:Actor,walkOffset=0) {
  const positions:Record<string,[number,number]>=scene==="street"?{
    bruno:[-3.8,3.0],martina:[-2.1,3.15],tomas:[5.9,.45],valentina:[0.0,3.15],ernesto:[3.7,3.0],mora:[-5.5,3.05],
  }:{
    bruno:[-1.15,-7.05],martina:[-4.55,-5.45],tomas:[4.75,-.40],valentina:[-4.05,-8.5],ernesto:[4.1,-8.45],mora:[0,-9.65],
  };
  for(const actor of actors){
    const p=positions[actor.name]??[actor.x,actor.z],x=p[0]+(scene==="street"?walkOffset:0);
    actor.root.position.set(x,-1.92,p[1]);actor.x=x;actor.z=p[1];
    actor.root.rotation.y=actor.name==="tomas"&&scene==="plaza"?Math.PI:0;
  }
  if(scene==="plaza"){
    guest.root.position.set(12,-1.92,-1.0);guest.x=12;guest.z=-1.0;
  }else{
    guest.root.position.set(12,-1.92,-8.0);guest.x=12;guest.z=-8.0;
  }
  guest.root.rotation.y=0;
}
function frameCamera(camera:THREE.PerspectiveCamera,shot:string,actor:Actor|undefined,guest:Actor,scene:"street"|"plaza") {
  const plaza=scene==="plaza";
  if(shot==="city-wide"){
    camera.position.set(0,8.5,27);camera.lookAt(0,.9,-10);camera.fov=68;
  }else if(shot==="street-wide"){
    camera.position.set(0,6.6,23);camera.lookAt(0,.2,-7.5);camera.fov=70;
  }else if(shot==="walk"){
    camera.position.set(0,5.2,20);camera.lookAt(0,.6,-5.5);camera.fov=70;
  }else if(shot==="plaza-wide"||plaza&&shot==="wide"){
    camera.position.set(0,9.0,24);camera.lookAt(0,.3,-13);camera.fov=62;
  }else if(shot==="plaza-group"||shot==="crowd"){
    camera.position.set(0,6.1,21);camera.lookAt(0,.15,-6.1);camera.fov=63;
  }else if(shot==="camera-setup"){
    camera.position.set(-6.0,6.1,12.0);camera.lookAt(3.8,.55,-4.9);camera.fov=59;
  }else if(shot==="table"){
    camera.position.set(0,5.2,12.0);camera.lookAt(0,.0,-6.2);camera.fov=60;
  }else{
    const target=actor??guest;
    camera.position.set(target.x+1.05,2.25,target.z+6.9);
    camera.lookAt(target.x,1.20,target.z);
    camera.fov=39;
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
    ctx.fillStyle="#f1d28e";ctx.font="900 "+Math.round(28*scale)+"px Arial";ctx.fillText("CAPÍTULO 7 · INGREDORA SALE A LA CALLE",pkg.width/2,pkg.height*.56);
    ctx.restore();
  }
  if(time>=pkg.endCardStart){
    const alpha=Math.max(0,Math.min(1,(time-pkg.endCardStart)/.48));ctx.save();ctx.globalAlpha=alpha;
    const veil=ctx.createLinearGradient(0,0,0,pkg.height);veil.addColorStop(0,"rgba(17,35,34,.96)");veil.addColorStop(.55,"rgba(17,50,39,.99)");veil.addColorStop(1,"rgba(5,15,13,1)");
    ctx.fillStyle=veil;ctx.fillRect(0,0,pkg.width,pkg.height);
    ctx.strokeStyle="rgba(226,211,155,.82)";ctx.lineWidth=2*scale;ctx.strokeRect(pkg.width*.10,pkg.height*.20,pkg.width*.80,pkg.height*.60);
    ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#e8d79f";ctx.font="900 "+Math.round(22*scale)+"px Arial";ctx.fillText("INGREDORA ORIGINALS",pkg.width/2,pkg.height*.29);
    ctx.fillStyle="#fffaf0";ctx.font="900 "+Math.round(57*scale)+"px Arial Black,Arial";ctx.fillText("ENTRE PARTIDAS",pkg.width/2,pkg.height*.41);
    ctx.fillStyle="#f1d28e";ctx.font="900 "+Math.round(25*scale)+"px Arial";ctx.fillText("CAPÍTULO 7 · INGREDORA SALE A LA CALLE",pkg.width/2,pkg.height*.52);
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
  let started=false,previousShot="";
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
      const guestArrivalStart=guestEnter-5.0,guestProgress=Math.max(0,Math.min(1,(time-guestArrivalStart)/4.5));
      const guestEase=guestProgress*guestProgress*(3-2*guestProgress);
      set.guest.root.visible=zone==="plaza"&&guestProgress>0;
      if(zone==="plaza"){
        set.guest.root.position.set(THREE.MathUtils.lerp(12,1.15,guestEase),-1.92,THREE.MathUtils.lerp(-1.0,-7.05,guestEase));
        set.guest.x=set.guest.root.position.x;set.guest.z=set.guest.root.position.z;
      }
      const awardCap=set.guest.head.children.find(child=>child instanceof THREE.Group&&child.name==="award-cap");
      if(awardCap)awardCap.visible=time>=awardStart;
      const walkingExtras:Actor[]=[];
      set.extras.forEach((extra,index)=>{
        const startTime=crowdStart-5.0+index*.58,duration=4.6;
        const progress=Math.max(0,Math.min(1,(time-startTime)/duration)),ease=progress*progress*(3-2*progress);
        const targetX=extra.x,targetZ=extra.z,startX=index%2===0?-17:17,startZ=targetZ+3.8;
        extra.root.visible=zone==="plaza"&&progress>0;
        extra.root.position.set(THREE.MathUtils.lerp(startX,targetX,ease),-1.92,THREE.MathUtils.lerp(startZ,targetZ,ease));
        extra.root.rotation.y=0;
        if(progress>0&&progress<1)walkingExtras.push(extra);
      });
      const animateCars=(cars:MovingCar[])=>cars.forEach(car=>{
        const travel=(time*car.speed+car.offset)%68;
        car.root.position.x=car.direction>0?-34+travel:34-travel;
      });
      animateCars(set.cars);animateCars(set.plazaCars);
      const walking=zone==="street"&&time>=4.45&&time<49.5;
      animateActors([...set.actors,set.guest],cue,time,actor=>actor.name==="vecina"?(zone==="plaza"&&guestProgress>0&&guestProgress<1):walking);
      animateActors(set.extras,undefined,time,actor=>walkingExtras.includes(actor));
      const subject=cue?.speaker==="vecina"?set.guest:actorByName(set.actors,cue?.speaker);
      frameCamera(desired,active?.shot??(zone==="plaza"?"plaza-group":"street-wide"),subject,set.guest,zone);
      const shotId=sceneName+"-"+(active?.shot??"wide");
      // Speaker-to-speaker changes are direct hard cuts; there is no zoom-out or interpolated reset.
      if(shotId!==previousShot||frame===0){camera.position.copy(desired.position);camera.quaternion.copy(desired.quaternion);camera.fov=desired.fov;previousShot=shotId;}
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
