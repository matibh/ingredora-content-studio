import * as THREE from "three";
import {
  BufferTarget, CanvasSource, Output, Quality, Mp4OutputFormat, getFirstEncodableVideoCodec,
} from "mediabunny";
import { createDiner, type DinnerSpeaker, type DinerRig } from "./entrePartidasDinner";
import { drawCaptions, type BlackoutCue, type BlackoutSpeaker } from "./entrePartidasBlackout";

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
type MoveActor = DinerRig | MoraRig;
export type CampaignPackage = {
  schemaVersion: 1;
  engineVersion: "entre-partidas-campaign-1.0.0";
  id: string;
  title: string;
  chapterNumber: 6;
  chapterTitle: "La campaña perfecta";
  outputFileName: string;
  createdAt: string;
  fps: number;
  width: number;
  height: number;
  durationSeconds: number;
  endCardStart: number;
  dialogue: BlackoutCue[];
};
export type CampaignProgress = { frame: number; totalFrames: number; percent: number };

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
function clearDayWindowTexture() {
  const canvas = document.createElement("canvas"); canvas.width = 800; canvas.height = 520;
  const ctx = canvas.getContext("2d"); if (!ctx) throw new Error("No se pudo crear el cielo de la ventana.");
  const sky = ctx.createLinearGradient(0, 0, 0, 520);
  sky.addColorStop(0, "#4aa9e6"); sky.addColorStop(.62, "#79c8f2"); sky.addColorStop(1, "#c1eaff");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 800, 520);
  // This secondary kitchen-side window shows only blue sky and clouds.
  // The single visible sun belongs exclusively to the panoramic rear façade.
  const cloud = (x: number, y: number, scale: number) => {
    ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale); ctx.fillStyle = "rgba(255,255,255,.88)";
    ctx.beginPath(); ctx.arc(0, 18, 35, Math.PI, 0); ctx.arc(39, 4, 43, Math.PI, 0);
    ctx.arc(82, 20, 31, Math.PI, 0); ctx.lineTo(112, 43); ctx.lineTo(-35, 43); ctx.closePath(); ctx.fill(); ctx.restore();
  };
  cloud(120, 170, 1.0); cloud(440, 290, .72);
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8;
  return texture;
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
  box(root, [.88, .38, .60], dressShade, [0, 1.34, .02]);
  const makeLeg = (side: number) => {
    const leg = new THREE.Group(); leg.position.set(side * .24, .82, .025); root.add(leg);
    // Mora's hips and both legs keep the same total width as her torso and skirt.
    box(leg, [.44, .72, .39], skin, [0, 0, 0]);
    box(leg, [.44, .58, .34], skin, [0, -.41, .025]);
    box(leg, [.44, .18, .48], shoe, [0, -.91, .14]);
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
    const pivot = new THREE.Group(); pivot.position.set(side * .62, 2.52, .02); root.add(pivot);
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



type LoftSet = {
  scene: THREE.Scene;
  stage: THREE.Group;
  actors: MoveActor[];
  sofaActors: DinerRig[];
  arcade: THREE.Group;
  studioProps: THREE.Group;
  lights: THREE.PointLight[];
  studioGlow: THREE.PointLight;
  logo: THREE.Texture;
};

function makePanoramicSky(stage: THREE.Group) {
  const canvas = document.createElement("canvas"); canvas.width = 1920; canvas.height = 900;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No se pudo crear el cielo panorámico.");
  const sky = ctx.createLinearGradient(0, 0, 0, 900);
  sky.addColorStop(0, "#368fda"); sky.addColorStop(.52, "#69b9ec"); sky.addColorStop(1, "#c6eaff");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 1920, 900);
  // One single visible sun across the entire panoramic wall.
  const glow = ctx.createRadialGradient(1530, 170, 10, 1530, 170, 190);
  glow.addColorStop(0, "rgba(255,249,213,1)");
  glow.addColorStop(.22, "rgba(255,239,174,.76)");
  glow.addColorStop(1, "rgba(255,239,174,0)");
  ctx.fillStyle = glow; ctx.fillRect(1300, 0, 460, 430);
  ctx.fillStyle = "#fff3bf"; ctx.beginPath(); ctx.arc(1530, 170, 62, 0, Math.PI * 2); ctx.fill();
  const cloud = (x: number, y: number, scale: number) => {
    ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
    ctx.fillStyle = "rgba(255,255,255,.84)";
    ctx.beginPath(); ctx.arc(0, 30, 62, Math.PI, 0); ctx.arc(75, 5, 78, Math.PI, 0);
    ctx.arc(150, 32, 58, Math.PI, 0); ctx.lineTo(210, 76); ctx.lineTo(-58, 76); ctx.closePath(); ctx.fill();
    ctx.restore();
  };
  cloud(110, 180, 1.12); cloud(790, 390, .82); cloud(1510, 565, .72);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8;
  const panorama = new THREE.Mesh(
    new THREE.PlaneGeometry(52, 25),
    new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide, toneMapped: false }),
  );
  panorama.position.set(0, 5.6, -27.0); stage.add(panorama);
}

