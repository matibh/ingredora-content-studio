import * as THREE from "three";
import {
  BufferTarget, CanvasSource, Output, Quality, Mp4OutputFormat, getFirstEncodableVideoCodec,
} from "mediabunny";
import { createDiner, type DinnerSpeaker, type DinerRig } from "./entrePartidasDinner";
import {
  drawCaptions,
  type BlackoutCue,
  type BlackoutSpeaker,
} from "./entrePartidasBlackout";

type MoraRig = {
  name: "mora";
  root: THREE.Group;
  head: THREE.Group;
  mouth: THREE.Mesh;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  x: number;
  z: number;
};
type EventActor = DinerRig | MoraRig;

export type EventPackage = {
  schemaVersion: 1;
  engineVersion: "entre-partidas-event-1.0.0";
  id: string;
  title: string;
  chapterNumber: 4;
  chapterTitle: string;
  outputFileName: string;
  createdAt: string;
  fps: number;
  width: number;
  height: number;
  durationSeconds: number;
  endCardStart: number;
  dialogue: BlackoutCue[];
};
export type EventProgress = { frame: number; totalFrames: number; percent: number };

const mat = (color: string, roughness = .82, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });
const box = (
  parent: THREE.Object3D,
  size: [number, number, number],
  material: THREE.Material,
  pos: [number, number, number],
  cast = true,
) => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...pos); mesh.castShadow = cast; mesh.receiveShadow = true;
  parent.add(mesh); return mesh;
};
const rod = (parent: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3,
  radius: number, material: THREE.Material) => {
  const d = b.clone().sub(a);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, d.length(), 10), material);
  mesh.position.copy(a.clone().add(b).multiplyScalar(.5));
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  parent.add(mesh); return mesh;
};

function logoTexture() {
  const canvas = document.createElement("canvas"); canvas.width = 1024; canvas.height = 320;
  const ctx = canvas.getContext("2d"); if (!ctx) throw new Error("No se pudo crear el logo del evento.");
  const gradient = ctx.createLinearGradient(0, 0, 1024, 320);
  gradient.addColorStop(0, "#142e27"); gradient.addColorStop(.58, "#245541"); gradient.addColorStop(1, "#102820");
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, 1024, 320);
  ctx.strokeStyle = "#d7e8ad"; ctx.lineWidth = 12; ctx.strokeRect(18, 18, 988, 284);
  ctx.fillStyle = "#fffaf0"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = "900 154px Arial"; ctx.fillText("INGREDORA", 512, 137);
  ctx.fillStyle = "#e6c981"; ctx.font = "800 48px Arial"; ctx.fillText("EN VIVO", 512, 248);
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  return map;
}
function logoPatch(parent: THREE.Object3D, logo: THREE.Texture, w: number, h: number, pos: [number, number, number]) {
  const patch = new THREE.Group(); patch.position.set(...pos);
  patch.add(new THREE.Mesh(new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: logo, side: THREE.DoubleSide, toneMapped: false })));
  parent.add(patch); return patch;
}
function creatorCap(logo: THREE.Texture) {
  const cap = new THREE.Group();
  box(cap, [.78, .28, .66], mat("#234d3d", .72), [0, .14, 0]);
  box(cap, [.82, .075, .45], mat("#17362c", .76), [0, .015, .16]);
  box(cap, [.78, .07, .27], mat("#234d3d", .76), [0, .045, -.12]);
  logoPatch(cap, logo, .42, .14, [0, .15, .34]);
  return cap;
}

