import * as THREE from "three";
import {
  BufferTarget, CanvasSource, Output, Quality, Mp4OutputFormat, getFirstEncodableVideoCodec,
} from "mediabunny";
import { createDiner, type DinnerSpeaker, type DinerRig } from "./entrePartidasDinner";

export type ChampionshipSpeaker = DinnerSpeaker | "mora" | "creator" | "rival";
export type ChampionshipZone = "exterior" | "auditorium";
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
  scene: THREE.Scene; exterior: THREE.Group; auditorium: THREE.Group;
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
function addLowPolyFingers(parent:THREE.Object3D,skin:THREE.Material,side:number,centerX:number,palmY:number,palmZ:number){
  // Four compact fingers and a thumb make the palm read clearly without detailed anatomy.
  const offsets=[-.072,-.024,.024,.072],lengths=[.105,.125,.125,.105];
  offsets.forEach((offset,index)=>{
    box(parent,[.043,lengths[index],.09],skin,[centerX+offset,palmY-.105,palmZ+.035],false);
  });
  const thumb=box(parent,[.09,.055,.09],skin,[centerX+side*.115,palmY-.025,palmZ+.055],false);
  thumb.rotation.z=side*.32;
}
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
  const arm=(side:number)=>{const p=new THREE.Group();p.position.set(side*.54,2.52,.02);root.add(p);box(p,[.22,.48,.22],skin,[side*.02,-.20,.03]);box(p,[.19,.46,.20],skin,[side*.03,-.64,.075]);box(p,[.19,.16,.19],skin,[side*.03,-.91,.10]);addLowPolyFingers(p,skin,side,side*.03,-.91,.10);return p;};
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
    box(p,[.34,.60,.36],shirt,[side*.02,-.06,.02]);box(p,[.22,.46,.24],skin,[side*.025,-.52,.04]);box(p,[.20,.16,.20],skin,[side*.025,-.78,.08]);addLowPolyFingers(p,skin,side,side*.025,-.78,.08);return p;};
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
  const arm=(side:number)=>{const p=new THREE.Group();p.position.set(side*.59,2.50,.02);root.add(p);
    box(p,[.34,.60,.36],navy,[side*.02,-.06,.02]);box(p,[.22,.46,.24],skin,[side*.025,-.52,.04]);box(p,[.20,.16,.20],skin,[side*.025,-.78,.08]);addLowPolyFingers(p,skin,side,side*.025,-.78,.08);return p;};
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
      box(arm,[.30,.58,.34],shirt,[side*.015,-.10,0]);
      box(arm,[.23,.43,.25],skin,[side*.02,-.50,.045]);
      box(arm,[.22,.16,.22],skin,[side*.025,-.78,.08]);
      // Keep the team-color wrist band at the wrist, not across the palm.
      box(arm,[.12,.075,.12],accent,[side*.025,-.70,.18],false);
      addLowPolyFingers(arm,skin,side,side*.025,-.78,.08);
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
  });
  return team;
}
function createFinaleSet():FinaleSet{
  const scene=new THREE.Scene();scene.background=new THREE.Color("#a5d5ed");scene.fog=new THREE.Fog("#d7edf4",92,190);
  const exterior=new THREE.Group(),auditorium=new THREE.Group();scene.add(exterior,auditorium);
  const daylight=new THREE.DirectionalLight(0xffe5bf,3.1);daylight.position.set(-14,24,18);scene.add(daylight);
  const fill=new THREE.DirectionalLight(0xc8eaff,1.9);fill.position.set(16,13,-18);scene.add(fill);
  scene.add(new THREE.HemisphereLight(0xeaf8ff,0x75816b,2.2));
  const concrete=mat("#d6d8cf",.95),white=mat("#f0eee3",.9),dark=mat("#263b3c",.82),wood=mat("#a97850",.9),ivory=mat("#fff5e8");
  const green=mat("#17613f",.88),gold=mat("#d7b76e",.78),navy=mat("#213b51",.82);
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
  const matchTexture=textTexture(["PRIMER ENFRENTAMIENTO","ENTRE PARTIDAS VS MODO PRO"],{width:1800,height:900,fontSize:106,accent:"#dfc37e"});
  const screen=plane(auditorium,17.6,8.0,new THREE.MeshBasicMaterial({map:matchTexture,toneMapped:false}),[0,7.25,-20.36]);
  screen.visible=false;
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
  names.forEach(name=>{const actor=createDiner(name,0,0,0,false,true,false,false,false,true,name==="martina"||name==="valentina",true,name==="martina"||name==="valentina");actor.root.scale.setScalar(.72);scene.add(actor.root);actors.push(actor);});
  const mora=createMora(0,0);mora.root.scale.setScalar(.72);scene.add(mora.root);actors.push(mora);
  const creator=createCreator(0,0);creator.root.scale.setScalar(.72);scene.add(creator.root);
  const rival=createRival(0,0);rival.root.scale.setScalar(.72);scene.add(rival.root);
  const rivalTeam=createModoProTeam();scene.add(rivalTeam);
  exterior.visible=true;auditorium.visible=false;
  return {scene,exterior,auditorium,actors,creator,rival,rivalTeam,screen,revealLight};
}
function findActor(actors:CastRig[],name:ChampionshipSpeaker|undefined):CastRig|undefined{
  return name?actors.find(actor=>actor.name===name):undefined;
}
function placeActors(actors:CastRig[],creator:ExtraRig,rival:ExtraRig,rivalTeam:THREE.Group,zone:ChampionshipZone){
  const positions:Record<ChampionshipZone,Record<string,[number,number]>>={
    exterior:{bruno:[-3.8,1.1],martina:[-2.3,1.1],tomas:[-.8,1.1],valentina:[.7,1.1],ernesto:[2.2,1.1],mora:[3.7,1.1],creator:[4.9,1.1],rival:[7.6,1.1]},
    auditorium:{mora:[-8.0,-1.0],bruno:[-6.2,-1.0],martina:[-4.4,-1.0],tomas:[-2.6,-1.0],valentina:[-.8,-1.0],ernesto:[1.0,-1.0],creator:[3.0,-4.3],rival:[8.0,-1.0]},
  };
  for(const actor of actors){
    const [x,z]=positions[zone][actor.name];actor.x=x;actor.z=z;
    actor.root.position.set(x,-1.92,z);actor.root.rotation.y=0;
  }
  const [cx,cz]=positions[zone].creator;creator.x=cx;creator.z=cz;
  creator.root.position.set(cx,-1.92,cz);creator.root.rotation.y=0;creator.root.visible=zone==="auditorium";
  const [rx,rz]=positions[zone].rival;rival.x=rx;rival.z=rz;
  rival.root.position.set(rx,-1.92,rz);rival.root.rotation.y=0;rival.root.visible=zone==="auditorium";
  rivalTeam.position.set(10.6,-2.43,-7.0);
  rivalTeam.visible=zone==="auditorium";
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
function frameCamera(camera:THREE.PerspectiveCamera,actor:CastRig|ExtraRig|undefined,shot:string){
  if(shot==="exterior-wide"){
    camera.position.set(0,12.2,26);camera.lookAt(0,12.8,-13.3);camera.fov=50.5;
  }else if(shot==="exterior-group"){
    camera.position.set(0,3.9,15.5);camera.lookAt(0,1.05,-1.45);camera.fov=52;
  }else if(shot==="auditorium-wide"||shot==="group"){
    camera.position.set(0,9.5,31);camera.lookAt(0,4.8,-8.0);camera.fov=64;
  }else if(shot==="match-screen"||shot==="championship-screen"){
    camera.position.set(0,8.5,5.5);camera.lookAt(0,7.2,-20.1);camera.fov=64;
  }else{
    const x=actor?.x??0,z=actor?.z??-3.1;
    camera.position.set(x+.75,.85,z+7.2);camera.lookAt(x,0,z);camera.fov=44;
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
      set.exterior.visible=zone==="exterior";set.auditorium.visible=zone==="auditorium";
      placeActors(set.actors,set.creator,set.rival,set.rivalTeam,zone);
      set.screen.visible=zone==="auditorium"&&time>=pkg.revealAt;
      set.revealLight.intensity=time>=pkg.revealAt?18:0;
      animateActors(set.actors,set.creator,set.rival,active,time);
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