function buildLoftSet(): LoftSet {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#858c8b");
  const stage = new THREE.Group(); scene.add(stage);
  const concrete = mat("#858c8b", .93);
  const concreteLight = mat("#a0a5a0", .94);
  const concreteDark = mat("#646e70", .9);
  const charcoal = mat("#20292b", .74);
  const glass = new THREE.MeshPhysicalMaterial({ color: "#b7e5f2", roughness: .16, metalness: .18, transparent: true, opacity: .34, transmission: .12 });
  const sun = new THREE.DirectionalLight(0xffe0b7, 3.0); sun.position.set(-10, 15, 9); stage.add(sun);
  const rim = new THREE.DirectionalLight(0xb6e2ff, 2.0); rim.position.set(13, 10, -12); stage.add(rim);
  const ambient = new THREE.HemisphereLight(0xd8efff, 0x505250, 2.05); stage.add(ambient);
  const fill = new THREE.PointLight(0xffc989, 26, 42, 1.8); fill.position.set(-3, 8, 5); stage.add(fill);

  // Massive brutalist shell: unusually tall floor-to-ceiling proportions and generous negative space.
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(42, 54), mat("#a6a7a0", .66));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, -2.08, -2); floor.receiveShadow = true; stage.add(floor);
  for (let x = -17; x <= 17; x += 4.25) box(stage, [.022, .012, 50], mat("#858c88", .88), [x, -2.065, -2], false);
  for (let z = -25; z <= 19; z += 4.4) box(stage, [40, .012, .022], mat("#858c88", .88), [0, -2.064, z], false);
  // The rear elevation is all glass from floor to ceiling; there is no solid concrete rear wall.
  box(stage, [.85, 15.5, 51], concrete, [-18.15, 5.7, -2], false);
  box(stage, [.85, 15.5, 51], concrete, [18.15, 5.7, -2], false);
  // Full concrete roof, same finish and color as the walls; no open sky above the home.
  box(stage, [42, .8, 56], concrete, [0, 13.3, -2], false);
  // Oversized exposed structural beams and columns make the architecture unmistakably brutalist.
  for (const x of [-15, -7.5, 7.5, 15]) {
    box(stage, [1.05, 15.3, 1.05], concreteLight, [x, 5.55, -14.5], false);
    // This front-left column blocked the Ingredora arcade from its dedicated camera angle.
    if (x !== -7.5) box(stage, [1.05, 15.3, 1.05], concreteLight, [x, 5.55, 8.5], false);
  }
  for (const z of [-14.5, -6.8, 1.0, 8.5]) box(stage, [36, .95, .95], concreteLight, [0, 12.65, z], false);
  // One uninterrupted floor-to-ceiling glass façade across the whole rear elevation.
  makePanoramicSky(stage);
  const rearGlass = new THREE.Mesh(new THREE.PlaneGeometry(36, 15.3), glass);
  rearGlass.position.set(0, 5.65, -18.62); stage.add(rearGlass);
  // Minimal dark mullions retain the brutalist rhythm without breaking the panoramic view.
  for (const x of [-18, -12, -6, 0, 6, 12, 18]) {
    box(stage, [.075, 15.3, .16], charcoal, [x, 5.65, -18.48], false);
  }
  box(stage, [36, .10, .18], charcoal, [0, -1.98, -18.48], false);
  box(stage, [36, .10, .18], charcoal, [0, 13.28, -18.48], false);
  const balconyFloor = box(stage, [7.8, .28, 4.3], mat("#707b78", .82), [9.0, -1.74, -21.0], false);
  balconyFloor.userData.decor = true;
  for (const x of [5.2, 12.8]) box(stage, [.10, 2.8, 4.2], charcoal, [x, -.15, -21.0], false);
  box(stage, [7.8, .12, 4.2], concreteLight, [9.0, 1.18, -21.0], false);

  // Kitchen and dining zone: left side, visually open to the living room.
  const kitchenGreen = mat("#286c58", .58);
  const wood = mat("#9a6847", .5);
  for (let i = 0; i < 4; i++) {
    box(stage, [2.1, 2.4, .78], kitchenGreen, [-13.1 + i * 2.15, -.78, -8.5], false);
    box(stage, [2.12, .10, .82], wood, [-13.1 + i * 2.15, .48, -8.5], false);
  }
  const fridge = new THREE.Group(); fridge.position.set(-15.0, -2.0, -6.0); stage.add(fridge);
  box(fridge, [1.75, 4.3, 1.5], mat("#d6ddd8", .28, .22), [0, 2.15, 0], false);
  box(fridge, [.055, 1.7, .07], charcoal, [.73, 2.8, .79], false);
  // Replace the yellow wall picture with a real window and a bright, sunny blue sky.
  const sunnyWindow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.42, 2.38),
    new THREE.MeshBasicMaterial({ map: clearDayWindowTexture(), side: THREE.DoubleSide, toneMapped: false }),
  );
  sunnyWindow.position.set(-10.0, 4.2, -10.17); stage.add(sunnyWindow);
  box(stage, [3.62, .085, .10], charcoal, [-10.0, 5.44, -10.08], false);
  box(stage, [3.62, .085, .10], charcoal, [-10.0, 2.96, -10.08], false);
  box(stage, [.085, 2.56, .10], charcoal, [-11.77, 4.2, -10.08], false);
  box(stage, [.085, 2.56, .10], charcoal, [-8.23, 4.2, -10.08], false);
  box(stage, [.055, 2.38, .075], charcoal, [-10.0, 4.2, -10.035], false);

  // Living zone with a generous sectional sofa, soft sculptural rug, coffee table and media wall.
  const sofaFabric = mat("#226e70", .91);
  const sofaDark = mat("#174c50", .86);
  const rug = mat("#d4c89f", .98);
  box(stage, [12.2, .10, 7.2], rug, [0, -1.98, -.35], false);
  box(stage, [10.6, .82, 2.0], sofaDark, [0, -1.34, -1.75]);
  box(stage, [10.6, 2.25, .52], sofaFabric, [0, -.50, -2.72]);
  box(stage, [.72, 1.55, 2.0], sofaDark, [-4.94, -.96, -.85]);
  box(stage, [.72, 1.55, 2.0], sofaDark, [4.94, -.96, -.85]);
  for (const [x, color] of [[-3.5, "#e47a50"], [-1.2, "#d9ab4c"], [1.2, "#9dbb79"], [3.5, "#e47a50"]] as Array<[number,string]>) {
    const pillow = box(stage, [1.05, 1.0, .32], mat(color, .98), [x, -.25, -2.30], false);
    pillow.rotation.z = x < 0 ? -.08 : .08;
  }
  // The coffee table and tabletop props are intentionally removed to keep a clear floor in front of the sofa.
  // Tall plants, a low sculptural sideboard and one large wall artwork.
  for (const [x,z] of [[-7.1,-2.0],[7.35,-5.4],[13.4,3.6]] as Array<[number,number]>) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(.55,.42,.78,14), mat("#c87a4e", .86));
    pot.position.set(x,-1.52,z); stage.add(pot);
    for (let leaf=0;leaf<7;leaf++) {
      const mesh = box(stage,[.20,2.2,.16],mat(leaf%2?"#397d52":"#5b995b",.94),[x+Math.sin(leaf)*.46,-.12,z+Math.cos(leaf)*.34],false);
      mesh.rotation.z=(leaf-3)*.13; mesh.rotation.x=(leaf-3)*.04;
    }
  }
  box(stage,[3.4,1.15,.8],mat("#b47c52",.68),[6.5,-1.42,2.1],false);

  // The arcade cabinet is a permanent object in the shared living room.
  const logo = logoTexture();
  const arcade = new THREE.Group(); arcade.position.set(-7.25,-2.05,2.4); arcade.visible = false; stage.add(arcade);
  box(arcade,[1.62,3.55,1.15],mat("#17513e",.54),[0,1.77,0]);
  box(arcade,[1.5,.24,1.18],mat("#d3b168",.38,.3),[0,3.30,0]);
  box(arcade,[1.34,1.38,.12],mat("#101d1b",.22,.14),[0,2.58,.60],false);
  logoPatch(arcade,logo,1.18,.42,[0,2.58,.67]);
  box(arcade,[1.42,.32,.38],mat("#203d36",.48),[0,1.80,.61],false);
  const joystick = new THREE.Mesh(new THREE.CylinderGeometry(.045,.055,.35,12),mat("#e3c36f",.42,.26));
  joystick.position.set(-.34,2.02,.67); arcade.add(joystick);
  for (let i=0;i<3;i++) {
    const button = new THREE.Mesh(new THREE.SphereGeometry(.09,12,10),mat(["#df6c49","#e9bd55","#69b77d"][i],.4,.12));
    button.position.set(.02+i*.22,1.99,.70); arcade.add(button);
  }
  box(arcade,[.45,.75,.08],mat("#0b2019",.44),[0,.65,.59],false);
  box(arcade,[1.3,.08,.18],mat("#e5c56e",.35,.44),[0,.12,.60],false);
  // Branded panel above the screen reads clearly when the camera cuts to the machine.
  logoPatch(arcade,logo,1.28,.34,[0,3.02,.64]);

  // Separate glass-fronted recording room at the rear-right of the open loft.
  const studioShell = new THREE.Group(); stage.add(studioShell);
  box(studioShell,[8.5, .22, 11.5],concreteDark,[10.5,-1.96,-9.4],false);
  box(studioShell,[.32, 7.3, 11.5],concrete,[6.25,1.7,-9.4],false);
  box(studioShell,[.32, 7.3, 11.5],concrete,[14.75,1.7,-9.4],false);
  box(studioShell,[8.5, 7.3, .32],concrete,[10.5,1.7,-15.15],false);
  for (const x of [6.25,14.75]) box(studioShell,[.24,7.3,.24],concreteLight,[x,1.7,-3.65],false);
  box(studioShell,[8.5,.25,.30],concreteLight,[10.5,-1.78,-3.65],false);
  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(8.1,6.7,.08),glass);
  frontGlass.position.set(10.5,1.78,-3.76); studioShell.add(frontGlass);
  for (const x of [7.2,10.5,13.8]) box(studioShell,[.10,6.7,.15],charcoal,[x,1.78,-3.68],false);
  // Acoustic wall panels, studio floor line and logo, visible through the glass.
  for (let x=7.4;x<=13.8;x+=.75) box(studioShell,[.18,3.4,.16],mat(x%2?"#254b42":"#315a50",.92),[x,2.6,-14.92],false);
  box(studioShell,[5.3,3.4,.12],mat("#142e27",.72),[10.5,4.0,-14.78],false);
  const studioLogo = new THREE.Mesh(new THREE.PlaneGeometry(4.8,1.25),new THREE.MeshBasicMaterial({map:logo,toneMapped:false,transparent:false}));
  studioLogo.position.set(10.5,4.0,-14.68); studioShell.add(studioLogo);
  // Recording table: only the Nutella jar, phones and loose script pages sit on top.
  box(studioShell,[4.5,.22,1.2],wood,[10.5,-.25,-9.0],false);
  for (const x of [8.7,12.3]) box(studioShell,[.15,2.4,.15],charcoal,[x,-1.27,-9.0],false);
  const phoneMat=mat("#172326",.24,.18),paperMat=mat("#f4f0df",.96);
  box(studioShell,[.25,.045,.43],phoneMat,[8.95,-.105,-8.92],false);
  box(studioShell,[.25,.045,.43],phoneMat,[12.05,-.105,-9.08],false);
  box(studioShell,[.62,.018,.78],paperMat,[9.72,-.105,-9.08],false).rotation.y=-.12;
  box(studioShell,[.62,.018,.78],paperMat,[11.25,-.105,-8.90],false).rotation.y=.10;
  // A recognizable Nutella jar is the hero prop, centered directly in front of Bruno.
  const nutellaCanvas=document.createElement("canvas");nutellaCanvas.width=512;nutellaCanvas.height=256;
  const nctx=nutellaCanvas.getContext("2d");if(!nctx)throw new Error("No se pudo crear la etiqueta de Nutella.");
  nctx.fillStyle="#fffdf4";nctx.fillRect(0,0,512,256);
  nctx.fillStyle="#30221c";nctx.font="900 112px Arial";nctx.textAlign="center";nctx.textBaseline="middle";
  nctx.fillText("nut",184,124);nctx.fillStyle="#c83b32";nctx.fillText("ella",335,124);
  nctx.fillStyle="#76503a";nctx.font="bold 25px Arial";nctx.fillText("HAZELNUT SPREAD",256,210);
  const nutellaTexture=new THREE.CanvasTexture(nutellaCanvas);nutellaTexture.colorSpace=THREE.SRGBColorSpace;
  const jar=new THREE.Group();jar.position.set(10.5,-.14,-8.98);studioShell.add(jar);
  const jarBody=new THREE.Mesh(new THREE.CylinderGeometry(.34,.36,.72,40,1,false),new THREE.MeshStandardMaterial({map:nutellaTexture,roughness:.55}));
  jarBody.position.y=.36;jar.add(jarBody);
  const jarShoulder=new THREE.Mesh(new THREE.CylinderGeometry(.28,.34,.12,40),mat("#fffdf4",.45));jarShoulder.position.y=.76;jar.add(jarShoulder);
  const jarLid=new THREE.Mesh(new THREE.CylinderGeometry(.34,.34,.15,40),mat("#f4f0df",.38));jarLid.position.y=.89;jar.add(jarLid);
  // Tomás operates the camera from the doorway, aiming into the table scene.
  const tripod = new THREE.Group(); tripod.position.set(13.55,-1.98,-4.82); tripod.rotation.y=-2.52; studioShell.add(tripod);
  box(tripod,[.62,.44,.36],charcoal,[0,2.55,0],false);
  box(tripod,[.42,.28,.15],mat("#162427",.24,.24),[0,2.58,.24],false);
  for (const side of [-1,1]) rod(tripod,new THREE.Vector3(0,2.35,0),new THREE.Vector3(side*.52,0,.05),.035,charcoal);
  rod(tripod,new THREE.Vector3(0,2.35,0),new THREE.Vector3(0,0,-.4),.035,charcoal);
  // Lighting is mounted high and out of frame; no boards or softbox panels obstruct the cast.
  for (const x of [8.0,10.5,13.0]) {
    const ceilingLamp=box(studioShell,[.9,.07,.42],mat("#f4e8c9",.35),[x,5.08,-8.2],false);
    (ceilingLamp.material as THREE.MeshStandardMaterial).emissive=new THREE.Color("#b9a77d");
    (ceilingLamp.material as THREE.MeshStandardMaterial).emissiveIntensity=.38;
  }

  // Gifts from Ingredora: merchandise, logo sign, lights, mics, storage shelves and product props.
  const studioProps = new THREE.Group(); studioProps.visible=false; studioShell.add(studioProps);
  const giftBoxes = ["#d5b56f","#356d53","#d17b52"];
  giftBoxes.forEach((color,index)=>{
    box(studioProps,[1.05,.9,.86],mat(color,.72),[7.3+index*1.15,-1.03,-5.4]);
    box(studioProps,[1.08,.08,.90],mat("#eee6d1",.9),[7.3+index*1.15,-.53,-5.4],false);
  });
  // Gorras and folded shirts in their own display shelf.
  for(let i=0;i<3;i++){
    box(studioProps,[.68,.16,.48],mat("#24543e",.8),[12.2+i*.72,.0,-7.0]);
    box(studioProps,[.72,.12,.52],mat(["#d9c36f","#c56d4d","#487d78"][i],.84),[12.2+i*.72,-.13,-7.0]);
  }
  box(studioProps,[5.5,.18,.50],wood,[10.5,1.45,-11.5],false);
  box(studioProps,[.28,2.4,.20],mat("#244e3d",.75),[8.2,2.8,-11.4],false);
  box(studioProps,[.28,2.4,.20],mat("#244e3d",.75),[12.8,2.8,-11.4],false);
  const merchSign=logoPatch(studioProps,logo,4.6,1.15,[10.5,4.1,-14.56]);merchSign.visible=true;
  // No extra props on the table: the Nutella jar, two phones and script pages are the only items.

  // Small moving boxes stay by the entry, not scattered across the living-room floor.
  for (let i=0;i<4;i++) {
    box(stage,[1.35,1.15,1.15],mat(i%2?"#a8754e":"#c49b64",.95),[-14.5+i*.95,-1.48,6.0]);
    box(stage,[1.38,.09,1.18],mat("#e1c9a5",.92),[-14.5+i*.95,-.86,6.0],false);
  }
  // Sideboard, rug border and warm plants make the empty shell feel like a home without filling it.
  box(stage,[6.0,.10,.10],mat("#d7b76e",.42,.2),[-.1,-1.91,3.6],false);
  box(stage,[6.0,.10,.10],mat("#d7b76e",.42,.2),[-.1,-1.91,-4.2],false);

  const actors: MoveActor[] = [];
  const names: DinnerSpeaker[] = ["bruno","martina","tomas","valentina","ernesto"];
  const spots: Array<[number,number]> = [[10.5,-10.55],[8.35,-10.55],[13.55,-5.72],[12.55,-10.55],[8.85,-8.15]];
  names.forEach((name,index)=>{
    const actor=createDiner(name,spots[index][0],spots[index][1],0,false,true,false,false,false,true,name==="martina"||name==="valentina",true,name==="martina"||name==="valentina");
    actor.root.scale.setScalar(.72);
    if(name==="tomas")actor.root.rotation.y=Math.PI;
    const cap=creatorCap(logo);cap.position.set(0,.47,-.02);actor.head.add(cap);
    stage.add(actor.root);actors.push(actor);
  });
  const mora=makeStandingMora(11.75,-10.55);mora.root.scale.setScalar(.72);mora.root.rotation.y=-.28;stage.add(mora.root);actors.push(mora);

  // A second set of the same character rigs is seated on the sofa for the warm ending and arcade gag.
  const sofaActors: DinerRig[]=[];
  names.forEach((name,index)=>{
    const x=-4.0+index*2.0;
    const actor=createDiner(name,x,-.92,0,false,false,false,false,false,false,name==="martina"||name==="valentina",true,name==="martina"||name==="valentina");
    actor.root.scale.setScalar(.76);actor.root.visible=false;stage.add(actor.root);sofaActors.push(actor);
  });

  // Soft, colorful practical lights preserve the saturated look without flattening the concrete.
  const livingGlow=new THREE.PointLight(0xffc783,18,16,1.7);livingGlow.position.set(-3.5,4.5,1.5);stage.add(livingGlow);
  const studioGlow=new THREE.PointLight(0x78ffb0,0,15,1.8);studioGlow.position.set(10.5,3.3,-8.0);stage.add(studioGlow);
  return {scene,stage,actors,sofaActors,arcade,studioProps,lights:[livingGlow],studioGlow,logo};
}