function makeStandingMora(x: number, z: number): MoraRig {
  const root = new THREE.Group(); root.position.set(x, -1.92, z);
  const skin = mat("#925d47", .86), hair = mat("#211915", .98);
  const dress = mat("#783f98", .72), dressShade = mat("#5d2e78", .78);
  const shoe = mat("#2a2630", .62), gold = mat("#d7ad55", .42, .55);
  box(root, [.88, 1.30, .56], dress, [0, 2.05, -.035]);
  box(root, [.84, .38, .60], dressShade, [0, 1.34, .02]);
  const makeLeg = (side: number) => {
    const leg = new THREE.Group(); leg.position.set(side * .23, .82, .025); root.add(leg);
    box(leg, [.30, .72, .39], skin, [0, 0, 0]);
    box(leg, [.28, .58, .34], skin, [0, -.41, .025]);
    box(leg, [.32, .18, .48], shoe, [0, -.91, .14]);
  };
  makeLeg(-1); makeLeg(1);
  const head = new THREE.Group(); head.position.set(0, 3.02, .02); root.add(head);
  box(head, [.78, .84, .70], skin, [0, 0, 0]);
  box(head, [.90, .68, .79], hair, [0, .28, -.16]);
  box(head, [.84, .11, .075], hair, [0, .31, .40], false);
  const curls: Array<[number, number, number, number]> = [
    [-.40,.48,.53,.20],[-.22,.60,.48,.22],[0,.65,.46,.22],[.22,.60,.48,.22],[.40,.48,.53,.20],
    [-.46,.22,.49,.18],[.46,.22,.49,.18],[-.43,-.04,.47,.18],[.43,-.04,.47,.18],
    [-.30,.72,.24,.22],[-.08,.78,.22,.22],[.18,.75,.22,.22],[.38,.66,.19,.20],
    [-.38,.66,-.22,.22],[-.18,.78,-.28,.22],[.08,.80,-.28,.22],[.32,.70,-.24,.22],
  ];
  curls.forEach(([cx, cy, cz, size]) => box(head, [size, size, size], hair, [cx, cy, cz], false));
  const ivory = mat("#fff5e8", .5), pupil = mat("#211a18", .65);
  for (const side of [-1, 1]) {
    box(head, [.14, .09, .022], ivory, [side * .17, .04, .356], false);
    box(head, [.052, .068, .016], pupil, [side * .17, .035, .372], false);
    box(head, [.15, .026, .016], hair, [side * .17, .15, .35], false);
    const earring = new THREE.Mesh(new THREE.SphereGeometry(.055, 10, 8), gold);
    earring.position.set(side * .42, -.20, .16); head.add(earring);
  }
  const mouth = box(head, [.25, .085, .035], mat("#a92742", .48), [0, -.25, .365], false);
  box(head, [.18, .018, .012], mat("#6f1d31", .5), [0, -.29, .37], false);
  const makeArm = (side: number) => {
    const pivot = new THREE.Group(); pivot.position.set(side * .50, 2.52, .02); root.add(pivot);
    box(pivot, [.22, .48, .22], skin, [side * .02, -.20, .03]);
    box(pivot, [.19, .46, .20], skin, [side * .03, -.64, .075]);
    box(pivot, [.19, .16, .19], skin, [side * .03, -.91, .10]);
    return pivot;
  };
  const leftArm = makeArm(-1), rightArm = makeArm(1);
  root.traverse(object => {
    if (object instanceof THREE.Mesh) { object.castShadow = false; object.receiveShadow = false; }
  });
  return { name: "mora", root, head, mouth, leftArm, rightArm, x, z };
}

