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
  id: string; title: string; chapterNumber: 8; chapterTitle: "El Creator Championship";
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
function createCreator(x:number,z:number):ExtraRig{
  const root=new THREE.Group();root.position.set(x,-1.92,z);
  const skin=mat("#c58f70"),hair=mat("#171719",.92),beard=mat("#211b1a",.98),shirt=mat("#47718a",.72),shirtShade=mat("#345a72",.82),pants=mat("#333b45"),shoe=mat("#242a30");
  box(root,[.96,1.32,.58],shirt,[0,2.08,-.04]);box(root,[.96,.20,.60],shirtShade,[0,1.42,-.02]);box(root,[.30,.22,.07],mat("#e2ded0"),[0,2.58,.275],false);
  box(root,[.14,.44,.05],mat("#e2ded0"),[-.13,2.36,.305],false);box(root,[.14,.44,.05],mat("#e2ded0"),[.13,2.36,.305],false);
  for(const side of [-1,1]){const leg=new THREE.Group();leg.position.set(side*.25,.82,.025);root.add(leg);box(leg,[.48,.72,.39],pants,[0,0,0]);box(leg,[.46,.58,.34],pants,[0,-.41,.025]);box(leg,[.49,.18,.48],shoe,[0,-.91,.14]);}
  const head=new THREE.Group();head.position.set(0,3.02,.02);root.add(head);box(head,[.82,.86,.72],skin,[0,0,0]);

  // Hair cap stays behind the face; the separate fringe sits clearly in front of the forehead.
  box(head,[.88,.29,.68],hair,[0,.37,-.055]);
  const fringe=new THREE.Shape();
  fringe.moveTo(-.37,.35);fringe.lineTo(.37,.35);fringe.lineTo(.36,.17);
  fringe.lineTo(.27,.13);fringe.lineTo(.18,.21);fringe.lineTo(.075,.15);
  fringe.lineTo(-.035,.22);fringe.lineTo(-.145,.14);fringe.lineTo(-.25,.20);
  fringe.lineTo(-.36,.15);fringe.closePath();
  const fringeMesh=new THREE.Mesh(new THREE.ShapeGeometry(fringe),hair);
  fringeMesh.position.z=.405;head.add(fringeMesh);
  for(const side of [-1,1]){
    box(head,[.12,.31,.12],hair,[side*.355,.015,.365]);
  }

  // One continuous beard silhouette covers both cheeks, jaw and chin (not a narrow goatee).
  const beardShape=new THREE.Shape();
  beardShape.moveTo(-.34,.105);
  beardShape.bezierCurveTo(-.355,-.045,-.305,-.235,-.225,-.345);
  beardShape.bezierCurveTo(-.145,-.455,-.065,-.485,0,-.49);
  beardShape.bezierCurveTo(.065,-.485,.145,-.455,.225,-.345);
  beardShape.bezierCurveTo(.305,-.235,.355,-.045,.34,.105);
  beardShape.bezierCurveTo(.27,.035,.205,.005,.13,-.015);
  beardShape.bezierCurveTo(.055,-.065,-.055,-.065,-.13,-.015);
  beardShape.bezierCurveTo(-.205,.005,-.27,.035,-.34,.105);
  beardShape.closePath();
  const beardMesh=new THREE.Mesh(
    new THREE.ExtrudeGeometry(beardShape,{depth:.045,bevelEnabled:false,steps:1}),
    beard
  );
  beardMesh.position.z=.382;head.add(beardMesh);

  // A connected, two-lobed moustache sits above the mouth and blends into the full beard.
  for(const side of [-1,1]){
    const lobe=new THREE.Mesh(new THREE.SphereGeometry(1,12,8),beard);
    lobe.scale.set(.105,.052,.027);lobe.position.set(side*.082,-.125,.448);
    lobe.rotation.z=side*.16;head.add(lobe);
  }
  const ivory=mat("#fff5e8"),pupil=mat("#211a18");
  for(const side of [-1,1]){
    box(head,[.14,.095,.025],ivory,[side*.18,.06,.405],false);
    box(head,[.052,.07,.02],pupil,[side*.18,.055,.426],false);
    box(head,[.15,.025,.03],hair,[side*.18,.17,.408],false);
  }
  const mouth=box(head,[.17,.035,.025],mat("#713d36"),[0,-.255,.455],false);
  const arm=(side:number)=>{const p=new THREE.Group();p.position.set(side*.59,2.50,.02);root.add(p);box(p,[.34,.60,.36],shirt,[side*.02,-.06,.02]);box(p,[.22,.46,.24],skin,[side*.025,-.52,.04]);box(p,[.20,.16,.20],skin,[side*.025,-.78,.08]);return p;};
  root.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=false;o.receiveShadow=false;}});
  return {name:"creator",root,head,mouth,leftArm:arm(-1),rightArm:arm(1),
    leftLeg:root.children.find(o=>o instanceof THREE.Group) as THREE.Group,
    rightLeg:root.children.filter(o=>o instanceof THREE.Group)[1] as THREE.Group,x,z};
}
function createOfficeSet():OfficeSet{
  const scene=new THREE.Scene();scene.background=new THREE.Color("#94c9e6");scene.fog=new THREE.Fog("#d7eaf1",68,150);
  const exterior=new THREE.Group(),lobby=new THREE.Group(),boardroom=new THREE.Group();scene.add(exterior,lobby,boardroom);
  const daylight=new THREE.DirectionalLight(0xffe4bd,3.45);daylight.position.set(-12,22,15);scene.add(daylight);
  const fill=new THREE.DirectionalLight(0xc5e8ff,1.85);fill.position.set(16,12,-18);scene.add(fill);
  const ambient=new THREE.HemisphereLight(0xe8f7ff,0x6b735d,2.0);scene.add(ambient);

  // New Ingredora office exterior: modern glass, pale concrete, warm wood and a clear entrance.
  const concrete=mat("#c7d0cb",.9),white=mat("#e7e8df",.86),dark=mat("#24343a",.42,.28),glass=new THREE.MeshPhysicalMaterial({color:"#b8e2ed",roughness:.15,metalness:.12,transparent:true,opacity:.38,transmission:.12});
  const wood=mat("#a8754e",.74),green=mat("#1a573d",.7),gold=mat("#d7b76e",.45,.3);
  const sky=new THREE.Mesh(new THREE.PlaneGeometry(160,90),new THREE.MeshBasicMaterial({color:"#74c6ee",side:THREE.DoubleSide}));sky.position.set(0,22,-36);exterior.add(sky);
  box(exterior,[22,12,.9],concrete,[0,3.6,-9.7],false);box(exterior,[22,.35,1.0],white,[0,9.7,-9.3],false);
  box(exterior,[22,1.4,1.0],white,[0,-1.25,-9.4],false);
  const glassWall=new THREE.Mesh(new THREE.BoxGeometry(18.7,8.1,.12),glass);glassWall.position.set(0,3.55,-9.05);exterior.add(glassWall);
  for(let x=-8.5;x<=8.5;x+=3.4)box(exterior,[.12,8.0,.2],dark,[x,3.55,-8.94],false);
  box(exterior,[3.8,7.7,.28],dark,[0,2.55,-8.82],false);box(exterior,[3.25,7.0,.10],glass,[0,2.65,-8.62],false);
  for(const x of [-1.62,1.62])box(exterior,[.07,6.9,.08],gold,[x,2.65,-8.53],false);
  const logo=makeLogoTexture();const entrySign=plane(exterior,6.4,1.7,new THREE.MeshBasicMaterial({map:logo,toneMapped:false}),[0,8.1,-8.48]);
  entrySign.material.needsUpdate=true;
  box(exterior,[15,.22,5.8],mat("#a8b5ac",.92),[0,-2.03,-5.4],false);
  for(let i=0;i<5;i++)box(exterior,[2.9,.13,1.0],mat(i%2?"#d9ded8":"#bfcac3",.94),[-5.8+i*2.9,-1.87,-3.1],false);
  // Landscaped planters flank the entrance without hiding the office sign.
  for(const x of [-8.3,8.3]){
    const pot=new THREE.Mesh(new THREE.CylinderGeometry(.78,.64,.8,10),wood);pot.position.set(x,-1.42,-5.5);exterior.add(pot);
    for(let i=0;i<7;i++){const leaf=box(exterior,[.22,2.25,.20],mat(i%2?"#3f8550":"#61975a"),[x+Math.sin(i)*.55,-.02+Math.cos(i)*.1,-5.5+Math.cos(i)*.45],false);leaf.rotation.z=(i-3)*.12;}
  }
  const extFloor= new THREE.Mesh(new THREE.PlaneGeometry(40,36),mat("#bbc5bd",.94));extFloor.rotation.x=-Math.PI/2;extFloor.position.set(0,-2.12,2);extFloor.receiveShadow=true;exterior.add(extFloor);extFloor.userData.officeGround=true;
  const exteriorLabel=plane(exterior,4.8,1.1,new THREE.MeshBasicMaterial({map:logo,toneMapped:false}),[0,7.15,-8.45]);exteriorLabel.scale.set(.84,.72,1);

  // Office reception: double-height glass lobby, reception desk, desks and waiting area.
  const lobbyFloor=new THREE.Mesh(new THREE.PlaneGeometry(34,35),mat("#c8cdc4",.66));lobbyFloor.rotation.x=-Math.PI/2;lobbyFloor.position.set(0,-2.10,-2);lobby.add(lobbyFloor);
  box(lobby,[34,12,.45],white,[0,4,-14],false);box(lobby,[.35,10,30],white,[-16.8,3,-1],false);box(lobby,[.35,10,30],white,[16.8,3,-1],false);
  box(lobby,[34,.5,30],white,[0,9.7,-1],false);
  const rearGlass=new THREE.Mesh(new THREE.BoxGeometry(30,8,.08),glass);rearGlass.position.set(0,3.4,-13.74);lobby.add(rearGlass);
  for(const x of [-13,-8,-3,3,8,13])box(lobby,[.09,8,.14],dark,[x,3.4,-13.68],false);
  const receptionDesk= new THREE.Group();receptionDesk.position.set(0,-.25,-7.0);lobby.add(receptionDesk);
  box(receptionDesk,[8.0,1.15,1.65],green,[0,0,0]);box(receptionDesk,[8.2,.10,1.72],gold,[0,.62,0],false);
  plane(receptionDesk,3.2,.68,new THREE.MeshBasicMaterial({map:logo,toneMapped:false}),[0,.04,.84]);
  for(const x of [-11,11]){
    box(lobby,[4.5,.20,2.4],wood,[x,-.82,-8.0],false);
    box(lobby,[4.3,1.3,.16],dark,[x,-.05,-9.05],false);
    box(lobby,[3.9,1.0,.06],mat("#b6d7dd",.2,.12),[x,-.03,-8.94],false);
    box(lobby,[1.2,.14,.18],dark,[x,.64,-8.7],false);
    for(let j=0;j<2;j++){box(lobby,[1.0,1.1,.8],mat("#5c7866",.9),[x+(j?-.7:.7),-.2,-11.2],false);}
  }
  for(const x of [-13,13]){
    const pot=new THREE.Mesh(new THREE.CylinderGeometry(.45,.38,.65,12),wood);pot.position.set(x,-1.55,-2.8);lobby.add(pot);
    for(let j=0;j<5;j++){const leaf=box(lobby,[.16,1.55,.16],mat(j%2?"#418451":"#6b9d5d"),[x+Math.sin(j)*.35,-.75,-2.8+Math.cos(j)*.28],false);leaf.rotation.z=(j-2)*.18;}
  }

  // Presentation room: clean glass walls, a long display wall and the oversized championship reveal screen.
  const roomFloor=new THREE.Mesh(new THREE.PlaneGeometry(30,27),mat("#d2d4ca",.64));roomFloor.rotation.x=-Math.PI/2;roomFloor.position.set(0,-2.10,-2.0);boardroom.add(roomFloor);
  box(boardroom,[30,10,.5],mat("#dde1da"),[0,3,-13],false);
  box(boardroom,[.25,9,27],mat("#c2cbc5"),[-14.8,2.5,-1],false);box(boardroom,[.25,9,27],mat("#c2cbc5"),[14.8,2.5,-1],false);
  for(const x of [-12,-8,-4,0,4,8,12])box(boardroom,[.09,8.5,.14],dark,[x,2.4,-12.68],false);
  box(boardroom,[30,.45,27],white,[0,8.5,-1],false);
  const featureWall=mat("#18372d",.78);box(boardroom,[21,7.4,.45],featureWall,[0,2.85,-12.35],false);
  box(boardroom,[15.2,5.0,.26],dark,[0,4.15,-12.05],false);
  const offScreen=mat("#07120f",.28,.12);box(boardroom,[14.72,4.55,.05],offScreen,[0,4.15,-11.88],false);
  const championshipMap=textTexture(["CREATOR","CHAMPIONSHIP"],{width:1400,height:680,fontSize:132,accent:"#dfc37e"});
  const screen=plane(boardroom,14.35,4.20,new THREE.MeshBasicMaterial({map:championshipMap,toneMapped:false}),[0,4.15,-11.80]);
  screen.visible=false;
  // Side columns, ceiling lighting and discreet edge strips frame the screen.
  for(const x of [-10.8,10.8])box(boardroom,[.38,7.3,.55],gold,[x,2.85,-11.75],false);
  for(const x of [-7,-3.5,0,3.5,7]){
    const lamp=box(boardroom,[1.2,.09,.55],mat("#f6e8c9",.34),[x,7.55,-4.4],false);
    (lamp.material as THREE.MeshStandardMaterial).emissive=new THREE.Color("#f3dcad");(lamp.material as THREE.MeshStandardMaterial).emissiveIntensity=.28;
  }
  const boardGlow=new THREE.PointLight(0x75ffb0,0,24,1.8);boardGlow.position.set(0,4.4,-8.5);boardroom.add(boardGlow);
  // Meeting table is off-axis, so it never blocks the team or the championship sign.
  box(boardroom,[6.8,.24,2.5],wood,[-9.0,-.72,-5.7],false);
  for(const x of [-11.8,-6.2])for(const z of [-6.6,-4.8])box(boardroom,[.18,1.3,.18],dark,[x,-1.35,z],false);

  const names:DinnerSpeaker[]=["bruno","martina","tomas","valentina","ernesto"];
  const actors:CastRig[]=[];
  names.forEach(name=>{
    const actor=createDiner(name,0,0,0,false,true,false,false,false,true,name==="martina"||name==="valentina",true,name==="martina"||name==="valentina");
    actor.root.scale.setScalar(.72);scene.add(actor.root);actors.push(actor);
  });
  const mora=createMora(0,0);mora.root.scale.setScalar(.72);scene.add(mora.root);actors.push(mora);
  const creator=createCreator(0,0);creator.root.scale.setScalar(.72);scene.add(creator.root);
  const revealLight=boardGlow;
  scene.add(creator.root);
  exterior.visible=true;lobby.visible=false;boardroom.visible=false;
  return {scene,exterior,lobby,boardroom,actors,creator,screen,revealLight};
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
function frameCamera(camera:THREE.PerspectiveCamera,actor:CastRig|ExtraRig|undefined,shot:string){
  if(shot==="exterior-wide"){
    camera.position.set(0,4.4,19);camera.lookAt(0,2.0,-7.3);camera.fov=48;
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
    const x=pkg.width*.065,y=pkg.height*.36,w=pkg.width*.87,h=pkg.height*.27;
    ctx.fillStyle="rgba(5,23,21,.84)";ctx.fillRect(x,y,w,h);ctx.strokeStyle="#dfc37e";ctx.lineWidth=2*scale;ctx.strokeRect(x,y,w,h);
    ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#dfc37e";ctx.font="900 "+Math.round(22*scale)+"px Arial";
    ctx.fillText("INGREDORA ORIGINALS",pkg.width/2,pkg.height*.415);
    ctx.fillStyle="#fffaf0";ctx.font="900 "+Math.round(51*scale)+"px Arial Black,Arial";
    ctx.fillText("ENTRE PARTIDAS",pkg.width/2,pkg.height*.515);
    ctx.fillStyle="#f0d18b";ctx.font="900 "+Math.round(25*scale)+"px Arial";
    ctx.fillText("CAPÍTULO 8 · EL CREATOR CHAMPIONSHIP",pkg.width/2,pkg.height*.59);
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
    ctx.fillStyle="#f0d18b";ctx.font="900 "+Math.round(24*scale)+"px Arial";
    ctx.fillText("CAPÍTULO 8 · EL CREATOR CHAMPIONSHIP",pkg.width/2,pkg.height*.535);
    ctx.font="900 "+Math.round(34*scale)+"px Arial";ctx.fillText("CONTINUARÁ…",pkg.width/2,pkg.height*.665);ctx.restore();
  }
}
export async function renderEntrePartidasChampionshipToMP4(pkg:ChampionshipPackage,onProgress:(progress:ChampionshipProgress)=>void,signal?:AbortSignal):Promise<Blob>{
  if(pkg.schemaVersion!==1||pkg.engineVersion!=="entre-partidas-championship-1.0.0"||pkg.chapterNumber!==8||pkg.chapterTitle!=="El Creator Championship")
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