function actorByName(actors: MoveActor[], name: BlackoutSpeaker | undefined) {
  if(!name)return undefined;
  return actors.find(actor=>actor.name===name);
}
function animateMoveActors(actors: MoveActor[], cue: BlackoutCue | undefined, time: number) {
  actors.forEach((actor,index)=>{
    const talking=actor.name===cue?.speaker,phase=index*.81;
    const progress=cue?Math.max(0,Math.min(.999,(time-cue.start)/Math.max(.1,cue.end-cue.start))):0;
    const syllables=cue?.text.toLowerCase().match(/[aeiouáéíóúü]/g)?.length??2;
    const mouthOpen=talking?.035+Math.pow(Math.max(0,Math.sin(progress*Math.max(2,syllables)*Math.PI*2)),.8)*.40:.025;
    actor.mouth.scale.set(1,mouthOpen,1);
    const look=cue?.look===actor.name;
    actor.head.rotation.y=THREE.MathUtils.lerp(actor.head.rotation.y,look?-.05:Math.sin(time*.37+phase)*.015,.12);
    actor.head.rotation.x=talking?Math.sin(time*3.1+phase)*.022:Math.sin(time*.62+phase)*.009;
    actor.head.rotation.z=Math.sin(time*.48+phase)*.004;
    // Identical subtle idle motion for men and women, slightly larger while speaking.
    const amplitude=talking?.14:.055;
    actor.leftArm.rotation.z=-.13-Math.sin(time*1.75+phase)*amplitude;
    actor.rightArm.rotation.z=.13+Math.sin(time*1.75+phase+.65)*amplitude;
    actor.leftArm.rotation.x=-.10+Math.sin(time*1.25+phase)*.025-(talking?.04:0);
    actor.rightArm.rotation.x=-.10+Math.sin(time*1.30+phase+.6)*.025-(talking?.04:0);
    actor.leftArm.rotation.y=-.025+Math.sin(time*1.05+phase)*.018;
    actor.rightArm.rotation.y=.025+Math.sin(time*1.05+phase+.5)*.018;
    actor.root.position.y=-1.92+Math.sin(time*.72+phase)*.0055;
  });
}
function frameMoveCamera(camera: THREE.PerspectiveCamera, actor: MoveActor | undefined, shot: string, intro: boolean) {
  if(intro){
    camera.position.set(0,9.8,40);camera.lookAt(0,4.0,-7.2);camera.fov=52;
  }else if(shot==="studio"||shot==="recording"){
    // Main program camera: inside the booth at eye level, looking toward Bruno and Mora at the table.
    camera.position.set(10.5,1.82,-4.28);camera.lookAt(10.5,1.30,-10.0);camera.fov=55;
  }else if(shot==="arcade"||shot==="package"){
    camera.position.set(-8.2,3.8,12.5);camera.lookAt(-7.2,.75,2.6);camera.fov=45;
  }else if(shot==="sofa"){
    camera.position.set(0,4.6,18.2);camera.lookAt(0,.55,-.72);camera.fov=53;
  }else if(shot==="group"||shot==="wide"||!actor){
    camera.position.set(10.5,1.82,-4.28);camera.lookAt(10.5,1.30,-10.0);camera.fov=55;
  }else{
    // Every character cut stays on the same inside-the-booth camera axis.
    camera.position.set(10.5,1.82,-4.28);
    camera.lookAt(actor.x,1.38,actor.z);camera.fov=46;
  }
  camera.updateProjectionMatrix();
}
function drawMoveBranding(ctx: CanvasRenderingContext2D, pkg: CampaignPackage, time: number) {
  const scale=pkg.width/720;
  if(time>=.20&&time<3.45){
    const alpha=Math.max(0,Math.min(1,(time-.20)/.25,(3.45-time)/.30));
    ctx.save();ctx.globalAlpha=alpha;
    const x=pkg.width*.07,y=pkg.height*.355,w=pkg.width*.86,h=pkg.height*.285;
    ctx.fillStyle="rgba(4,10,18,.76)";ctx.fillRect(x,y,w,h);
    ctx.strokeStyle="rgba(215,232,173,.90)";ctx.lineWidth=2*scale;ctx.strokeRect(x,y,w,h);
    ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#d7e8ad";
    ctx.font="900 "+Math.round(24*scale)+"px Arial";ctx.fillText("INGREDORA ORIGINALS",pkg.width/2,pkg.height*.405);
    ctx.fillStyle="#fffaf0";ctx.font="900 "+Math.round(52*scale)+"px Arial Black,Arial";
    ctx.fillText("ENTRE PARTIDAS",pkg.width/2,pkg.height*.505);
    ctx.fillStyle="#f0d18b";ctx.font="900 "+Math.round(25*scale)+"px Arial";
    ctx.fillText("CAPÍTULO 6 · LA CAMPAÑA PERFECTA",pkg.width/2,pkg.height*.595);
    ctx.restore();
  }
  if(time>=pkg.endCardStart){
    const alpha=Math.max(0,Math.min(1,(time-pkg.endCardStart)/.5));ctx.save();ctx.globalAlpha=alpha;
    const veil=ctx.createLinearGradient(0,0,0,pkg.height);
    veil.addColorStop(0,"rgba(22,34,35,.96)");veil.addColorStop(.55,"rgba(24,50,47,.99)");veil.addColorStop(1,"rgba(7,15,16,1)");
    ctx.fillStyle=veil;ctx.fillRect(0,0,pkg.width,pkg.height);
    ctx.strokeStyle="rgba(215,232,173,.76)";ctx.lineWidth=2*scale;
    ctx.strokeRect(pkg.width*.10,pkg.height*.22,pkg.width*.80,pkg.height*.56);
    ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#d7e8ad";
    ctx.font="900 "+Math.round(22*scale)+"px Arial";ctx.fillText("INGREDORA ORIGINALS",pkg.width/2,pkg.height*.31);
    ctx.fillStyle="#fffaf0";ctx.font="900 "+Math.round(58*scale)+"px Arial Black,Arial";
    ctx.fillText("ENTRE PARTIDAS",pkg.width/2,pkg.height*.435);
    ctx.fillStyle="#f0d18b";ctx.font="900 "+Math.round(24*scale)+"px Arial";
    ctx.fillText("CAPÍTULO 6 · LA CAMPAÑA PERFECTA",pkg.width/2,pkg.height*.54);
    ctx.font="900 "+Math.round(34*scale)+"px Arial";ctx.fillText("CONTINUARÁ…",pkg.width/2,pkg.height*.66);
    ctx.restore();
  }
}