type AudienceRig = { root: THREE.Group; head: THREE.Group; leftArm: THREE.Group; rightArm: THREE.Group; phase: number; baseY: number; child: boolean; };
type WinnerRig = { root: THREE.Group; head: THREE.Group; leftArm: THREE.Group; rightArm: THREE.Group; cap: THREE.Group; jacket: THREE.Group; };
type EventSet = {
  scene: THREE.Scene; entry: THREE.Group; stage: THREE.Group; actors: EventActor[];
  audience: AudienceRig[]; winner: WinnerRig; prizeDisplay: THREE.Group;
  lights: THREE.SpotLight[]; logo: THREE.Texture;
};
function makeWinner(x: number, z: number, logo: THREE.Texture): WinnerRig {
  const root = new THREE.Group(); root.position.set(x, -1.92, z);
  const skin=mat("#c98f70",.88),hair=mat("#3a2925",.96),shirt=mat("#8a5d86",.9),pants=mat("#4c535d",.88),shoes=mat("#292d32",.62);
  box(root,[.78,1.12,.56],shirt,[0,2.04,-.04]); box(root,[.72,.48,.56],pants,[0,1.28,.02]);
  for(const side of [-1,1]){box(root,[.28,.64,.38],pants,[side*.20,.69,.03]);box(root,[.26,.54,.34],pants,[side*.20,.15,.045]);box(root,[.32,.17,.46],shoes,[side*.20,-.14,.14]);}
  const head=new THREE.Group();head.position.set(0,3.02,.02);root.add(head);
  box(head,[.76,.82,.68],skin,[0,0,0]);box(head,[.82,.25,.72],hair,[0,.34,-.025]);
  box(head,[.15,.46,.42],hair,[-.34,.02,-.02]);box(head,[.15,.46,.42],hair,[.34,.02,-.02]);
  for(const side of [-1,1]){box(head,[.13,.085,.022],mat("#fff5e8",.48),[side*.17,.04,.348],false);box(head,[.05,.064,.016],mat("#211a18",.62),[side*.17,.035,.366],false);}
  box(head,[.19,.045,.025],mat("#713b37",.5),[0,-.25,.36],false);
  const makeArm=(side:number)=>{const pivot=new THREE.Group();pivot.position.set(side*.48,2.48,.02);root.add(pivot);box(pivot,[.22,.48,.22],skin,[side*.02,-.20,.03]);box(pivot,[.19,.44,.20],skin,[side*.03,-.63,.075]);box(pivot,[.18,.16,.18],skin,[side*.03,-.91,.10]);return pivot;};
  const leftArm=makeArm(-1),rightArm=makeArm(1);
  const cap=creatorCap(logo);cap.position.set(0,.48,-.01);cap.visible=false;head.add(cap);
  const jacket=new THREE.Group();jacket.visible=false;const green=mat("#234d3d",.82),edge=mat("#d7e8ad",.66);
  box(jacket,[.86,1.18,.62],green,[0,2.05,-.045]);box(jacket,[.29,.86,.40],green,[-.55,2.18,-.015]);box(jacket,[.29,.86,.40],green,[.55,2.18,-.015]);box(jacket,[.035,.96,.025],edge,[0,2.03,.273],false);logoPatch(jacket,logo,.34,.13,[0,2.18,.284]);root.add(jacket);
  return {root,head,leftArm,rightArm,cap,jacket};
}
function createAudienceMember(stage:THREE.Group,row:number,col:number,index:number):AudienceRig{
  const child=(row===0&&(col===1||col===4))||(row===1&&col===5),woman=index%3===1||index%7===3;
  const scale=child ? .68 : [.86,.91,.88,.94][index%4];
  const x=-6.1+col*2.02+(row%2)*.30,z=4.6+row*2.25;
  // Most people face the stage, while a few are naturally turned toward neighbors or the aisle.
  const facingAngle=index%6===0?-.55:index%6===3?.48:((index%5)-2)*.12;
  const root=new THREE.Group();root.position.set(x,-2.02,z);root.rotation.y=Math.PI+facingAngle;root.scale.setScalar(scale);stage.add(root);
  const seat=mat(index%2?"#354044":"#46504f",.9);box(root,[1.38,.18,.76],seat,[0,.40,0],false);box(root,[1.38,.76,.13],seat,[0,.83,-.28],false);
  const skins=["#bd8668","#d9a27f","#8f624b","#e0b18e","#a96f52","#efc3a0"],shirts=["#547e79","#9b765c","#657b9d","#8b6c8f","#8e8b65","#42665a","#aa624e","#b5a06d"],hairs=["#30251f","#514037","#23272b","#b4a08a","#6b3f2d","#27242b"];
  const skin=mat(skins[index%skins.length],.9),clothes=mat(shirts[(index*3+row)%shirts.length],.94),hair=mat(hairs[(index*5+col)%hairs.length],.98),shoulder=woman ? .66 : .74;
  box(root,[shoulder,.78,.44],clothes,[0,1.10,.10]);box(root,[.52,.18,.48],mat("#42474a",.94),[0,.62,.07]);
  for(const side of [-1,1]){box(root,[.23,.48,.36],mat("#30363a",.9),[side*.20,.34,.20]);box(root,[.25,.14,.42],mat("#252a2d",.7),[side*.20,.10,.29]);}
  const head=new THREE.Group();head.position.set(0,1.78,.13);root.add(head);const hw=child?.40:.48;
  box(head,[hw,child ? .46 : .54,.43],skin,[0,0,0]);box(head,[hw+.055,.17,.46],hair,[0,.22,-.015]);
  if(woman){box(head,[.14,.46,.30],hair,[-hw*.42,-.08,-.20]);box(head,[.14,.46,.30],hair,[hw*.42,-.08,-.20]);if(index%2===0)box(head,[.22,.26,.27],hair,[.15,-.08,-.37]);}
  else{box(head,[.15,.25,.25],hair,[-hw*.38,.16,.12]);if(index%4===0)box(head,[.19,.12,.18],hair,[.18,.29,.05]);}
  for(const side of [-1,1]){box(head,[.075,.06,.018],mat("#f8eee1",.52),[side*hw*.20,.02,.222],false);box(head,[.028,.048,.012],mat("#27211e",.62),[side*hw*.20,.02,.236],false);}
  box(head,[.10,.035,.035],mat("#9d6458",.72),[0,-.15,.235],false);
  const leftArm=new THREE.Group();leftArm.position.set(-shoulder*.56,1.43,.10);root.add(leftArm);
  const rightArm=new THREE.Group();rightArm.position.set(shoulder*.56,1.43,.10);root.add(rightArm);
  for(const [arm,side] of [[leftArm,-1],[rightArm,1]] as Array<[THREE.Group,number]>){box(arm,[.18,.43,.18],clothes,[side*.025,-.20,0]);box(arm,[.15,.37,.15],skin,[side*.03,-.57,.035]);box(arm,[.15,.14,.16],skin,[side*.03,-.82,.06]);}
  return {root,head,leftArm,rightArm,phase:index*.83,baseY:-2.02,child};
}
function animateAudience(audience:AudienceRig[],time:number,applauding:boolean){
  audience.forEach((person,index)=>{const phase=person.phase,idle=Math.sin(time*(person.child?1.25:.78)+phase);person.root.position.y=person.baseY+idle*(person.child?.018:.009);person.root.rotation.z=Math.sin(time*.55+phase)*.008;person.head.rotation.y=Math.sin(time*.72+phase)*.17+(index%6===0?.18:index%6===3?-.14:0);person.head.rotation.x=Math.sin(time*.53+phase)*.05;const clap=Math.sin(time*11.5+phase)*.12,active=applauding&&index%5!==2;person.leftArm.rotation.z=active?-.72-clap:-.045-Math.sin(time*.9+phase)*.035;person.rightArm.rotation.z=active?.72+clap:.045+Math.sin(time*.88+phase)*.035;person.leftArm.rotation.x=active?-.10:Math.sin(time*.8+phase)*.025;person.rightArm.rotation.x=active?-.10:Math.sin(time*.82+phase+.7)*.025;});
}
function animateWinner(winner:WinnerRig,time:number,awarded:boolean){
  winner.root.position.y=-1.92+Math.sin(time*.8)*.006;winner.head.rotation.y=Math.sin(time*.5)*.035;winner.leftArm.rotation.z=awarded?-.05+Math.sin(time*1.2)*.025:-.28;winner.rightArm.rotation.z=awarded?.05+Math.sin(time*1.15+.8)*.025:.28;
}

