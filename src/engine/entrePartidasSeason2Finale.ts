import * as THREE from "three";
import {
  BufferTarget, CanvasSource, Output, Quality, Mp4OutputFormat, getFirstEncodableVideoCodec,
} from "mediabunny";
import { createDiner, type DinnerSpeaker, type DinerRig } from "./entrePartidasDinner";

export type ChampionshipSpeaker = DinnerSpeaker | "mora" | "creator" | "rival";
export type ChampionshipZone = "exterior" | "lobby" | "boardroom";
export type ChampionshipCue = {
  id: string; speaker: ChampionshipSpeaker; text: string; start: number; end: number;
  zone: ChampionshipZone; shot: string; look?: ChampionshipSpeaker | "group"; laugh?: boolean;
};
export type ChampionshipPackage = {
  schemaVersion: 1; engineVersion: "entre-partidas-season2-finale-1.0.0";
  id: string; title: string; chapterNumber: 9; chapterTitle: "La gran rivalidad";
  outputFileName: string; createdAt: string; fps: number; width: number; height: number;
  durationSeconds: number; endCardStart: number; revealAt: number; dialogue: ChampionshipCue[];
};
export type ChampionshipProgress = { frame: number; totalFrames: number; percent: number };

type ExtraRig = {
  name: "mora" | "creator" | "rival"; root: THREE.Group; head: THREE.Group; mouth: THREE.Mesh;
  leftArm: THREE.Group; rightArm: THREE.Group; leftLeg: THREE.Group; rightLeg: THREE.Group;
  x: number; z: number;
};
type CastRig = DinerRig | ExtraRig;
type FinaleSet = {
  scene: THREE.Scene; exterior: THREE.Group; lobby: THREE.Group; boardroom: THREE.Group;
  actors: CastRig[]; creator: ExtraRig; rival: ExtraRig; rivalTeam: THREE.Group;
  screen: THREE.Mesh; revealLight: THREE.PointLight;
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
function createRival(x:number,z:number):ExtraRig{
  const root=new THREE.Group();root.position.set(x,-1.92,z);
  const skin=mat("#c99070"),hair=mat("#28252a",.94),navy=mat("#243545",.72);
  const cyan=mat("#31bec9",.6),pants=mat("#293641"),shoe=mat("#19232c");
  box(root,[.98,1.34,.60],navy,[0,2.08,-.04]);box(root,[1.0,.56,.62],pants,[0,1.25,.015]);box(root,[.99,.11,.64],cyan,[0,1.43,.005]);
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
  box(head,[.15,.43,.06],cyan,[0,1.86,.285],false);
  const arm=(side:number)=>{const p=new THREE.Group();p.position.set(side*.59,2.50,.02);root.add(p);
    box(p,[.34,.60,.36],navy,[side*.02,-.06,.02]);box(p,[.22,.46,.24],skin,[side*.025,-.52,.04]);box(p,[.20,.16,.20],skin,[side*.025,-.78,.08]);return p;};
  root.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=false;o.receiveShadow=false;}});
  return {name:"rival",root,head,mouth,leftArm:arm(-1),rightArm:arm(1),leftLeg:legs[0],rightLeg:legs[1],x,z};
}
function createModoProTeam():THREE.Group{
  const team=new THREE.Group(),skin=mat("#b97f62"),hair=mat("#262a30"),navy=mat("#243545"),cyan=mat("#31bec9"),pants=mat("#293641"),shoe=mat("#19232c");
  const offsets=[-2.55,-.88,.88,2.55];
  offsets.forEach((x,index)=>{
    const person=new THREE.Group();person.position.set(x,0,index%2===0?-.2:.25);person.scale.setScalar(.80);team.add(person);
    box(person,[.78,1.12,.48],navy,[0,1.92,0]);box(person,[.80,.20,.50],cyan,[0,1.42,.02]);
    box(person,[.82,.18,.50],navy,[0,2.36,0]);
    box(person,[.56,.62,.55],skin,[0,2.82,.015]);box(person,[.60,.18,.58],hair,[0,3.16,-.02]);
    box(person,[.12,.24,.14],hair,[-.23,3.03,.19]);box(person,[.12,.24,.14],hair,[.23,3.03,.19]);
    box(person,[.06,.06,.025],mat("#fff5e8"),[-.12,2.88,.299],false);box(person,[.06,.06,.025],mat("#fff5e8"),[.12,2.88,.299],false);
    box(person,[.38,.72,.34],pants,[-.19,.94,0]);box(person,[.38,.72,.34],pants,[.19,.94,0]);
    box(person,[.42,.17,.42],shoe,[-.19,.50,.04]);box(person,[.42,.17,.42],shoe,[.19,.50,.04]);
    box(person,[.22,.65,.26],navy,[-.55,2.10,0]);box(person,[.22,.65,.26],navy,[.55,2.10,0]);
  });
  return team;
}
function createFinaleSet():FinaleSet{
  const scene=new THREE.Scene();scene.background=new THREE.Color("#9ccfe7");scene.fog=new THREE.Fog("#c4e3ec",95,190);
  const exterior=new THREE.Group(),lobby=new THREE.Group(),boardroom=new THREE.Group();scene.add(exterior,lobby,boardroom);
  const daylight=new THREE.DirectionalLight(0xffe5bf,3.2);daylight.position.set(-14,22,18);scene.add(daylight);
  const fill=new THREE.DirectionalLight(0xc8eaff,1.8);fill.position.set(16,12,-18);scene.add(fill);
  scene.add(new THREE.HemisphereLight(0xeaf8ff,0x6a7b70,2.25));
  const concrete=mat("#d7dbd3",.95),white=mat("#f4f0e5",.88),dark=mat("#1d2b35",.82),wood=mat("#a97850",.9),skin=mat("#b97f62");
  const green=mat("#17613f",.88),gold=mat("#d7b76e",.78),navy=mat("#213b51",.82),cyan=mat("#31bec9",.60);
  const glass=new THREE.MeshStandardMaterial({color:"#9fd4e3",roughness:.28,metalness:.02,transparent:true,opacity:.70,flatShading:true});
  const logo=makeLogoTexture();

  // Exterior of the Creator Arena: clear tournament identity, broad geometry and saturated accents.
  const extFloor=new THREE.Mesh(new THREE.PlaneGeometry(52,48),mat("#c0c9c1",.98));extFloor.rotation.x=-Math.PI/2;extFloor.position.set(0,-2.12,0);exterior.add(extFloor);
  box(exterior,[27,12.8,2.3],concrete,[0,4.25,-14],false);
  box(exterior,[27.4,.6,2.8],dark,[0,10.75,-13.9],false);
  box(exterior,[27.6,.45,3.0],white,[0,10.25,-13.9],false);
  for(const x of [-12,-8,-4,0,4,8,12]){
    box(exterior,[.12,9.2,.16],white,[x,4.25,-12.78],false);
    const pane=new THREE.Mesh(new THREE.BoxGeometry(3.45,7.6,.08),glass);pane.position.set(x+1.9,4.4,-12.83);exterior.add(pane);
  }
  box(exterior,[15.2,2.25,.42],green,[0,8.35,-12.55],false);
  const arenaTitle=textTexture(["INGREDORA CREATORS","CHAMPIONSHIP"],{width:1500,height:620,fontSize:110,accent:"#dfc37e"});
  plane(exterior,14.6,2.0,new THREE.MeshBasicMaterial({map:arenaTitle,toneMapped:false}),[0,8.35,-12.31]);
  box(exterior,[7.6,6.0,.35],dark,[0,1.0,-11.95],false);
  box(exterior,[3.65,5.5,.18],green,[-1.86,.9,-11.70],false);box(exterior,[3.65,5.5,.18],green,[1.86,.9,-11.70],false);
  box(exterior,[.08,4.8,.1],gold,[0,.9,-11.55],false);
  for(const x of [-4.8,4.8]){
    const column=new THREE.Mesh(new THREE.CylinderGeometry(.44,.5,5.9,8),white);column.position.set(x,1.0,-12.0);exterior.add(column);
    const base=new THREE.Mesh(new THREE.CylinderGeometry(.66,.70,.4,8),gold);base.position.set(x,-1.77,-12);exterior.add(base);
  }
  box(exterior,[13,.24,3.2],white,[0,-1.88,-9.4],false);box(exterior,[11,.22,2.4],concrete,[0,-1.66,-10.05],false);
  for(const x of [-10,10]){
    const planter=new THREE.Mesh(new THREE.CylinderGeometry(.78,.70,.7,7),green);planter.position.set(x,-1.58,-7.6);exterior.add(planter);
    const shrub=new THREE.Mesh(new THREE.IcosahedronGeometry(1.08,0),mat("#438a54",.98));shrub.position.set(x,-.72,-7.6);exterior.add(shrub);
  }

  // Foyer: indoor ceiling, team wall panels, check-in desk and generous circulation space.
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(36,36),mat("#d6d9d1",.95));floor.rotation.x=-Math.PI/2;floor.position.set(0,-2.10,-2);lobby.add(floor);
  box(lobby,[34,.58,36],white,[0,8.25,-1],false);
  box(lobby,[34,10,.48],concrete,[0,3,-15],false);
  box(lobby,[.45,10,30],concrete,[-17,3,-1],false);box(lobby,[.45,10,30],concrete,[17,3,-1],false);
  for(const x of [-12,-6,0,6,12]){
    box(lobby,[.17,8,.22],gold,[x,2.7,-14.68],false);
    box(lobby,[.10,.10,24],white,[x,7.85,-2],false);
  }
  for(const x of [-7.5,7.5]){
    box(lobby,[8.2,4.6,.28],x<0?green:navy,[x,2.0,-13.9],false);
  }
  const entreLabel=textTexture(["ENTRE","PARTIDAS"],{width:600,height:340,fontSize:105,accent:"#e0c982"});
  const modoLabel=textTexture(["MODO","PRO"],{width:600,height:340,fontSize:105,accent:"#45d0dc"});
  plane(lobby,7.2,4.0,new THREE.MeshBasicMaterial({map:entreLabel,toneMapped:false}),[-7.5,2.0,-13.72]);
  plane(lobby,7.2,4.0,new THREE.MeshBasicMaterial({map:modoLabel,toneMapped:false}),[7.5,2.0,-13.72]);
  box(lobby,[6.7,1.1,1.25],green,[0,-.25,-7.3],false);box(lobby,[6.85,.12,1.35],gold,[0,.35,-7.3],false);
  plane(lobby,3.4,.62,new THREE.MeshBasicMaterial({map:logo,toneMapped:false}),[0,-.22,-6.64]);
  // Waiting benches and planters kept chunky and uncluttered.
  for(const x of [-13.2,13.2]){
    box(lobby,[3.0,.30,1.1],wood,[x,-1.35,-4.5],false);
    box(lobby,[.38,.58,.42],green,[x,-.90,-4.5],false);
  }

  // Main arena: a closed-roof stage with a giant matchup screen.
  const arenaFloor=new THREE.Mesh(new THREE.PlaneGeometry(34,32),mat("#26343c",.88));arenaFloor.rotation.x=-Math.PI/2;arenaFloor.position.set(0,-2.10,-2);boardroom.add(arenaFloor);
  box(boardroom,[34,.65,32],dark,[0,8.25,-1],false);
  box(boardroom,[34,10,.5],concrete,[0,3,-15],false);
  box(boardroom,[.45,10,30],navy,[-17,3,-1],false);box(boardroom,[.45,10,30],navy,[17,3,-1],false);
  for(const x of [-12,-6,0,6,12]){
    const light=box(boardroom,[2.0,.12,.9],mat("#fff0cc",.42),[x,7.82,-4.4],false);
    (light.material as THREE.MeshStandardMaterial).emissive=new THREE.Color("#ffe5ae");
    (light.material as THREE.MeshStandardMaterial).emissiveIntensity=.28;
  }
  box(boardroom,[30,.48,8.2],green,[0,-1.55,-10.4],false);
  box(boardroom,[21,.32,5.8],gold,[0,-1.13,-10.3],false);
  box(boardroom,[22,7.8,.45],navy,[0,3.35,-13.5],false);
  box(boardroom,[18.4,6.1,.16],dark,[0,3.45,-13.20],false);
  const matchTexture=textTexture(["PRIMER ENFRENTAMIENTO","ENTRE PARTIDAS VS MODO PRO"],{width:1800,height:760,fontSize:106,accent:"#dfc37e"});
  const screen=plane(boardroom,17.9,5.95,new THREE.MeshBasicMaterial({map:matchTexture,toneMapped:false}),[0,3.45,-13.08]);screen.visible=false;
  for(const side of [-1,1]){
    box(boardroom,[.34,7.9,.5],side<0?green:cyan,[side*11.0,3.35,-13.12],false);
    const spot=new THREE.PointLight(side<0?0x74ffad:0x56d9ff,0,16,2);spot.position.set(side*7.0,3.1,-8.8);boardroom.add(spot);
  }
  const revealLight=new THREE.PointLight(0x75ffb0,0,30,1.65);revealLight.position.set(0,3.8,-8.4);boardroom.add(revealLight);
  // Simple seating silhouettes at the back sides, enough to read as a live tournament venue.
  for(const side of [-1,1]){
    for(let row=0;row<2;row++)for(let seat=0;seat<5;seat++){
      const x=side*(8.2+seat*.82),z=-2.0-row*1.15;
      box(boardroom,[.58,.68,.56],navy,[x,-1.45,z],false);
      box(boardroom,[.46,.42,.43],skin,[x,-.90,z],false);
    }
  }

  const names:DinnerSpeaker[]=["bruno","martina","tomas","valentina","ernesto"];const actors:CastRig[]=[];
  names.forEach(name=>{const actor=createDiner(name,0,0,0,false,true,false,false,false,true,name==="martina"||name==="valentina",true,name==="martina"||name==="valentina");actor.root.scale.setScalar(.72);scene.add(actor.root);actors.push(actor);});
  const mora=createMora(0,0);mora.root.scale.setScalar(.72);scene.add(mora.root);actors.push(mora);
  const creator=createCreator(0,0);creator.root.scale.setScalar(.72);scene.add(creator.root);
  const rival=createRival(0,0);rival.root.scale.setScalar(.72);scene.add(rival.root);
  const rivalTeam=createModoProTeam();scene.add(rivalTeam);
  exterior.visible=true;lobby.visible=false;boardroom.visible=false;
  return {scene,exterior,lobby,boardroom,actors,creator,rival,rivalTeam,screen,revealLight};
}
function findActor(actors:CastRig[],name:ChampionshipSpeaker|undefined):CastRig|undefined{
  return name?actors.find(actor=>actor.name===name):undefined;
}
function placeActors(actors:CastRig[],creator:ExtraRig,rival:ExtraRig,rivalTeam:THREE.Group,zone:ChampionshipZone){
  const positions:Record<ChampionshipZone,Record<string,[number,number]>>={
    exterior:{bruno:[-3.8,1.1],martina:[-2.3,1.1],tomas:[-.8,1.1],valentina:[.7,1.1],ernesto:[2.2,1.1],mora:[3.7,1.1],creator:[4.9,1.1],rival:[7.6,1.1]},
    lobby:{bruno:[-4.6,-1.0],martina:[-3.0,-1.0],tomas:[-1.4,-1.0],valentina:[.2,-1.0],ernesto:[1.8,-1.0],mora:[-5.8,-2.4],creator:[-1.2,-3.5],rival:[4.6,-2.6]},
    boardroom:{mora:[-6.6,-3.2],bruno:[-5.1,-3.2],martina:[-3.5,-3.2],tomas:[-1.9,-3.2],valentina:[-.3,-3.2],ernesto:[1.3,-3.2],creator:[-1.8,-5.3],rival:[5.0,-3.1]},
  };
  for(const actor of actors){
    const [x,z]=positions[zone][actor.name];actor.x=x;actor.z=z;
    actor.root.position.set(x,-1.92,z);actor.root.rotation.y=0;
  }
  const [cx,cz]=positions[zone].creator;creator.x=cx;creator.z=cz;
  creator.root.position.set(cx,-1.92,cz);creator.root.rotation.y=0;creator.root.visible=zone!=="exterior";
  const [rx,rz]=positions[zone].rival;rival.x=rx;rival.z=rz;
  rival.root.position.set(rx,-1.92,rz);rival.root.rotation.y=Math.PI;
  rival.root.visible=zone!=="exterior";
  rivalTeam.position.set(zone==="lobby"?7.0:6.7,-2.43,zone==="lobby"?-6.4:-7.0);
  rivalTeam.visible=zone!=="exterior";
}
function animateActors(actors:CastRig[],creator:ExtraRig,rival:ExtraRig,cue:ChampionshipCue|undefined,time:number){
  const all=[...actors,creator,rival];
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
  }else if(shot==="lobby-wide"||shot==="foyer-wide"){
    camera.position.set(0,4.0,16.5);camera.lookAt(0,1.0,-3.7);camera.fov=61;
  }else if(shot==="boardroom-wide"||shot==="group"){
    camera.position.set(0,5.0,18.5);camera.lookAt(0,1.2,-3.9);camera.fov=62;
  }else if(shot==="championship-screen"||shot==="match-screen"){
    camera.position.set(0,5.1,19.2);camera.lookAt(0,3.4,-9.0);camera.fov=48;
  }else{
    const x=actor?.x??0,z=actor?.z??-3.1;
    camera.position.set(x+.75,1.25,z+7.2);camera.lookAt(x,1.15,z);camera.fov=39;
  }
  camera.updateProjectionMatrix();
}
function drawCaptions(ctx:CanvasRenderingContext2D,pkg:ChampionshipPackage,time:number){
  const cue=pkg.dialogue.find(item=>time>=item.start&&time<=item.end);if(!cue)return;
  const labels:Record<ChampionshipSpeaker,string>={rival:"DAMIÁN · MODO PRO",bruno:"BRUNO",martina:"MARTINA",tomas:"TOMÁS",valentina:"VALENTINA",ernesto:"ERNESTO",mora:"MORA",creator:"CREADOR DE INGREDORA"};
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
  if(time>=.18&&time<3.6){
    const alpha=Math.max(0,Math.min(1,(time-.18)/.25,(3.6-time)/.3));ctx.save();ctx.globalAlpha=alpha;
    const x=pkg.width*.07,y=pkg.height*.035,w=pkg.width*.86,h=pkg.height*.205;
    ctx.fillStyle="rgba(5,23,21,.86)";ctx.fillRect(x,y,w,h);ctx.strokeStyle="#dfc37e";ctx.lineWidth=2*scale;ctx.strokeRect(x,y,w,h);
    ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#dfc37e";ctx.font="900 "+Math.round(18*scale)+"px Arial";
    ctx.fillText("INGREDORA ORIGINALS",pkg.width/2,pkg.height*.078);
    ctx.fillStyle="#fffaf0";ctx.font="900 "+Math.round(42*scale)+"px Arial Black,Arial";
    ctx.fillText("ENTRE PARTIDAS",pkg.width/2,pkg.height*.145);
    ctx.fillStyle="#f0d18b";ctx.font="900 "+Math.round(16*scale)+"px Arial";
    ctx.fillText("T2E9 · LA GRAN RIVALIDAD",pkg.width/2,pkg.height*.207);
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
    ctx.fillText("FIN DE TEMPORADA 2",pkg.width/2,pkg.height*.49);
    ctx.fillStyle="#fffaf0";ctx.font="900 "+Math.round(29*scale)+"px Arial";
    ctx.fillText("TEMPORADA 3 · EL CAMPEONATO",pkg.width/2,pkg.height*.605);
    ctx.fillStyle="#dfc37e";ctx.font="900 "+Math.round(36*scale)+"px Arial Black,Arial";
    ctx.fillText("CONTINUARÁ…",pkg.width/2,pkg.height*.715);
    ctx.restore();
  }
}
export async function renderEntrePartidasSeason2FinaleToMP4(pkg:ChampionshipPackage,onProgress:(progress:ChampionshipProgress)=>void,signal?:AbortSignal):Promise<Blob>{
  if(pkg.schemaVersion!==1||pkg.engineVersion!=="entre-partidas-season2-finale-1.0.0"||pkg.chapterNumber!==9||pkg.chapterTitle!=="La gran rivalidad")
    throw new Error("El paquete T2E9 no es compatible con este renderer.");
  if(pkg.width!==720||pkg.height!==1280||pkg.fps!==30||!pkg.dialogue.length||pkg.durationSeconds<=0||pkg.dialogue.some(c=>c.end<=c.start))
    throw new Error("T2E9 requiere un paquete vertical 720×1280 válido a 30 FPS.");
  const format=new Mp4OutputFormat({fastStart:"in-memory"}),quality=new Quality({bitrate:6_700_000});
  const codec=await getFirstEncodableVideoCodec(format.getSupportedVideoCodecs(),{width:pkg.width,height:pkg.height,frameRate:pkg.fps,quality});
  if(!codec)throw new Error("Chromium no ofrece un codificador MP4 compatible.");
  const scale=.75,renderer=new THREE.WebGLRenderer({antialias:false,alpha:false,powerPreference:"high-performance"});
  renderer.setSize(Math.round(pkg.width*scale),Math.round(pkg.height*scale),false);renderer.setPixelRatio(1);
  renderer.shadowMap.enabled=false;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
  const set=createFinaleSet(),camera=new THREE.PerspectiveCamera(48,pkg.width/pkg.height,.1,180),desired=new THREE.PerspectiveCamera(48,pkg.width/pkg.height,.1,180);
  const canvas=document.createElement("canvas");canvas.width=pkg.width;canvas.height=pkg.height;
  const ctx=canvas.getContext("2d");if(!ctx)throw new Error("No se pudo crear el lienzo de T2E9.");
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
      placeActors(set.actors,set.creator,set.rival,set.rivalTeam,zone);
      set.screen.visible=zone==="boardroom"&&time>=pkg.revealAt;
      set.revealLight.intensity=time>=pkg.revealAt?18:0;
      animateActors(set.actors,set.creator,set.rival,active,time);
      animateCreatorEntrance(set.creator,pkg,time,zone);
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
      drawCaptions(ctx,pkg,time);drawBranding(ctx,pkg,time);await video.add(time,1/pkg.fps);
      if(frame%8===0||frame===totalFrames-1)onProgress({frame:frame+1,totalFrames,percent:Math.round((frame+1)/totalFrames*100)});
    }
    video.close();await output.finalize();if(!target.buffer?.byteLength)throw new Error("El render terminó sin generar el MP4.");
    return new Blob([target.buffer],{type:"video/mp4"});
  }catch(error){
    if(started&&output.state!=="finalized"&&output.state!=="canceled")await output.cancel().catch(()=>undefined);
    throw error instanceof Error?error:new Error("Falló el render del final de temporada T2E9.");
  }finally{
    renderer.dispose();set.scene.traverse(object=>{
      if(!(object instanceof THREE.Mesh))return;object.geometry.dispose();
      const material=object.material;if(Array.isArray(material))material.forEach(m=>m.dispose());else material.dispose();
    });
  }
}