export async function renderEntrePartidasCampaignToMP4(
  pkg: CampaignPackage,
  onProgress: (progress: CampaignProgress)=>void,
  signal?: AbortSignal,
): Promise<Blob> {
  if(pkg.schemaVersion!==1||pkg.engineVersion!=="entre-partidas-campaign-1.0.0"||
     pkg.chapterNumber!==6||pkg.chapterTitle!=="La campaña perfecta")
    throw new Error("El paquete de T2E6 no es compatible con este renderer.");
  if(pkg.width!==720||pkg.height!==1280||pkg.fps!==30)
    throw new Error("T2E6 requiere 720×1280 a 30 FPS.");
  if(!pkg.dialogue.length||pkg.durationSeconds<=0||pkg.dialogue.some(cue=>cue.end<=cue.start))
    throw new Error("El capítulo necesita diálogos y una duración válida.");

  const format=new Mp4OutputFormat({fastStart:"in-memory"});
  const quality=new Quality({bitrate:6_800_000});
  const codec=await getFirstEncodableVideoCodec(format.getSupportedVideoCodecs(),
    {width:pkg.width,height:pkg.height,frameRate:pkg.fps,quality});
  if(!codec)throw new Error("El navegador de render no tiene un codificador MP4 compatible.");
  const renderScale=.75,renderWidth=Math.round(pkg.width*renderScale),renderHeight=Math.round(pkg.height*renderScale);
  const renderer=new THREE.WebGLRenderer({antialias:false,alpha:false,powerPreference:"high-performance"});
  renderer.setSize(renderWidth,renderHeight,false);renderer.setPixelRatio(1);renderer.shadowMap.enabled=false;
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
  const set=buildLoftSet();
  const camera=new THREE.PerspectiveCamera(48,pkg.width/pkg.height,.1,150);
  const desired=new THREE.PerspectiveCamera(48,pkg.width/pkg.height,.1,150);
  const canvas=document.createElement("canvas");canvas.width=pkg.width;canvas.height=pkg.height;
  const ctx=canvas.getContext("2d");if(!ctx)throw new Error("No se pudo crear el lienzo de T2E6.");
  const target=new BufferTarget(),output=new Output({format,target});
  const video=new CanvasSource(canvas,{codec,quality});output.addVideoTrack(video,{frameRate:pkg.fps});
  output.setMetadataTags({title:pkg.title,artist:"Ingredora — Entre Partidas",date:new Date(pkg.createdAt)});
  const totalFrames=Math.round(pkg.durationSeconds*pkg.fps),storyStart=pkg.dialogue[0].start;
  const arcadeCue=pkg.dialogue.find(item=>item.id==="08-bruno-arcade");
  const studioCue=pkg.dialogue.find(item=>item.id==="01-mora-brief");
  let started=false,previousShot="";
  try{
    await output.start();started=true;
    for(let frame=0;frame<totalFrames;frame++){
      if(signal?.aborted)throw new Error("Render cancelado.");
      const time=frame/pkg.fps;
      const cue=pkg.dialogue.find(item=>time>=item.start&&time<=item.end);
      const held=cue?undefined:pkg.dialogue.reduce<BlackoutCue|undefined>((latest,item)=>item.end<time?item:latest,undefined);
      const shot=cue?.shot??held?.shot??"group";
      const sofaMode=Boolean(cue?.id.startsWith("sofa-")||held?.id.startsWith("sofa-"));
      const intro=time<storyStart;
      set.actors.forEach(actor=>{actor.root.visible=!intro&&!sofaMode;});
      set.sofaActors.forEach(actor=>{actor.root.visible=sofaMode;});
      set.arcade.visible=Boolean(arcadeCue&&time>=arcadeCue.end);
      set.studioProps.visible=Boolean(studioCue&&time>=studioCue.start);
      set.studioGlow.intensity=studioPropsIntensity(studioCue,time);
      set.lights.forEach((light,index)=>{light.intensity=18+Math.sin(time*1.25+index)*.85;});
      animateMoveActors([...set.actors,...set.sofaActors],cue,time);
      const activeActors=sofaMode?set.sofaActors:set.actors;
      const subject=cue?actorByName(activeActors,cue.speaker):undefined;
      frameMoveCamera(desired,subject,shot,intro);
      const shotId=intro?"loft-opening":shot;
      // Immediate camera cuts preserve the direct speaker-to-speaker rhythm of the series.
      if(shotId!==previousShot||frame===0){
        camera.position.copy(desired.position);camera.quaternion.copy(desired.quaternion);
        camera.fov=desired.fov;previousShot=shotId;
      }
      camera.updateProjectionMatrix();
      renderer.render(set.scene,camera);
      ctx.filter="saturate(1.38) brightness(1.04) contrast(1.055)";
      ctx.drawImage(renderer.domElement,0,0,pkg.width,pkg.height);ctx.filter="none";
      drawCaptions(ctx,pkg,time);drawMoveBranding(ctx,pkg,time);
      await video.add(time,1/pkg.fps);
      if(frame%8===0||frame===totalFrames-1)
        onProgress({frame:frame+1,totalFrames,percent:Math.round((frame+1)/totalFrames*100)});
    }
    video.close();await output.finalize();
    if(!target.buffer?.byteLength)throw new Error("El render terminó sin generar el MP4.");
    return new Blob([target.buffer],{type:"video/mp4"});
  }catch(error){
    if(started&&output.state!=="finalized"&&output.state!=="canceled")await output.cancel().catch(()=>undefined);
    throw error instanceof Error?error:new Error("Falló el render de T2E6.");
  }finally{
    renderer.dispose();
    set.scene.traverse(object=>{
      if(!(object instanceof THREE.Mesh))return;
      object.geometry.dispose();const material=object.material;
      if(Array.isArray(material))material.forEach(item=>item.dispose());else material.dispose();
    });
  }
}
function studioPropsIntensity(cue:BlackoutCue|undefined,time:number){
  if(!cue||time<cue.start)return 0;
  return 16+Math.sin(time*2.1)*1.3;
}