function buildEventSet(): EventSet {
  const scene = new THREE.Scene(); scene.background = new THREE.Color("#0c121a");
  const entry = new THREE.Group(); scene.add(entry);
  const stage = new THREE.Group(); scene.add(stage);
  const logo = logoTexture();

  // Exterior entrance: a separate venue, not the approved apartment building.
  const facade = mat("#303a3c", .9), trim = mat("#b89b65", .55, .3), glass = mat("#182a30", .2, .18);
  box(entry, [16, 10, .8], facade, [0, 3.1, -7.6], false);
  box(entry, [16.4, .28, 1.0], trim, [0, 8.2, -7.1], false);
  box(entry, [4.8, 5.7, .16], glass, [0, 1.55, -7.13], false);
  for (const x of [-1.15, 1.15]) box(entry, [.075, 5.4, .08], trim, [x, 1.55, -7.02], false);
  box(entry, [2.35, .10, .08], trim, [0, 1.55, -7.01], false);
  const entrySign = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 2.0),
    new THREE.MeshBasicMaterial({ map: logo, toneMapped: false }));
  entrySign.position.set(0, 5.75, -7.05); entry.add(entrySign);
  box(entry, [13, .16, 5], mat("#45484a", .95), [0, -2.08, -3.2], false);
  const entryGlow = new THREE.PointLight(0xffd28c, 42, 22, 1.7); entryGlow.position.set(0, 5.4, -3.2); entry.add(entryGlow);

  // Main stage and LED backdrop.
  box(stage, [16, .32, 9.2], mat("#263332", .52, .18), [0, -2.10, -3.45]);
  box(stage, [16, .22, .38], mat("#d0ad69", .42, .3), [0, -1.84, 1.05]);
  box(stage, [16, 8.4, .55], mat("#15231f", .84), [0, 2.15, -8.15], false);
  box(stage, [.36, 8.7, .75], mat("#c4a05c", .48, .32), [-7.9, 2.15, -7.88], false);
  box(stage, [.36, 8.7, .75], mat("#c4a05c", .48, .32), [7.9, 2.15, -7.88], false);
  const screenMaterial = new THREE.MeshBasicMaterial({ map: logo, toneMapped: false });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(10.8, 3.35), screenMaterial);
  screen.position.set(0, 4.20, -7.84); stage.add(screen);
  // Side panels give the stage depth and keep the logo readable in portrait framing.
  for (const x of [-6.55, 6.55]) {
    const panel = box(stage, [1.2, 4.9, .22], mat("#24483b", .46, .16), [x, 2.25, -7.72], false);
    const bars = mat("#d9bd79", .42, .18);
    for (let y = 0; y < 4; y++) box(stage, [.82, .10, .04], bars, [x, .75 + y * .62, -7.57], false);
    panel.userData.decorative = true;
  }
  // Expanded event truss, speaker towers and front steps give the stage a fuller live-show silhouette.
  const trussMetal = mat("#303b3b", .42, .55);
  rod(stage, new THREE.Vector3(-7.55, 6.65, -7.45), new THREE.Vector3(7.55, 6.65, -7.45), .12, trussMetal);
  rod(stage, new THREE.Vector3(-7.55, -1.65, -7.45), new THREE.Vector3(-7.55, 6.65, -7.45), .12, trussMetal);
  rod(stage, new THREE.Vector3(7.55, -1.65, -7.45), new THREE.Vector3(7.55, 6.65, -7.45), .12, trussMetal);
  for (let i = 0; i < 9; i++) {
    const x = -6.8 + i * 1.7;
    box(stage, [.48, .25, .34], mat("#222a2b", .42, .5), [x, 6.38, -7.25], false);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(.105, 16), new THREE.MeshBasicMaterial({color:i%2?"#f6d99b":"#b8e7e3",toneMapped:false}));
    lens.position.set(x, 6.18, -6.975); stage.add(lens);
  }
  for (const x of [-7.35, 7.35]) {
    const speaker = new THREE.Group(); speaker.position.set(x, -1.86, -1.35); stage.add(speaker);
    box(speaker, [.72, 2.75, .62], mat("#141a1c", .58), [0, 1.36, 0], false);
    for (const y of [.65, 1.35, 2.02]) {
      const cone = new THREE.Mesh(new THREE.CircleGeometry(.19, 18), mat("#515b5b", .52, .28));
      cone.position.set(0, y, .32); speaker.add(cone);
    }
  }
  for (let step = 0; step < 3; step++) {
    box(stage, [4.2, .18, .58], mat(step % 2 ? "#2a493e" : "#b7955c", .62, .12),[0,-1.86-step*.16,1.08+step*.48],false);
  }

  // Stage floor strips and restrained warm/cyan practicals.
  for (let i = 0; i < 11; i++) {
    const x = -7.0 + i * 1.4;
    box(stage, [.055, .035, 8.0], mat(i % 2 ? "#2e6955" : "#b99a5d", .5, .25), [x, -1.91, -3.5], false);
  }
  // Host lectern, with a clear front face and a small logo panel.
  const lectern = new THREE.Group(); lectern.position.set(-6.15, -2.0, -2.2); stage.add(lectern);
  box(lectern, [1.05, 1.42, .78], mat("#17382c", .58), [0, .72, 0]);
  logoPatch(lectern, logo, .82, .25, [0, .88, .402]);
  const mic = new THREE.Group(); mic.position.set(0, 1.55, .15); lectern.add(mic);
  rod(mic, new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, .62, 0), .035, mat("#252b2d", .48, .42));
  const micHead = new THREE.Mesh(new THREE.SphereGeometry(.095, 12, 10), mat("#687477", .38, .48));
  micHead.position.set(0, .68, 0); mic.add(micHead);

  // Diverse audience: adults, women, men and children with distinct silhouettes and idle motion.
  const audience: AudienceRig[] = [];
  let audienceIndex = 0;
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 7; col++) {
      audience.push(createAudienceMember(stage, row, col, audienceIndex));
      audienceIndex++;
    }
  }
  // Five creators retain their approved rigs. Martina and Valentina wear sleeveless tank tops.
  const creatorNames: DinnerSpeaker[] = ["bruno","martina","tomas","valentina","ernesto"];
  const positions: Array<[number, number]> = [[-2.65,-2.45],[-1.33,-2.45],[0,-2.45],[1.33,-2.45],[2.65,-2.45]];
  const actors: EventActor[] = creatorNames.map((name,index) => {
    const [x,z] = positions[index],sleeveless=name==="martina"||name==="valentina";
    const actor=createDiner(name,x,z,0,false,true,false,false,false,true,sleeveless);
    actor.root.scale.setScalar(.80);stage.add(actor.root);
    const cap=creatorCap(logo);cap.position.set(0,.47,-.02);actor.head.add(cap);
    return actor;
  });
  const mora=makeStandingMora(-3.75,-3.05);mora.root.scale.setScalar(.80);stage.add(mora.root);actors.push(mora);
  // Public winner receives the official green cap and branded jacket in the opening shot.
  const winner=makeWinner(-5.15,-4.15,logo);winner.root.scale.setScalar(.82);stage.add(winner.root);
  const prizeDisplay=new THREE.Group();prizeDisplay.position.set(-6.55,-2.02,-4.35);stage.add(prizeDisplay);
  box(prizeDisplay,[1.15,1.04,.92],mat("#17382c",.62),[0,.52,0]);
  box(prizeDisplay,[1.23,.10,1.0],mat("#d2b16e",.38,.3),[0,1.08,0]);
  logoPatch(prizeDisplay,logo,.72,.22,[0,.62,.468]);
  const foldedJacket=new THREE.Group();foldedJacket.position.set(0,1.20,0);prizeDisplay.add(foldedJacket);
  box(foldedJacket,[.82,.18,.54],mat("#234d3d",.82),[0,.08,0]);
  box(foldedJacket,[.24,.14,.24],mat("#2c614b",.82),[-.26,.22,.02]);
  box(foldedJacket,[.24,.14,.24],mat("#2c614b",.82),[.26,.22,.02]);
  const prizeCap=creatorCap(logo);prizeCap.position.set(0,.30,.08);foldedJacket.add(prizeCap);

  const lights: THREE.SpotLight[] = [];
  for (const [x, color] of [[-5.2,0xffd18b],[-1.8,0xc0e5e5],[1.8,0xd9e8bd],[5.2,0xffd18b]] as Array<[number,number]>) {
    const light = new THREE.SpotLight(color, 220, 24, Math.PI / 5.2, .55, 1.4);
    light.position.set(x, 7.2, -3.0); light.target.position.set(x * .45, -1.2, -3.3);
    stage.add(light, light.target); lights.push(light);
  }
  const frontFill = new THREE.DirectionalLight(0xffe4bd, 1.65); frontFill.position.set(-2, 7, 6); stage.add(frontFill);
  const ambient = new THREE.HemisphereLight(0xb8d3e4, 0x252b2b, 1.45); stage.add(ambient);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), mat("#111b20", .94));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, -2.18, 5.5); stage.add(floor);
  entry.visible = true; stage.visible = false;
  return { scene, entry, stage, actors, audience, winner, prizeDisplay, lights, logo };
}

