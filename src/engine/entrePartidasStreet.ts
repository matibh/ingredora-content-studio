import * as THREE from "three";
import {
  BufferTarget, CanvasSource, Output, Quality, Mp4OutputFormat, getFirstEncodableVideoCodec,
} from "mediabunny";
import { createDiner, type DinnerSpeaker } from "./entrePartidasDinner";

export type StreetSpeaker = DinnerSpeaker | "mora" | "vecina";
export type StreetCue = {
  id: string; speaker: StreetSpeaker; text: string; start: number; end: number;
  scene: "street" | "plaza"; shot: string; look?: StreetSpeaker; laugh?: boolean;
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
function simpleCap(parent: THREE.Object3D, logo?: THREE.Texture) {
  const cap=new THREE.Group();
  box(cap,[.70,.25,.62],mat("#24513d",.72),[0,.10,0]);
  box(cap,[.78,.07,.36],mat("#163a2b",.74),[0,.01,.22]);
  if(logo){
    const patch=new THREE.Mesh(new THREE.PlaneGeometry(.40,.13),new THREE.MeshBasicMaterial({map:logo,side:THREE.DoubleSide,toneMapped:false}));
    patch.position.set(0,.12,.322);cap.add(patch);
  }
  cap.position.set(0,.47,-.02);
  parent.add(cap);return cap;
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
  const skin=mat("#d6a18a"),hair=mat("#c8cbc8",.98),jacket=mat("#c36f50"),skirt=mat("#4c665c"),shoe=mat("#36363a"),dark=mat("#2b2927"),ivory=mat("#fff8ec");
  box(root,[.94,1.25,.58],jacket,[0,2.02,-.02]);box(root,[.96,.48,.62],skirt,[0,1.28,.02]);
  for(const side of [-1,1]){box(root,[.44,.72,.40],skin,[side*.24,.70,.02]);box(root,[.44,.58,.35],skin,[side*.24,.25,.04]);box(root,[.46,.18,.48],shoe,[side*.24,-.08,.16]);}
  const head=new THREE.Group();head.position.set(0,3.00,.02);root.add(head);
  box(head,[.82,.86,.72],skin,[0,0,0]);
  box(head,[.92,.58,.78],hair,[0,.34,-.15]);
  for(const side of [-1,1]){box(head,[.22,.48,.64],hair,[side*.39,-.12,-.07]);box(head,[.14,.09,.025],ivory,[side*.18,.03,.373],false);box(head,[.05,.07,.02],dark,[side*.18,.025,.39],false);box(head,[.16,.035,.025],hair,[side*.18,.15,.37],false);}
  // Small rectangular glasses and a soft smile give the participant a clear, friendly silhouette.
  for(const side of [-1,1])box(head,[.20,.15,.035],mat("#454c4b",.46,.2),[side*.18,.02,.405],false);
  const mouth=box(head,[.22,.06,.035],mat("#984f4a"),[0,-.25,.38],false);
  const makeArm=(side:number)=>{const p=new THREE.Group();p.position.set(side*.58,2.42,.02);root.add(p);box(p,[.22,.48,.22],skin,[side*.02,-.2,.03]);box(p,[.20,.46,.20],skin,[side*.03,-.64,.075]);box(p,[.19,.16,.19],skin,[side*.03,-.91,.10]);return p;};
  const actor:Actor={name:"vecina",root,head,mouth,leftArm:makeArm(-1),rightArm:makeArm(1),x,z};
  const cap=simpleCap(head);cap.visible=false;return actor;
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
  for(const side of [-1,1]){box(root,[.40,.72,.38],pants,[side*.21,.68,.02]);box(root,[.40,.54,.32],pants,[side*.21,.25,.04]);box(root,[.42,.17,.45],shoe,[side*.21,-.08,.15]);}
  const head=new THREE.Group();head.position.set(0,2.95,.02);root.add(head);
  box(head,[.76,.82,.68],skin,[0,0,0]);box(head,[.84,.55,.72],hair,[0,.34,-.14]);
  for(const side of [-1,1]){box(head,[.12,.08,.02],mat("#fff7e9"),[side*.16,.02,.355],false);box(head,[.05,.07,.02],mat("#252321"),[side*.16,.02,.375],false);}
  const mouth=box(head,[.19,.055,.025],mat("#924d4d"),[0,-.22,.36],false);
  const makeArm=(side:number)=>{const p=new THREE.Group();p.position.set(side*.49,2.4,.02);root.add(p);box(p,[.19,.46,.20],skin,[0,-.20,.03]);box(p,[.18,.42,.18],skin,[0,-.62,.06]);return p;};
  return {name:"extra-"+index,root,head,mouth,leftArm:makeArm(-1),rightArm:makeArm(1),x,z};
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
  const asphalt=mat("#343c41",.96),sidewalk=mat("#c8c0ad",.95),line=mat("#eee5c8",.84),window=mat("#8dc1d2",.28,.18);
  box(street,[48,.12,78],sidewalk,[0,-2.15,-22],false);
  box(street,[18,.08,72],asphalt,[0,-2.04,-22],false);
  // Broad avenue, long lane separators and a full pedestrian crossing.
  for(const x of [-4.5,0,4.5])for(let z=-53;z<5;z+=8)box(street,[.12,.025,3.1],line,[x,-1.985,z],false);
  for(let x=-8.5;x<=8.5;x+=1.2)box(street,[.62,.035,1.0],line,[x,-1.975,-5.2],false);
  box(street,[.16,.12,72],mat("#7b7770"),[-9.4,-2.06,-22],false);
  box(street,[.16,.12,72],mat("#7b7770"),[9.4,-2.06,-22],false);
  const colors=["#b9a58f","#86a8b2","#d0b36e","#c47f69","#9ba69a","#7f98b3","#cfb5a2","#8d9d9a"];
  for(let i=0;i<8;i++)building(street,-24+i*6.9,-56,6.35,16+(i%3)*5.2,5.8,colors[i],window);
  for(let i=0;i<4;i++){
    building(street,-15,-13-i*12,8,15+(i%2)*5,9,colors[(i+2)%colors.length],window);
    building(street,15,-12-i*12,8,18+(i%2)*4,9,colors[(i+4)%colors.length],window);
  }
  // Ground-floor storefronts and awnings add a believable busy urban scale.
  for(const x of [-15,15]){
    const side=x<0?-1:1;
    box(street,[7.6,1.1,.22],mat("#285c4d",.75),[x,-.95,-8.2],false);
    for(let i=0;i<3;i++)box(street,[2.2,.22,.75],mat(["#e2a45e","#477f91","#bd6b58"][i],.66),[x+(i-1)*2.3,-.1,-7.8],false);
    for(let i=0;i<5;i++)cyl(street,.42,.42,1.0,mat("#526f52"),[x+side*.3,-1.1,-2.5-i*5],10);
  }
  const cars:MovingCar[]=[];
  const carColors=["#d64f39","#e0b944","#4c7f99","#f0eee5","#39705b","#9a587b"];
  for(let i=0;i<6;i++)cars.push(makeCar(street,carColors[i],0,-10-i*6.8,i*8.1,2.2+(i%3)*.65,i%2?1:-1));
  // A city bus is visible behind the team during the opening walk.
  const bus=makeCar(street,"#d7cfaa",0,-28,24,.95,1);bus.root.scale.set(1.36,1.12,1.55);cars.push(bus);
  return cars;
}
function makeTree(parent:THREE.Group,x:number,z:number,scale=1) {
  const trunk=mat("#765039",.92),leaf1=mat("#408253",.9),leaf2=mat("#5c9b55",.92);
  cyl(parent,.30*scale,.42*scale,3.0*scale,trunk,[x,-.5,z],10);
  box(parent,[2.2*scale,2.0*scale,2.0*scale],leaf1,[x,1.85*scale,z],false);
  const canopy=new THREE.Mesh(new THREE.SphereGeometry(1.3*scale,12,10),leaf2);canopy.position.set(x+.58*scale,2.05*scale,z+.12*scale);parent.add(canopy);
}
function makePlazaWorld(plaza:THREE.Group,logo:THREE.Texture) {
  const grass=mat("#62945a",.96),path=mat("#d7cfb9",.92),edge=mat("#b9ad92",.92),wood=mat("#93694b",.8),metal=mat("#37494a",.68,.2);
  box(plaza,[52,.12,60],grass,[0,-2.15,-7],false);
  box(plaza,[9,.06,52],path,[0,-2.06,-8],false);
  box(plaza,[42,.06,7],path,[0,-2.05,-8],false);
  box(plaza,[6,.05,24],edge,[0,-2.0,-8],false);
  for(const x of [-19,19])box(plaza,[.22,.18,54],edge,[x,-2.0,-8],false);
  // Urban facades surround the park: this remains a real city plaza, not a country meadow.
  const win=mat("#92bfca",.26,.16);
  for(let i=0;i<7;i++)building(plaza,-25+i*8.3,-37,7.7,17+(i%3)*4,5.2,["#9da9a0","#c5a58e","#8b9eae","#d2b66d","#b27c6d","#8a9a8c","#b6a79a"][i],win);
  for(const [x,z,s] of [[-17,-18,1.25],[17,-18,1.2],[-14,1,.9],[14,1,1.0],[-9,-29,1.0],[9,-29,1.0]] as Array<[number,number,number]>)makeTree(plaza,x,z,s);
  // Two benches and a small fountain give the plaza a clear center.
  for(const x of [-6.3,6.3]){
    box(plaza,[2.6,.22,.72],wood,[x,-.72,-11.5],false);
    box(plaza,[2.6,.95,.18],wood,[x,-.15,-11.86],false);
    for(const dx of [-.95,.95])box(plaza,[.16,.72,.16],metal,[x+dx,-1.22,-11.5],false);
  }
  cyl(plaza,2.25,2.45,.62,edge,[0,-1.64,-20],24);
  cyl(plaza,1.85,1.95,.18,mat("#7eb8c7",.2,.2),[0,-1.22,-20],24);
  cyl(plaza,.45,.55,.78,path,[0,-.78,-20],16);
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(6.6,2.0),new THREE.MeshBasicMaterial({map:logo,side:THREE.DoubleSide,toneMapped:false}));
  sign.position.set(0,2.65,-8.9);plaza.add(sign);
  // Compact street-production table, one generic product and paper cards. Nothing blocks faces.
  box(plaza,[4.6,.22,1.3],wood,[0,-.58,-1.1],false);
  for(const x of [-1.9,1.9])box(plaza,[.16,1.48,.16],metal,[x,-1.25,-1.1],false);
  box(plaza,[1.05,.035,.72],mat("#f5f0df",.95),[-1.05,-.445,-1.1],false);
  box(plaza,[1.05,.035,.72],mat("#f5f0df",.95),[1.05,-.445,-1.1],false);
  // An unbranded, sealed snack pouch keeps the label hidden until Mora turns it around.
  const pack=mat("#e2a34e",.72),cream=mat("#f2dfb4",.82);
  box(plaza,[.78,1.0,.18],pack,[0,.0,-1.1],false);box(plaza,[.62,.24,.035],cream,[0,.04,-.995],false);
  box(plaza,[4.6,.82,.12],mat("#174c37",.72),[0,-1.14,-.39],false);
  const banner=new THREE.Mesh(new THREE.PlaneGeometry(4.35,.68),new THREE.MeshBasicMaterial({map:logo,side:THREE.DoubleSide,toneMapped:false}));
  banner.position.set(0,-1.12,-.315);plaza.add(banner);
  cyl(plaza,.12,.15,.12,metal,[-2.5,-1.92,-.9],12);
  cyl(plaza,.045,.045,1.3,metal,[-2.5,-1.22,-.9],10).rotation.z=-.12;
  cyl(plaza,.12,.12,.20,mat("#252d30",.56,.24),[-2.58,-.55,-.9],12).rotation.z=Math.PI/2;
}
function buildStreetSet() {
  const scene=new THREE.Scene();scene.background=new THREE.Color("#79b5d9");
  scene.fog=new THREE.Fog("#b7d1de",42,105);
  const root=new THREE.Group();scene.add(root);
  const street=new THREE.Group(),plaza=new THREE.Group();root.add(street,plaza);plaza.visible=false;
  const sky=new THREE.Mesh(new THREE.PlaneGeometry(130,90),new THREE.MeshBasicMaterial({color:"#7cc4ed",side:THREE.DoubleSide}));
  sky.position.set(0,22,-62);root.add(sky);
  const sun=new THREE.DirectionalLight(0xffe1b5,3.1);sun.position.set(-12,22,12);root.add(sun);
  const fill=new THREE.DirectionalLight(0xc5eaff,1.65);fill.position.set(16,13,-18);root.add(fill);
  const ambient=new THREE.HemisphereLight(0xe6f5ff,0x55604e,2.0);root.add(ambient);
  const key=new THREE.PointLight(0xffc68c,14,48,1.7);key.position.set(-2,9,8);root.add(key);
  const logo=logoTexture();
  const cars=makeStreetWorld(street);
  makePlazaWorld(plaza,logo);
  const actors:Actor[]=[];
  const names:DinnerSpeaker[]=["bruno","martina","tomas","valentina","ernesto"];
  const startPositions:Array<[number,number]>=[[-2.2,-2.1],[-1.1,-2.4],[2.2,-2.1],[1.1,-2.4],[0,-3.1]];
  names.forEach((name,i)=>{const actor=dinerActor(name,startPositions[i][0],startPositions[i][1],logo);root.add(actor.root);actors.push(actor);});
  const mora=createMora(-3.3,-3.1);mora.root.scale.setScalar(.74);simpleCap(mora.head,logo);root.add(mora.root);actors.push(mora);
  const guest=createVecina(-3.7,-2.2);guest.root.scale.setScalar(.78);root.add(guest.root);
  const extras:Actor[]=[];
  const crowdPositions:Array<[number,number]>=[[-5.8,-8.5],[-4.4,-10.4],[-2.5,-9.2],[2.5,-9.4],[4.4,-10.5],[5.8,-8.6],[.5,-12.2]];
  crowdPositions.forEach(([x,z],i)=>{const extra=createExtra(i,x,z);extra.root.scale.setScalar(.68);extra.root.visible=false;root.add(extra.root);extras.push(extra);});
  return {scene,root,street,plaza,actors,guest,extras,cars,logo};
}

