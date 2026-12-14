import * as THREE from "three";
import {
  BufferTarget, CanvasSource, Output, Quality, Mp4OutputFormat, getFirstEncodableVideoCodec,
} from "mediabunny";
import { createDiner, type DinnerSpeaker, type DinerRig } from "./entrePartidasDinner";

export type ChampionshipSpeaker = DinnerSpeaker | "mora" | "creator";
export type ChampionshipZone = "exterior" | "lobby" | "boardroom";
export type ChampionshipCue = {
  id: string; speaker: ChampionshipSpeaker; text: string; start: number; end: number;
  zone: ChampionshipZone; shot: string; look?: ChampionshipSpeaker | "group"; laugh?: boolean;
};
export type ChampionshipPackage = {
  schemaVersion: 1; engineVersion: "entre-partidas-championship-1.0.0";
  id: string; title: string; chapterNumber: 8; chapterTitle: "Ingredora Creators Championship";
  outputFileName: string; createdAt: string; fps: number; width: number; height: number;
  durationSeconds: number; endCardStart: number; revealAt: number; dialogue: ChampionshipCue[];
};
export type ChampionshipProgress = { frame: number; totalFrames: number; percent: number };

type ExtraRig = {
  name: "mora" | "creator"; root: THREE.Group; head: THREE.Group; mouth: THREE.Mesh;
  leftArm: THREE.Group; rightArm: THREE.Group; leftLeg: THREE.Group; rightLeg: THREE.Group;
  x: number; z: number;
};
type CastRig = DinerRig | ExtraRig;
type OfficeSet = {
  scene: THREE.Scene; exterior: THREE.Group; lobby: THREE.Group; boardroom: THREE.Group;
  actors: CastRig[]; creator: ExtraRig; screen: THREE.Mesh; revealLight: THREE.PointLight;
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
function makeLogoTexture(){return textTexture(["INGREDORA"],{width:1000,height:260,fontSize:160,accent:"#d8bd7b"});}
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
  const arm=(side:number)=>{const p=new THREE.Group();p.position.set(side*.54,2.52,.02);root.add(p);box(p,[.22,.48,.22],skin,[side*.02,-.20,.03]);box(p,[.19,.46,.20],skin,[side*.03,-.64,.075]);box(p,[.19,.16,.19],skin,[side*.03,-.91,.10]);return p;};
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
  const arm=(side:number)=>{const p=new THREE.Group();p.position.set(side*.59,2.50,.02);root.add(p);
    box(p,[.34,.60,.36],shirt,[side*.02,-.06,.02]);box(p,[.22,.46,.24],skin,[side*.025,-.52,.04]);box(p,[.20,.16,.20],skin,[side*.025,-.78,.08]);return p;};
  root.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=false;o.receiveShadow=false;}});
  return {name:"creator",root,head,mouth,leftArm:arm(-1),rightArm:arm(1),leftLeg:legs[0],rightLeg:legs[1],x,z};
}
function createOfficeSet():OfficeSet{
  const scene=new THREE.Scene();scene.background=new THREE.Color("#a5d5ed");scene.fog=new THREE.Fog("#d7edf4",92,190);
  const exterior=new THREE.Group(),lobby=new THREE.Group(),boardroom=new THREE.Group();scene.add(exterior,lobby,boardroom);
  const daylight=new THREE.DirectionalLight(0xffe5bf,3.1);daylight.position.set(-14,24,18);scene.add(daylight);
  const fill=new THREE.DirectionalLight(0xc8eaff,1.9);fill.position.set(16,13,-18);scene.add(fill);
  scene.add(new THREE.HemisphereLight(0xeaf8ff,0x75816b,2.2));

  const concrete=mat("#d6d8cf",.95),white=mat("#f0eee3",.9),dark=mat("#263b3c",.82);
  const green=mat("#17613f",.88),gold=mat("#d7b76e",.78),wood=mat("#a97850",.9);
  const glass=new THREE.MeshStandardMaterial({color:"#a8d8e8",roughness:.28,metalness:.02,transparent:true,opacity:.72,flatShading:true});
  const logo=makeLogoTexture();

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

  // RECEPTION — a double-height lobby with a real, closed ceiling and a visible upper gallery.
  const lobbyFloor=new THREE.Mesh(new THREE.PlaneGeometry(34,36),mat("#d7d9d1",.95));
  lobbyFloor.rotation.x=-Math.PI/2;lobbyFloor.position.set(0,-2.10,-2);lobby.add(lobbyFloor);
  box(lobby,[32,11,.55],white,[0,3.45,-15],false);
  box(lobby,[.5,10,30],concrete,[-16,3,-1],false);box(lobby,[.5,10,30],concrete,[16,3,-1],false);
  const backWindow=new THREE.Mesh(new THREE.BoxGeometry(24,7,.08),glass);backWindow.position.set(0,3.15,-14.68);lobby.add(backWindow);
  for(const x of [-8,0,8])box(lobby,[.10,7,.12],dark,[x,3.15,-14.58],false);
  // Solid ceiling slab: no opening to the exterior sky.
  box(lobby,[33,.55,36],white,[0,8.38,-1],false);
  for(const x of [-11,0,11])box(lobby,[.18,.42,32],concrete,[x,8.02,-1],false);
  for(const x of [-7,0,7]){
    const lamp=box(lobby,[1.35,.10,1.1],mat("#fff0cc",.4),[x,7.84,-4.6],false);
    (lamp.material as THREE.MeshStandardMaterial).emissive=new THREE.Color("#ffe5ae");
    (lamp.material as THREE.MeshStandardMaterial).emissiveIntensity=.28;
  }
  // Upper gallery / mezzanine, kept simple and open to the reception below.
  for(const side of [-1,1]){
    box(lobby,[7.3,.32,15],wood,[side*11.7,3.55,-5.0],false);
    box(lobby,[7.3,.12,.18],gold,[side*11.7,4.16,2.45],false);
    box(lobby,[7.25,.78,.07],glass,[side*11.7,3.95,2.48],false);
    for(const z of [-9.5,-5.0,-.5])box(lobby,[.18,4.7,.18],concrete,[side*14.75,.35,z],false);
  }
  const reception=new THREE.Group();reception.position.set(0,-.25,-7.1);lobby.add(reception);
  box(reception,[7.2,1.22,1.35],green,[0,0,0]);box(reception,[7.35,.10,1.42],gold,[0,.65,0],false);
  plane(reception,2.85,.54,new THREE.MeshBasicMaterial({map:logo,toneMapped:false}),[0,.03,.69]);
  for(const x of [-10.5,10.5]){
    box(lobby,[4.1,.22,1.9],wood,[x,-.85,-9.5],false);box(lobby,[4.0,1.45,.12],dark,[x,-.06,-10.45],false);
    box(lobby,[3.75,1.2,.04],glass,[x,-.05,-10.36],false);
  }
  const lobbyPlantMat=new THREE.MeshStandardMaterial({color:"#4e8a51",roughness:.98,flatShading:true});
  for(const x of [-13.1,13.1]){
    const pot=new THREE.Mesh(new THREE.CylinderGeometry(.48,.42,.62,7),wood);pot.position.set(x,-1.58,-3.8);lobby.add(pot);
    const plant=new THREE.Mesh(new THREE.IcosahedronGeometry(.82,0),lobbyPlantMat);plant.position.set(x,-.88,-3.8);lobby.add(plant);
  }

  // PRESENTATION ROOM — enclosed by walls and a finished ceiling, with one dominant championship display.
  const roomFloor=new THREE.Mesh(new THREE.PlaneGeometry(30,28),mat("#d9dad1",.92));roomFloor.rotation.x=-Math.PI/2;roomFloor.position.set(0,-2.10,-2.0);boardroom.add(roomFloor);
  box(boardroom,[30,10,.5],white,[0,3,-13],false);
  box(boardroom,[.35,9,27],concrete,[-14.8,2.5,-1],false);box(boardroom,[.35,9,27],concrete,[14.8,2.5,-1],false);
  box(boardroom,[30,.58,28],white,[0,8.30,-1],false);
  for(const x of [-10,0,10])box(boardroom,[.18,.42,27],concrete,[x,7.92,-1],false);
  for(const x of [-7,0,7]){
    const light=box(boardroom,[1.8,.10,.9],mat("#fff0cc",.42),[x,7.82,-4.4],false);
    (light.material as THREE.MeshStandardMaterial).emissive=new THREE.Color("#ffe5ae");
    (light.material as THREE.MeshStandardMaterial).emissiveIntensity=.25;
  }
  const featureWall=mat("#1b543d",.92);box(boardroom,[21,7.2,.45],featureWall,[0,2.9,-12.45],false);
  box(boardroom,[15.2,5.0,.22],dark,[0,4.15,-12.14],false);
  box(boardroom,[14.75,4.55,.05],mat("#071b13",.38),[0,4.15,-11.98],false);
  const championshipMap=textTexture(["INGREDORA CREATORS","CHAMPIONSHIP"],{width:1600,height:720,fontSize:108,accent:"#dfc37e"});
  const screen=plane(boardroom,14.35,4.20,new THREE.MeshBasicMaterial({map:championshipMap,toneMapped:false}),[0,4.15,-11.89]);screen.visible=false;
  for(const x of [-10.85,10.85])box(boardroom,[.32,7.1,.48],gold,[x,2.9,-11.88],false);
  const boardGlow=new THREE.PointLight(0x75ffb0,0,24,1.8);boardGlow.position.set(0,4.4,-8.5);boardroom.add(boardGlow);
  box(boardroom,[5.6,.24,2.1],wood,[-9.4,-.72,-5.7],false);
  for(const x of [-11.5,-7.3])box(boardroom,[.16,1.3,.16],dark,[x,-1.35,-5.7],false);

  const names:DinnerSpeaker[]=["bruno","martina","tomas","valentina","ernesto"];const actors:CastRig[]=[];
  names.forEach(name=>{const actor=createDiner(name,0,0,0,false,true,false,false,false,true,name==="martina"||name==="valentina",true,name==="martina"||name==="valentina");actor.root.scale.setScalar(.72);scene.add(actor.root);actors.push(actor);});
  const mora=createMora(0,0);mora.root.scale.setScalar(.72);scene.add(mora.root);actors.push(mora);
  const creator=createCreator(0,0);creator.root.scale.setScalar(.72);scene.add(creator.root);
  exterior.visible=true;lobby.visible=false;boardroom.visible=false;
  return {scene,exterior,lobby,boardroom,actors,creator,screen,revealLight:boardGlow};
}
function findActor(actors:CastRig[],name:ChampionshipSpeaker|undefined):CastRig|undefined{
  return name?actors.find(actor=>actor.name===name):undefined;
}
function placeActors(actors:CastRig[],creator:ExtraRig,zone:ChampionshipZone){
  const positions:Record<ChampionshipZone,Record<string,[number,number]>>={
    exterior:{bruno:[-3.8,1.1],martina:[-2.3,1.1],tomas:[-.8,1.1],valentina:[.7,1.1],ernesto:[2.2,1.1],mora:[3.7,1.1],creator:[4.9,1.1]},
    lobby:{bruno:[-4.1,-1.0],martina:[-2.55,-1.0],tomas:[-1.0,-1.0],valentina:[.55,-1.0],ernesto:[2.1,-1.0],mora:[3.65,-1.0],creator:[4.7,-3.2]},
    boardroom:{mora:[-5.35,-3.1],bruno:[-3.85,-3.1],martina:[-2.3,-3.1],tomas:[-.75,-3.1],valentina:[.8,-3.1],ernesto:[2.35,-3.1],creator:[4.15,-3.1]},
  };
  for(const actor of actors){
    const [x,z]=positions[zone][actor.name];actor.x=x;actor.z=z;
    actor.root.position.set(x,-1.92,z);actor.root.rotation.y=0;
  }
  const [cx,cz]=positions[zone].creator;creator.x=cx;creator.z=cz;
  creator.root.position.set(cx,-1.92,cz);creator.root.rotation.y=0;
  creator.root.visible=zone!=="exterior";
}
function animateActors(actors:CastRig[],creator:ExtraRig,cue:ChampionshipCue|undefined,time:number){
  const all=[...actors,creator];
  all.forEach((actor,index)=>{
    const talking=actor.name===cue?.speaker,phase=index*.77;
    const progress=cue?Math.max(0,Math.min(.999,(time-cue.start)/Math.max(.1,cue.end-cue.start))):0;
    const syllables=cue?.text.toLowerCase().match(/[aeiouáéíóúü]/g)?.length??2;
    const open=talking?.035+Math.pow(Math.max(0,Math.sin(progress*Math.max(2,syllables)*Math.PI*2)),.8)*.40:.025;
    actor.mouth.scale.set(1,open,1);
    actor.head.rotation.y=THREE.MathUtils.lerp(actor.head.rotation.y,cue?.look===actor.name?-.04:Math.sin(time*.38+phase)*.014,.12);
    actor.head.rotation.x=talking?Math.sin(time*3.0+phase)*.018:Math.sin(time*.60+phase)*.008;
    const amplitude=talking?.075:.022;
    actor.leftArm.rotation.z=-.05-Math.sin(time*1.6+phase)*amplitude;
    actor.rightArm.rotation.z=.05+Math.sin(time*1.6+phase+.6)*amplitude;
    actor.leftArm.rotation.x=-.08+Math.sin(time*1.2+phase)*.02-(talking?.045:0);
    actor.rightArm.rotation.x=-.08+Math.sin(time*1.25+phase+.7)*.02-(talking?.045:0);
    if(actor.leftLeg&&actor.rightLeg){
      actor.leftLeg.rotation.x=Math.sin(time*.7+phase)*.012;
      actor.rightLeg.rotation.x=Math.sin(time*.7+phase+Math.PI)*.012;
    }
    actor.root.position.y=-1.92+Math.abs(Math.sin(time*.75+phase))*.006;
  });
}
function animateCreatorEntrance(creator:ExtraRig,pkg:ChampionshipPackage,time:number,zone:ChampionshipZone){
  if(zone!=="lobby")return;
  const introduction=pkg.dialogue.find(item=>item.id==="07-mora-presenta"),greeting=pkg.dialogue.find(item=>item.id==="08-creator-saludo");
  if(!introduction||!greeting)return;
  const walkStart=introduction.end+.18,walkEnd=greeting.start;
  if(time<walkStart){creator.root.visible=false;return;}
  creator.root.visible=true;
  const progress=THREE.MathUtils.clamp((time-walkStart)/Math.max(.1,walkEnd-walkStart),0,1),eased=progress*progress*(3-2*progress);
  const walking=progress<1,phase=(time-walkStart)*Math.PI*4.6;
  creator.root.position.set(THREE.MathUtils.lerp(8.25,4.7,eased),-1.92+(walking?Math.abs(Math.sin(phase))*.035:0),-3.2);
  creator.root.rotation.y=walking?THREE.MathUtils.lerp(-Math.PI/2,0,THREE.MathUtils.clamp((progress-.7)/.3,0,1)):0;
  if(walking){const stride=Math.sin(phase)*.48;creator.leftLeg.rotation.x=stride;creator.rightLeg.rotation.x=-stride;creator.leftArm.rotation.x=-.08-stride*.34;creator.rightArm.rotation.x=-.08+stride*.34;creator.leftArm.rotation.z=-.05;creator.rightArm.rotation.z=.05;}
}
function frameCamera(camera:THREE.PerspectiveCamera,actor:CastRig|ExtraRig|undefined,shot:string){
  if(shot==="exterior-wide"){
    camera.position.set(0,12.2,26);camera.lookAt(0,12.8,-13.3);camera.fov=50.5;
  }else if(shot==="exterior-group"){
    // Begin Mora's arrival line on all six together, with the Ingredora headquarters behind them.
    camera.position.set(0,3.9,15.5);camera.lookAt(0,1.05,-1.45);camera.fov=52;
  }else if(shot==="lobby-wide"){
    camera.position.set(0,4.0,16.5);camera.lookAt(0,1.0,-3.7);camera.fov=61;
  }else if(shot==="boardroom-wide"||shot==="group"){
    camera.position.set(0,5.0,18.5);camera.lookAt(0,1.2,-3.9);camera.fov=62;
  }else if(shot==="championship-screen"){
    camera.position.set(0,5.1,19.2);camera.lookAt(0,3.4,-9.0);camera.fov=48;
  }else{
    const x=actor?.x??0,z=actor?.z??-3.1;
    camera.position.set(x+.75,1.25,z+7.2);camera.lookAt(x,1.15,z);camera.fov=39;
  }
  camera.updateProjectionMatrix();
}
function drawCaptions(ctx:CanvasRenderingContext2D,pkg:ChampionshipPackage,time:number){
  const cue=pkg.dialogue.find(item=>time>=item.start&&time<=item.end);if(!cue)return;
  const labels:Record<ChampionshipSpeaker,string>={bruno:"BRUNO",martina:"MARTINA",tomas:"TOMÁS",valentina:"VALENTINA",ernesto:"ERNESTO",mora:"MORA",creator:"CREADOR DE INGREDORA"};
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
function drawBranding(ctx:CanvasRenderingContext2D,pkg:ChampionshipPackage,time:number){
  const scale=pkg.width/720;
  if(time>=.18&&time<3.5){
    const alpha=Math.max(0,Math.min(1,(time-.18)/.25,(3.5-time)/.3));ctx.save();ctx.globalAlpha=alpha;
    // Keep the opening title in a slim top banner so it never hides the cast in the arrival shot.
    const x=pkg.width*.07,y=pkg.height*.035,w=pkg.width*.86,h=pkg.height*.205;
    ctx.fillStyle="rgba(5,23,21,.84)";ctx.fillRect(x,y,w,h);ctx.strokeStyle="#dfc37e";ctx.lineWidth=2*scale;ctx.strokeRect(x,y,w,h);
    ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#dfc37e";ctx.font="900 "+Math.round(18*scale)+"px Arial";
    ctx.fillText("INGREDORA ORIGINALS",pkg.width/2,pkg.height*.078);
    ctx.fillStyle="#fffaf0";ctx.font="900 "+Math.round(39*scale)+"px Arial Black,Arial";
    ctx.fillText("ENTRE PARTIDAS",pkg.width/2,pkg.height*.145);
    ctx.fillStyle="#f0d18b";ctx.font="900 "+Math.round(14*scale)+"px Arial";
    ctx.fillText("CAPÍTULO 8 · INGREDORA CREATORS CHAMPIONSHIP",pkg.width/2,pkg.height*.207);
    ctx.restore();
  }
  if(time>=pkg.endCardStart){
    const alpha=Math.max(0,Math.min(1,(time-pkg.endCardStart)/.5));ctx.save();ctx.globalAlpha=alpha;
    const veil=ctx.createLinearGradient(0,0,0,pkg.height);veil.addColorStop(0,"rgba(13,39,31,.97)");veil.addColorStop(.55,"rgba(17,56,38,.99)");veil.addColorStop(1,"rgba(5,14,12,1)");
    ctx.fillStyle=veil;ctx.fillRect(0,0,pkg.width,pkg.height);ctx.strokeStyle="rgba(223,195,126,.8)";ctx.lineWidth=2*scale;
    ctx.strokeRect(pkg.width*.10,pkg.height*.21,pkg.width*.80,pkg.height*.58);
    ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#dfc37e";ctx.font="900 "+Math.round(22*scale)+"px Arial";
    ctx.fillText("INGREDORA ORIGINALS",pkg.width/2,pkg.height*.29);
    ctx.fillStyle="#fffaf0";ctx.font="900 "+Math.round(56*scale)+"px Arial Black,Arial";
    ctx.fillText("ENTRE PARTIDAS",pkg.width/2,pkg.height*.42);
    ctx.fillStyle="#f0d18b";ctx.font="900 "+Math.round(15*scale)+"px Arial";
    ctx.fillText("CAPÍTULO 8 · INGREDORA CREATORS CHAMPIONSHIP",pkg.width/2,pkg.height*.535);
    ctx.font="900 "+Math.round(34*scale)+"px Arial";ctx.fillText("CONTINUARÁ…",pkg.width/2,pkg.height*.665);ctx.restore();
  }
}
export async function renderEntrePartidasChampionshipToMP4(pkg:ChampionshipPackage,onProgress:(progress:ChampionshipProgress)=>void,signal?:AbortSignal):Promise<Blob>{
  if(pkg.schemaVersion!==1||pkg.engineVersion!=="entre-partidas-championship-1.0.0"||pkg.chapterNumber!==8||pkg.chapterTitle!=="Ingredora Creators Championship")
    throw new Error("El paquete T2E8 no es compatible con este renderer.");
  if(pkg.width!==720||pkg.height!==1280||pkg.fps!==30||!pkg.dialogue.length||pkg.durationSeconds<=0||pkg.dialogue.some(c=>c.end<=c.start))
    throw new Error("T2E8 requiere un paquete vertical 720×1280 válido a 30 FPS.");
  const format=new Mp4OutputFormat({fastStart:"in-memory"}),quality=new Quality({bitrate:6_700_000});
  const codec=await getFirstEncodableVideoCodec(format.getSupportedVideoCodecs(),{width:pkg.width,height:pkg.height,frameRate:pkg.fps,quality});
  if(!codec)throw new Error("Chromium no ofrece un codificador MP4 compatible.");
  const scale=.75,renderer=new THREE.WebGLRenderer({antialias:false,alpha:false,powerPreference:"high-performance"});
  renderer.setSize(Math.round(pkg.width*scale),Math.round(pkg.height*scale),false);renderer.setPixelRatio(1);
  renderer.shadowMap.enabled=false;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
  const set=createOfficeSet(),camera=new THREE.PerspectiveCamera(48,pkg.width/pkg.height,.1,180),desired=new THREE.PerspectiveCamera(48,pkg.width/pkg.height,.1,180);
  const canvas=document.createElement("canvas");canvas.width=pkg.width;canvas.height=pkg.height;
  const ctx=canvas.getContext("2d");if(!ctx)throw new Error("No se pudo crear el lienzo de T2E8.");
  const target=new BufferTarget(),output=new Output({format,target}),video=new CanvasSource(canvas,{codec,quality});output.addVideoTrack(video,{frameRate:pkg.fps});
  output.setMetadataTags({title:pkg.title,artist:"Ingredora — Entre Partidas",date:new Date(pkg.createdAt)});
  const totalFrames=Math.round(pkg.durationSeconds*pkg.fps);let started=false,previousShot="";
  try{
    await output.start();started=true;
    for(let frame=0;frame<totalFrames;frame++){
      if(signal?.aborted)throw new Error("Render cancelado.");
      const time=frame/pkg.fps,cue=pkg.dialogue.find(item=>time>=item.start&&time<=item.end);
      const held=cue?undefined:pkg.dialogue.reduce<ChampionshipCue|undefined>((latest,item)=>item.end<time?item:latest,undefined);
      const active=cue??held,zone=active?.zone??"exterior",shot=active?.shot??"exterior-wide";
      set.exterior.visible=zone==="exterior";set.lobby.visible=zone==="lobby";set.boardroom.visible=zone==="boardroom";
      placeActors(set.actors,set.creator,zone);
      set.screen.visible=zone==="boardroom"&&time>=pkg.revealAt;
      set.revealLight.intensity=time>=pkg.revealAt?18:0;
      animateActors(set.actors,set.creator,active,time);
      animateCreatorEntrance(set.creator,pkg,time,zone);
      const subject=cue?findActor([...set.actors,set.creator],cue.speaker):undefined;
      frameCamera(desired,subject,shot);
      const shotId=zone+":"+shot+":"+(active?.speaker??"hold");
      // Hard cuts directly to the speaker; no empty frames or camera interpolation.
      if(shotId!==previousShot||frame===0){
        camera.position.copy(desired.position);camera.quaternion.copy(desired.quaternion);camera.fov=desired.fov;previousShot=shotId;
      }
      camera.updateProjectionMatrix();renderer.render(set.scene,camera);
      ctx.filter="saturate(1.40) brightness(1.045) contrast(1.055)";
      ctx.drawImage(renderer.domElement,0,0,pkg.width,pkg.height);ctx.filter="none";
      drawCaptions(ctx,pkg,time);drawBranding(ctx,pkg,time);await video.add(time,1/pkg.fps);
      if(frame%8===0||frame===totalFrames-1)onProgress({frame:frame+1,totalFrames,percent:Math.round((frame+1)/totalFrames*100)});
    }
    video.close();await output.finalize();if(!target.buffer?.byteLength)throw new Error("El render terminó sin generar el MP4.");
    return new Blob([target.buffer],{type:"video/mp4"});
  }catch(error){
    if(started&&output.state!=="finalized"&&output.state!=="canceled")await output.cancel().catch(()=>undefined);
    throw error instanceof Error?error:new Error("Falló el render de T2E8.");
  }finally{
    renderer.dispose();set.scene.traverse(object=>{
      if(!(object instanceof THREE.Mesh))return;object.geometry.dispose();
      const material=object.material;if(Array.isArray(material))material.forEach(m=>m.dispose());else material.dispose();
    });
  }
}