function actorByName(actors: EventActor[], name: BlackoutSpeaker) {
  return actors.find(actor => actor.name === name);
}
function animateActors(actors: EventActor[], cue: BlackoutCue | undefined, time: number) {
  actors.forEach((actor,index) => {
    const talking = actor.name === cue?.speaker;
    const phase = index * .81;
    const progress = cue ? Math.max(0,Math.min(.999,(time-cue.start)/Math.max(.1,cue.end-cue.start))) : 0;
    const syllables = cue?.text.toLowerCase().match(/[aeiouáéíóúü]/g)?.length ?? 2;
    const mouthOpen = talking ? .035 + Math.pow(Math.max(0,Math.sin(progress*Math.max(2,syllables)*Math.PI*2)),.8)*.40 : .025;
    actor.mouth.scale.set(1,mouthOpen,1);
    actor.head.rotation.y = THREE.MathUtils.lerp(actor.head.rotation.y,
      cue?.look === actor.name ? (actor.name === "bruno" ? -.045 : .045) : Math.sin(time*.37+phase)*.015,.12);
    actor.head.rotation.x = talking ? Math.sin(time*3.1+phase)*.022 : Math.sin(time*.62+phase)*.009;
    actor.leftArm.rotation.z = talking ? -.08-Math.sin(time*1.9+phase)*.07 : -.018;
    actor.rightArm.rotation.z = talking ? .075+Math.sin(time*2+phase)*.075 : .018;
    actor.leftArm.rotation.x = talking ? .035+Math.sin(time*2.2+phase)*.025 : 0;
    actor.rightArm.rotation.x = talking ? -.035+Math.sin(time*2+phase)*.025 : 0;
    actor.root.position.y = -1.92 + Math.sin(time*.72+phase)*.0035;
  });
}
function frameEventCamera(camera: THREE.PerspectiveCamera, actor: EventActor | undefined, group: boolean, exterior: boolean, winnerShot = false) {
  if (exterior) {
    camera.position.set(0, 3.8, 15.6); camera.lookAt(0, 2.2, -7.2); camera.fov = 55;
  } else if (winnerShot) {
    camera.position.set(-4.75, 3.35, 6.45); camera.lookAt(-4.65, 1.28, -4.05); camera.fov = 46;
  } else if (group || !actor) {
    camera.position.set(-.25, 5.25, 19.2); camera.lookAt(-.25, 1.48, -1.95); camera.fov = 61;
  } else {
    camera.position.set(actor.x * .72, 2.9, actor.z + 7.4);
    camera.lookAt(actor.x, 1.22, actor.z); camera.fov = 37;
  }
  camera.updateProjectionMatrix();
}
function drawEventBranding(ctx: CanvasRenderingContext2D, pkg: EventPackage, time: number) {
  const scale = pkg.width / 720;
  if (time >= .20 && time < 3.45) {
    const alpha = Math.max(0,Math.min(1,(time-.20)/.25,(3.45-time)/.30));
    ctx.save(); ctx.globalAlpha = alpha;
    const x=pkg.width*.07,y=pkg.height*.355,w=pkg.width*.86,h=pkg.height*.285;
    ctx.fillStyle="rgba(4,10,18,.80)";ctx.fillRect(x,y,w,h);
    ctx.strokeStyle="rgba(215,232,173,.86)";ctx.lineWidth=2*scale;ctx.strokeRect(x,y,w,h);
    ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#d7e8ad";
    ctx.font="900 "+Math.round(24*scale)+"px Arial";ctx.fillText("INGREDORA ORIGINALS",pkg.width/2,pkg.height*.405);
    ctx.fillStyle="#fffaf0";ctx.font="900 "+Math.round(52*scale)+"px Arial Black,Arial";
    ctx.fillText("ENTRE PARTIDAS",pkg.width/2,pkg.height*.505);
    ctx.fillStyle="#f0d18b";ctx.font="900 "+Math.round(25*scale)+"px Arial";
    ctx.fillText("CAPÍTULO 4 · EL EVENTO",pkg.width/2,pkg.height*.595);
    ctx.restore();
  }
  if (time >= pkg.endCardStart) {
    const alpha=Math.max(0,Math.min(1,(time-pkg.endCardStart)/.5));
    ctx.save();ctx.globalAlpha=alpha;
    const veil=ctx.createLinearGradient(0,0,0,pkg.height);
    veil.addColorStop(0,"rgba(9,19,17,.97)");veil.addColorStop(.55,"rgba(15,34,26,.99)");veil.addColorStop(1,"rgba(5,12,10,1)");
    ctx.fillStyle=veil;ctx.fillRect(0,0,pkg.width,pkg.height);
    ctx.strokeStyle="rgba(215,232,173,.68)";ctx.lineWidth=2*scale;
    ctx.strokeRect(pkg.width*.10,pkg.height*.22,pkg.width*.80,pkg.height*.56);
    ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#d7e8ad";
    ctx.font="900 "+Math.round(22*scale)+"px Arial";ctx.fillText("INGREDORA ORIGINALS",pkg.width/2,pkg.height*.31);
    ctx.fillStyle="#fffaf0";ctx.font="900 "+Math.round(58*scale)+"px Arial Black,Arial";
    ctx.fillText("ENTRE PARTIDAS",pkg.width/2,pkg.height*.435);
    ctx.fillStyle="#f0d18b";ctx.font="900 "+Math.round(24*scale)+"px Arial";
    ctx.fillText("CAPÍTULO 4 · EL EVENTO",pkg.width/2,pkg.height*.54);
    ctx.font="900 "+Math.round(34*scale)+"px Arial";ctx.fillText("CONTINUARÁ…",pkg.width/2,pkg.height*.66);
    ctx.restore();
  }
}