function actorByName(actors:Actor[],name:string|undefined):Actor|undefined {
  if(!name)return undefined;
  return name==="vecina" ? undefined : actors.find(actor=>actor.name===name);
}
function animateActors(actors:Actor[],cue:StreetCue|undefined,time:number,walking:boolean) {
  actors.forEach((actor,index)=>{
    const talking=actor.name===cue?.speaker;
    const progress=cue?Math.max(0,Math.min(.999,(time-cue.start)/Math.max(.1,cue.end-cue.start))):0;
    const syllables=cue?.text.toLowerCase().match(/[aeiouáéíóúü]/g)?.length??2;
    actor.mouth.scale.set(1,talking?.035+Math.pow(Math.max(0,Math.sin(progress*Math.max(2,syllables)*Math.PI*2)),.8)*.40:.025,1);
    const phase=index*.73;
    actor.head.rotation.y=THREE.MathUtils.lerp(actor.head.rotation.y,cue?.look===actor.name?-.04:Math.sin(time*.35+phase)*.014,.12);
    actor.head.rotation.x=talking?Math.sin(time*3+phase)*.018:Math.sin(time*.55+phase)*.008;
    const amp=talking?.068:.018;
    actor.leftArm.rotation.z=-.045-Math.sin(time*1.55+phase)*amp;
    actor.rightArm.rotation.z=.045+Math.sin(time*1.55+phase+.6)*amp;
    if(actor.leftLeg&&actor.rightLeg){
      actor.leftLeg.rotation.x=walking?Math.sin(time*7+phase)*.28:Math.sin(time*.8+phase)*.012;
      actor.rightLeg.rotation.x=walking?Math.sin(time*7+phase+Math.PI)*.28:Math.sin(time*.8+phase+Math.PI)*.012;
    }
    actor.root.position.y=-1.92+(walking?Math.abs(Math.sin(time*7+phase))*.025:0);
  });
}
function setZonePositions(actors:Actor[],scene:"street"|"plaza",guest:Actor) {
  const positions:Record<string,[number,number]>=scene==="street"?{
    bruno:[-2.25,-2.8],martina:[-1.12,-3.0],tomas:[2.25,-2.8],valentina:[1.12,-3.0],ernesto:[0,-3.75],mora:[-3.35,-3.7],
  }:{
    bruno:[-2.45,-4.0],martina:[-1.25,-4.25],tomas:[2.25,-4.0],valentina:[-.05,-4.25],ernesto:[3.45,-4.55],mora:[-3.65,-4.55],
  };
  for(const actor of actors){
    const p=positions[actor.name]??[actor.x,actor.z];actor.root.position.x=p[0];actor.root.position.z=p[1];actor.x=p[0];actor.z=p[1];
    actor.root.rotation.y=0;
  }
  guest.root.position.set(scene==="plaza"?-3.75:4.3,-1.92,scene==="plaza"?-2.8:-8.0);
  guest.x=scene==="plaza"?-3.75:4.3;guest.z=scene==="plaza"?-2.8:-8.0;
  guest.root.rotation.y=0;
}
function frameCamera(camera:THREE.PerspectiveCamera,shot:string,actor:Actor|undefined,guest:Actor,scene:"street"|"plaza") {
  const plaza=scene==="plaza";
  if(plaza&&shot==="wide"){camera.position.set(0,7.2,23);camera.lookAt(0,1.0,-10);camera.fov=61;
  }else if(shot==="city-wide"){
    camera.position.set(0,7.2,23);camera.lookAt(0,7.0,-30);camera.fov=57;
  }else if(shot==="street-wide"){
    camera.position.set(0,6.2,17);camera.lookAt(0,3.6,-23);camera.fov=62;
  }else if(shot==="walk"){
    camera.position.set(0,4.2,14);camera.lookAt(0,1.2,-4);camera.fov=68;
  }else if(shot==="plaza-wide"){
    camera.position.set(0,7.2,23);camera.lookAt(0,1.0,-10);camera.fov=61;
  }else if(shot==="plaza-group"||shot==="crowd"){
    camera.position.set(0,4.9,15.6);camera.lookAt(0,1.05,-4.8);camera.fov=56;
  }else if(shot==="table"){
    camera.position.set(0,3.8,10.5);camera.lookAt(0,.5,-1.4);camera.fov=48;
  }else{
    const target=shot==="winner"?guest:(actor??guest);
    const z=target.z;
    const x=target.x;
    camera.position.set(x+1.05,2.05,z+6.5);
    camera.lookAt(x,1.20,z);
    camera.fov=37;
    if(shot==="winner"){camera.position.set(x+.2,2.0,z+7.2);camera.lookAt(x,1.4,z);camera.fov=35;}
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
      setZonePositions(set.actors,zone,set.guest);
      set.guest.root.visible=zone==="plaza"&&time>=guestEnter-1.25;
      const awardCap=set.guest.head.children.find(child=>child instanceof THREE.Group);
      if(awardCap)awardCap.visible=time>=awardStart;
      set.extras.forEach((extra,index)=>{extra.root.visible=zone==="plaza"&&time>=crowdStart+index*1.65;});
      set.cars.forEach(car=>{
        const travel=(time*car.speed+car.offset)%58;
        car.root.position.x=car.direction>0?-29+travel:29-travel;
      });
      const walking=time>=13.2&&time<20.0&&zone==="street";
      animateActors([...set.actors,set.guest,...set.extras],cue,time,walking);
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