export async function renderEntrePartidasEventToMP4(
  pkg: EventPackage,
  onProgress: (progress: EventProgress) => void,
  signal?: AbortSignal,
): Promise<Blob> {
  if (pkg.schemaVersion !== 1 || pkg.engineVersion !== "entre-partidas-event-1.0.0" ||
      pkg.chapterNumber !== 4 || pkg.chapterTitle !== "El evento")
    throw new Error("El paquete de T2E4 no es compatible con este renderer.");
  if (pkg.width !== 720 || pkg.height !== 1280 || pkg.fps !== 30)
    throw new Error("T2E4 requiere 720×1280 a 30 FPS.");
  if (!pkg.dialogue.length || pkg.durationSeconds <= 0 ||
      pkg.dialogue.some(cue => cue.end <= cue.start))
    throw new Error("El capítulo necesita diálogos y una duración válida.");

  const format = new Mp4OutputFormat({ fastStart: "in-memory" });
  const quality = new Quality({ bitrate: 6_500_000 });
  const codec = await getFirstEncodableVideoCodec(format.getSupportedVideoCodecs(),
    { width: pkg.width, height: pkg.height, frameRate: pkg.fps, quality });
  if (!codec) throw new Error("El navegador de render no tiene un codificador MP4 compatible.");

  const renderScale=.75, renderWidth=Math.round(pkg.width*renderScale), renderHeight=Math.round(pkg.height*renderScale);
  const renderer = new THREE.WebGLRenderer({ antialias:false,alpha:false,powerPreference:"high-performance" });
  renderer.setSize(renderWidth,renderHeight,false);renderer.setPixelRatio(1);renderer.shadowMap.enabled=false;
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04;
  const set=buildEventSet();
  const camera=new THREE.PerspectiveCamera(48,pkg.width/pkg.height,.1,100);
  const desired=new THREE.PerspectiveCamera(48,pkg.width/pkg.height,.1,100);
  const canvas=document.createElement("canvas");canvas.width=pkg.width;canvas.height=pkg.height;
  const ctx=canvas.getContext("2d");if(!ctx)throw new Error("No se pudo crear el lienzo de T2E4.");
  const target=new BufferTarget(),output=new Output({format,target});
  const video=new CanvasSource(canvas,{codec,quality});output.addVideoTrack(video,{frameRate:pkg.fps});
  output.setMetadataTags({title:pkg.title,artist:"Ingredora — Entre Partidas",date:new Date(pkg.createdAt)});
  const totalFrames=Math.round(pkg.durationSeconds*pkg.fps),storyStart=pkg.dialogue[0].start;
  const awardCue=pkg.dialogue.find(item=>item.id==="01-mora-premio");
  let started=false,previous="";
  try {
    await output.start();started=true;
    for(let frame=0;frame<totalFrames;frame++){
      if(signal?.aborted)throw new Error("Render cancelado.");
      const time=frame/pkg.fps;
      const cue=pkg.dialogue.find(item=>time>=item.start&&time<=item.end);
      const held=cue?undefined:pkg.dialogue.reduce<BlackoutCue|undefined>((latest,item)=>item.end<time?item:latest,undefined);
      const shot=cue?.shot??held?.shot??"group";
      const exterior=time<storyStart;
      set.entry.visible=exterior;set.stage.visible=!exterior;
      if(!exterior){
        set.lights.forEach((light,index)=>{light.intensity=220+Math.sin(time*1.7+index)*8;});
        set.actors.forEach(actor=>{actor.root.visible=true;});
      }
      animateActors(set.actors,cue??held,time);
      const awarded=awardCue?time>=awardCue.end:false;
      set.prizeDisplay.visible=!awarded;set.winner.cap.visible=awarded;set.winner.jacket.visible=awarded;
      animateWinner(set.winner,time,awarded);
      const applauding=Boolean(awardCue&&time>=awardCue.start&&time<awardCue.end+2.2);
      animateAudience(set.audience,time,applauding);
      const winnerShot=shot==="winner";
      const subject=cue&&!winnerShot?actorByName(set.actors,cue.speaker):undefined;
      frameEventCamera(desired,subject,shot==="group"||shot==="wide",exterior,winnerShot);
      const shotId=exterior?"entry":winnerShot?"winner":(cue?.shot??held?.shot??shot);
      // Hard cut to the next speaker. Do not zoom out or interpolate the camera between characters.
      if(shotId!==previous||frame===0){
        camera.position.copy(desired.position);camera.quaternion.copy(desired.quaternion);camera.fov=desired.fov;previous=shotId;
      }
      camera.updateProjectionMatrix();
      renderer.render(set.scene,camera);
      ctx.filter="saturate(1.24) sepia(.025) brightness(1.035) contrast(1.035)";
      ctx.drawImage(renderer.domElement,0,0,pkg.width,pkg.height);ctx.filter="none";
      drawCaptions(ctx,pkg,time);
      drawEventBranding(ctx,pkg,time);
      await video.add(time,1/pkg.fps);
      if(frame%8===0||frame===totalFrames-1)
        onProgress({frame:frame+1,totalFrames,percent:Math.round((frame+1)/totalFrames*100)});
    }
    video.close();await output.finalize();
    if(!target.buffer?.byteLength)throw new Error("El render terminó sin generar el MP4.");
    return new Blob([target.buffer],{type:"video/mp4"});
  }catch(error){
    if(started&&output.state!=="finalized"&&output.state!=="canceled")await output.cancel().catch(()=>undefined);
    throw error instanceof Error?error:new Error("Falló el render de T2E4.");
  }finally{
    renderer.dispose();
    set.scene.traverse(object=>{
      if(!(object instanceof THREE.Mesh))return;
      object.geometry.dispose();const material=object.material;
      if(Array.isArray(material))material.forEach(item=>item.dispose());else material.dispose();
    });
  }
}
