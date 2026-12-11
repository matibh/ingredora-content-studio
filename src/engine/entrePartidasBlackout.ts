import * as THREE from "three";
import {
  BufferTarget,
  CanvasSource,
  Output,
  Quality,
  WebMOutputFormat,
  canEncodeVideo,
} from "mediabunny";
import {
  createDiner,
  createDinnerRoom,
  type DinnerSpeaker,
  type DinerRig,
} from "./entrePartidasDinner";

export type BlackoutSpeaker = DinnerSpeaker | "mora";
export type BlackoutShot = "wide" | "group" | "bruno" | "martina" | "tomas" | "valentina" | "ernesto" | "mora" | "phone" | "package" | "candle";
export type BlackoutCue = {
  id: string;
  speaker: BlackoutSpeaker;
  text: string;
  start: number;
  end: number;
  look?: BlackoutSpeaker;
  shot: BlackoutShot;
  laugh?: boolean;
};
export type BlackoutPackage = {
  schemaVersion: 1;
  engineVersion: "entre-partidas-blackout-1.0.0";
  id: string;
  title: string;
  createdAt: string;
  fps: number;
  width: number;
  height: number;
  durationSeconds: number;
  endCardStart: number;
  dialogue: BlackoutCue[];
};
export type BlackoutProgress = { frame: number; totalFrames: number; percent: number };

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
type ActorRig = DinerRig | MoraRig;
type PhoneProp = { group: THREE.Group; screen: THREE.Mesh; light: THREE.SpotLight; target: THREE.Object3D; beam: THREE.Mesh; actor: ActorRig; index: number };
type BlackoutSet = {
  scene: THREE.Scene;
  actors: ActorRig[];
  roomLights: THREE.PointLight[];
  ambient: THREE.HemisphereLight;
  key: THREE.DirectionalLight;
  phones: PhoneProp[];
  candleLight: THREE.PointLight;
  candleFlame: THREE.Mesh;
  package: THREE.Group;
  cookiePack: THREE.Group;
  table: THREE.Group;
};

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
  mesh.position.set(...pos);
  mesh.castShadow = cast;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
};

function makeMora(x: number, z: number, turn: number): MoraRig {
  const root = new THREE.Group();
  root.position.set(x, -1.92, z);
  root.rotation.y = turn;
  const skin = mat("#925d47", .86);
  const hair = mat("#211915", .98);
  const dress = mat("#783f98", .72);
  const dressShade = mat("#5d2e78", .78);
  const shoe = mat("#2a2630", .62);
  const gold = mat("#d7ad55", .42, .55);
  const face = new THREE.Group();
  face.position.set(0, 3.02, .02);
  root.add(face);

  // Compact seated silhouette, matching the cubic rigs used throughout T1.
  box(root, [.88, 1.28, .56], dress, [0, 2.02, -.035]);
  box(root, [.82, .58, .58], dressShade, [0, 1.38, .015]);
  box(root, [.74, .34, .58], dress, [0, 1.73, .025]);
  // The short sleeveless dress leaves the shoulders, arms and legs visibly uncovered.
  for (const side of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(side * .24, .94, .10);
    root.add(leg);
    box(leg, [.30, .32, .70], skin, [0, 0, .23]);
    box(leg, [.29, .56, .34], skin, [0, -.12, .69]);
    box(leg, [.32, .17, .43], shoe, [0, -.32, .99]);
  }

  box(face, [.78, .84, .70], skin, [0, 0, 0]);
  // A rounded, textured afro built from small voxel curls rather than a smooth cap.
  box(face, [.90, .68, .79], hair, [0, .25, -.045]);
  const curls: Array<[number, number, number, number]> = [
    [-.38,.43,.20,.22],[-.18,.57,.22,.22],[.06,.60,.20,.22],[.29,.49,.20,.22],
    [.42,.25,.18,.22],[-.44,.20,.18,.22],[-.40,-.05,.18,.22],[.40,-.05,.18,.22],
    [-.29,.66,-.10,.22],[-.06,.72,-.08,.22],[.20,.67,-.12,.22],[.42,.42,-.10,.22],
    [-.43,.42,-.12,.22],[-.28,.12,-.39,.22],[0,.18,-.43,.22],[.28,.12,-.39,.22],
    [-.28,.42,-.35,.22],[0,.52,-.38,.22],[.28,.42,-.35,.22],
  ];
  curls.forEach(([cx, cy, cz, size], index) => {
    const curl = box(face, [size, size, size], hair, [cx, cy, cz], false);
    if (index % 3 === 0) curl.scale.set(1.12, .92, 1.05);
  });

  const eyeWhite = mat("#fff5e8", .5);
  const pupil = mat("#211a18", .65);
  for (const side of [-1, 1]) {
    box(face, [.14, .09, .022], eyeWhite, [side * .17, .04, .356], false);
    box(face, [.052, .068, .016], pupil, [side * .17, .035, .372], false);
    box(face, [.15, .026, .016], hair, [side * .17, .15, .35], false);
    const earring = new THREE.Mesh(new THREE.SphereGeometry(.055, 10, 8), gold);
    earring.position.set(side * .42, -.20, .16);
    face.add(earring);
  }
  // No nose; the large warm-red lips are Mora's distinctive facial feature.
  const mouth = box(face, [.25, .085, .035], mat("#a92742", .48), [0, -.25, .365], false);
  box(face, [.18, .018, .012], mat("#6f1d31", .5), [0, -.29, .37], false);

  const makeArm = (side: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * .50, 2.52, .02);
    root.add(pivot);
    box(pivot, [.22, .48, .22], skin, [side * .02, -.20, .03]);
    box(pivot, [.19, .46, .20], skin, [side * .03, -.64, .075]);
    box(pivot, [.19, .16, .19], skin, [side * .03, -.91, .10]);
    return pivot;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  root.traverse(object => {
    if (object instanceof THREE.Mesh) {
      object.castShadow = false;
      object.receiveShadow = false;
    }
  });
  return { name: "mora", root, head: face, mouth, leftArm, rightArm, x, z };
}

function createPhone(actor: ActorRig, scene: THREE.Scene, index: number): PhoneProp {
  const group = new THREE.Group();
  group.position.set(.43, 2.05, .58);
  group.rotation.x = -.18;
  group.rotation.z = -.12;
  actor.root.add(group);
  const shell = mat("#171c22", .30, .20);
  const screenMaterial = new THREE.MeshBasicMaterial({ color: "#183b4b" });
  box(group, [.22, .39, .045], shell, [0, 0, 0]);
  const screen = box(group, [.19, .34, .012], screenMaterial, [0, 0, .028], false);
  box(group, [.055, .008, .006], mat("#e1e6e5", .36), [0, -.15, .036], false);
  const flash = new THREE.Mesh(new THREE.BoxGeometry(.045, .026, .018), new THREE.MeshBasicMaterial({ color: "#fff3c5" }));
  flash.position.set(0, .183, .03);
  group.add(flash);

  const light = new THREE.SpotLight(0xc9e7ff, 0, 7.5, Math.PI / 7, .68, 1.7);
  light.castShadow = false;
  scene.add(light);
  const target = new THREE.Object3D();
  scene.add(target);
  light.target = target;

  const beamMaterial = new THREE.MeshBasicMaterial({
    color: "#c4e4ff",
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beam = new THREE.Mesh(new THREE.ConeGeometry(.72, 3.5, 18, 1, true), beamMaterial);
  beam.visible = false;
  scene.add(beam);
  return { group, screen, light, target, beam, actor, index };
}

function addTableAndProps(scene: THREE.Scene) {
  const table = new THREE.Group();
  table.position.set(0, 0, -.20);
  scene.add(table);
  const wood = mat("#765139", .54);
  const darkWood = mat("#463126", .62);
  box(table, [6.2, .14, 2.05], wood, [0, -.10, 0]);
  for (const x of [-2.65, 2.65]) {
    for (const z of [-.78, .78]) box(table, [.14, 1.62, .14], darkWood, [x, -.98, z]);
  }
  // Generic unbranded pantry products; no fictional ingredient labels are shown.
  const packs = [
    ["#d6b45c", -1.72, -.34], ["#67816f", -.88, .22], ["#b85b48", .10, -.28],
    ["#59748a", 1.06, .26], ["#91708b", 1.82, -.32],
  ] as const;
  packs.forEach(([color, x, z], index) => {
    const pack = new THREE.Group();
    pack.position.set(x, .12, z);
    box(pack, [.44, .82 + (index % 2) * .08, .24], mat(color, .66), [0, .41, 0]);
    box(pack, [.46, .12, .255], mat("#eee5d4", .88), [0, .72, 0], false);
    table.add(pack);
  });
  // The featured filled-cookie packet is deliberately generic and blank.
  const cookiePack = new THREE.Group();
  cookiePack.position.set(-.10, .12, .54);
  box(cookiePack, [.82, .96, .28], mat("#b9854e", .68), [0, .48, 0]);
  box(cookiePack, [.78, .23, .295], mat("#583a2a", .72), [0, .70, 0], false);
  box(cookiePack, [.38, .22, .018], mat("#f3e0bd", .88), [0, .33, .154], false);
  table.add(cookiePack);

  const candleBase = new THREE.Mesh(new THREE.CylinderGeometry(.12, .14, .16, 12), mat("#d6c9ac", .76));
  candleBase.position.set(2.16, .03, .35);
  table.add(candleBase);
  const candle = new THREE.Mesh(new THREE.CylinderGeometry(.055, .055, .50, 10), mat("#eee5d0", .9));
  candle.position.set(2.16, .34, .35);
  table.add(candle);
  const flame = new THREE.Mesh(
    new THREE.SphereGeometry(.075, 10, 8),
    new THREE.MeshBasicMaterial({ color: "#ffbe5a", transparent: true, opacity: 0 }),
  );
  flame.scale.set(.62, 1.6, .62);
  flame.position.set(2.16, .62, .35);
  table.add(flame);
  const candleLight = new THREE.PointLight(0xffb95f, 0, 5.5, 2);
  candleLight.position.set(2.16, .72, .35);
  table.add(candleLight);
  return { table, cookiePack, candleLight, candleFlame: flame };
}

function buildBlackoutSet(): BlackoutSet {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#111722");
  scene.fog = new THREE.Fog("#111722", 24, 55);
  createDinnerRoom(scene);

  const roomLights: THREE.PointLight[] = [];
  scene.traverse(object => {
    if (object instanceof THREE.PointLight) roomLights.push(object);
  });
  roomLights.forEach(light => { light.intensity = 9; light.distance = 15; });

  const ambient = new THREE.HemisphereLight(0xc8d9ee, 0x4c4036, .92);
  scene.add(ambient);
  const key = new THREE.DirectionalLight(0xffe6c6, .48);
  key.position.set(-5, 8, 5);
  scene.add(key);

  const placements: Array<[DinnerSpeaker, number, number, number]> = [
    ["martina", -3.25, -1.55, .06],
    ["bruno", -1.95, -1.82, .025],
    ["tomas", -.65, -1.90, 0],
    ["valentina", .68, -1.90, -.02],
    ["ernesto", 1.98, -1.82, -.04],
  ];
  const actors: ActorRig[] = placements.map(([name, x, z, turn]) => {
    const rig = createDiner(name, x, z, turn);
    rig.root.scale.setScalar(.83);
    scene.add(rig.root);
    return rig;
  });
  const mora = makeMora(3.27, -1.55, -.06);
  mora.root.scale.setScalar(.83);
  scene.add(mora.root);
  actors.push(mora);

  const props = addTableAndProps(scene);
  const phones = actors.map((actor, index) => createPhone(actor, scene, index));
  return {
    scene,
    actors,
    roomLights,
    ambient,
    key,
    phones,
    candleLight: props.candleLight,
    candleFlame: props.candleFlame,
    package: props.cookiePack,
    cookiePack: props.cookiePack,
    table: props.table,
  };
}

function updateBlackoutSet(set: BlackoutSet, time: number, cue: BlackoutCue | undefined, powerBackAt: number) {
  const powerOffAt = 7.35;
  let roomFactor = time < powerOffAt ? 1 : time >= powerBackAt ? 1 : .018;
  if (time >= 6.25 && time < powerOffAt) {
    const flicker = Math.sin((time - 6.25) * 23) > .05 ? 1 : .18;
    roomFactor *= flicker;
  }
  set.roomLights.forEach(light => { light.intensity = 9 * roomFactor; });
  set.ambient.intensity = .92 * roomFactor;
  set.key.intensity = .48 * roomFactor;

  const candleOn = time >= 28.2 && time < powerBackAt;
  set.candleLight.intensity = candleOn ? 2.65 + Math.sin(time * 9.2) * .22 : 0;
  (set.candleFlame.material as THREE.MeshBasicMaterial).opacity = candleOn ? .96 : 0;
  set.candleFlame.scale.y = candleOn ? 1.55 + Math.sin(time * 10) * .12 : 0.01;

  set.phones.forEach(phone => {
    const phoneDead = (phone.actor.name === "tomas" && time >= 21.6) ||
      (phone.actor.name === "bruno" && time >= powerBackAt - .55);
    const active = time >= powerOffAt && time < powerBackAt && !phoneDead;
    phone.actor.root.updateMatrixWorld(true);
    phone.light.intensity = active ? 22 : 0;
    phone.beam.visible = active;
    (phone.beam.material as THREE.MeshBasicMaterial).opacity = active ? .10 : 0;
    (phone.screen.material as THREE.MeshBasicMaterial).color.set(phoneDead ? "#03070a" : active ? "#a4c8df" : "#183b4b");
    if (active) {
      const origin = phone.actor.root.localToWorld(new THREE.Vector3(.43, 2.05, .66));
      const target = phone.actor.root.localToWorld(new THREE.Vector3(0, 2.78, .10));
      phone.light.position.copy(origin);
      phone.target.position.copy(target);
      const direction = target.clone().sub(origin);
      const distance = direction.length();
      phone.beam.position.copy(origin.clone().add(target).multiplyScalar(.5));
      phone.beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
      phone.beam.scale.y = distance / 3.5;
    }
  });

  set.actors.forEach((actor, index) => {
    const talking = actor.name === cue?.speaker;
    const phase = index * .81;
    const progress = cue ? Math.max(0, Math.min(.999, (time - cue.start) / Math.max(.1, cue.end - cue.start))) : 0;
    const syllables = cue?.text.toLowerCase().match(/[aeiouáéíóúü]/g)?.length ?? 2;
    const mouthOpen = talking ? .045 + Math.pow(Math.max(0, Math.sin(progress * Math.max(2, syllables) * Math.PI * 2)), .8) * .54 : .026;
    actor.mouth.scale.set(1, mouthOpen, 1);
    actor.head.rotation.y = THREE.MathUtils.lerp(
      actor.head.rotation.y,
      cue?.look === actor.name ? (actor.name === "bruno" ? -.035 : .035) : Math.sin(time * .37 + phase) * .015,
      .12,
    );
    actor.head.rotation.x = talking ? Math.sin(time * 3.1 + phase) * .022 : Math.sin(time * .62 + phase) * .009;
    actor.leftArm.rotation.z = talking ? -.08 - Math.sin(time * 1.9 + phase) * .07 : -.018;
    actor.rightArm.rotation.z = talking ? .075 + Math.sin(time * 2.0 + phase) * .075 : .018;
    actor.leftArm.rotation.x = talking ? .035 + Math.sin(time * 2.2 + phase) * .025 : 0;
    actor.rightArm.rotation.x = talking ? -.035 + Math.sin(time * 2.0 + phase) * .025 : 0;
    actor.root.position.y = -1.92 + Math.sin(time * .72 + phase) * .0035;
  });
}

function speakerPosition(set: BlackoutSet, speaker: BlackoutSpeaker) {
  const actor = set.actors.find(item => item.name === speaker) ?? set.actors[0];
  return new THREE.Vector3(actor.x, .95, actor.z);
}

function frameCamera(camera: THREE.PerspectiveCamera, shot: BlackoutShot, set: BlackoutSet, cue?: BlackoutCue) {
  const subject = cue ? speakerPosition(set, cue.speaker) : new THREE.Vector3(0, .95, -1.0);
  if (shot === "phone") {
    camera.position.set(-1.9, 2.15, 7.4);
    camera.lookAt(-1.95, .95, -1.05);
    camera.fov = 33;
  } else if (shot === "package" || shot === "candle") {
    const x = shot === "package" ? -.10 : 2.16;
    camera.position.set(x + 1.0, 1.55, 5.4);
    camera.lookAt(x, -.55, -.05);
    camera.fov = 32;
  } else if (shot === "wide" || shot === "group") {
    camera.position.set(0, 5.10, 17.1);
    camera.lookAt(0, 1.15, -1.0);
    camera.fov = 59;
  } else {
    camera.position.set(subject.x * .66, 2.75, subject.z + 7.7);
    camera.lookAt(subject.x, 1.16, subject.z);
    camera.fov = 34;
  }
  camera.updateProjectionMatrix();
}

function drawCaptions(ctx: CanvasRenderingContext2D, pkg: BlackoutPackage, time: number) {
  const cue = pkg.dialogue.find(item => time >= item.start && time <= item.end);
  if (!cue) return;
  const names: Record<BlackoutSpeaker, string> = {
    bruno: "BRUNO", martina: "MARTINA", tomas: "TOMÁS",
    valentina: "VALENTINA", ernesto: "ERNESTO", mora: "MORA",
  };
  const colors: Record<BlackoutSpeaker, string> = {
    bruno: "#ef9a7e", martina: "#f0cb76", tomas: "#a8c99a",
    valentina: "#8dc2cf", ernesto: "#e1ad8d", mora: "#cf9ae8",
  };
  const words = cue.text.split(/\s+/).filter(Boolean);
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(0,0,0,.98)";
  const maxWidth = pkg.width * .90;
  const fontSize = Math.round(28 * pkg.width / 720);
  ctx.font = "800 " + fontSize + "px Arial";
  const lines: string[] = [];
  let line = "";
  words.forEach(word => {
    const test = line ? line + " " + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = test;
  });
  if (line) lines.push(line);
  const pages = Math.max(1, Math.ceil(lines.length / 2));
  const page = Math.min(pages - 1, Math.floor(((time - cue.start) / Math.max(.01, cue.end - cue.start)) * pages));
  const visible = lines.slice(page * 2, page * 2 + 2);
  const scale = pkg.width / 720;
  let y = pkg.height * .885 - (visible.length * 34 * scale + 28 * scale) / 2;
  ctx.font = "900 " + Math.round(18 * scale) + "px Arial";
  ctx.fillStyle = colors[cue.speaker];
  ctx.lineWidth = 5 * scale;
  ctx.strokeText(names[cue.speaker], pkg.width / 2, y);
  ctx.fillText(names[cue.speaker], pkg.width / 2, y);
  y += 27 * scale;
  ctx.font = "900 " + fontSize + "px Arial";
  ctx.fillStyle = "#fffaf1";
  ctx.lineWidth = 7 * scale;
  visible.forEach(value => {
    ctx.strokeText(value, pkg.width / 2, y);
    ctx.fillText(value, pkg.width / 2, y);
    y += 34 * scale;
  });
  ctx.restore();
}

function drawBranding(ctx: CanvasRenderingContext2D, pkg: BlackoutPackage, time: number) {
  const scale = pkg.width / 720;
  if (time < 1.55) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, time / .2, (1.55 - time) / .28));
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#d7e8ad";
    ctx.font = "900 " + Math.round(16 * scale) + "px Arial";
    ctx.fillText("INGREDORA ORIGINALS", pkg.width / 2, pkg.height * .055);
    ctx.fillStyle = "#fffaf0";
    ctx.font = "900 " + Math.round(30 * scale) + "px Arial";
    ctx.fillText("ENTRE PARTIDAS", pkg.width / 2, pkg.height * .087);
    ctx.restore();
  }
  if (time >= pkg.endCardStart) {
    const fade = Math.max(0, Math.min(1, (time - pkg.endCardStart) / .5));
    ctx.save();
    ctx.globalAlpha = fade;
    const veil = ctx.createLinearGradient(0, 0, 0, pkg.height);
    veil.addColorStop(0, "rgba(9,19,17,.97)");
    veil.addColorStop(.55, "rgba(15,34,26,.99)");
    veil.addColorStop(1, "rgba(5,12,10,1)");
    ctx.fillStyle = veil;
    ctx.fillRect(0, 0, pkg.width, pkg.height);
    ctx.strokeStyle = "rgba(215,232,173,.65)";
    ctx.lineWidth = 2 * scale;
    ctx.strokeRect(pkg.width * .10, pkg.height * .25, pkg.width * .80, pkg.height * .48);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#d7e8ad";
    ctx.font = "900 " + Math.round(22 * scale) + "px Arial";
    ctx.fillText("INGREDORA ORIGINALS", pkg.width / 2, pkg.height * .34);
    ctx.fillStyle = "#fffaf0";
    ctx.font = "900 " + Math.round(58 * scale) + "px Arial Black,Arial";
    ctx.fillText("ENTRE PARTIDAS", pkg.width / 2, pkg.height * .455);
    ctx.fillStyle = "#f0d18b";
    ctx.font = "900 " + Math.round(34 * scale) + "px Arial";
    ctx.fillText("CONTINUARÁ…", pkg.width / 2, pkg.height * .58);
    ctx.fillStyle = "#e6e0cf";
    ctx.font = "700 " + Math.round(17 * scale) + "px Arial";
    ctx.fillText("T2E1 · SE CORTÓ TODO", pkg.width / 2, pkg.height * .66);
    ctx.restore();
  }
}

export async function renderEntrePartidasBlackoutToWebM(
  pkg: BlackoutPackage,
  onProgress: (progress: BlackoutProgress) => void,
  signal?: AbortSignal,
): Promise<Blob> {
  if (pkg.schemaVersion !== 1 || pkg.engineVersion !== "entre-partidas-blackout-1.0.0") {
    throw new Error("El paquete de Se cortó todo no es compatible con este renderer.");
  }
  if (pkg.width !== 720 || pkg.height !== 1280 || pkg.fps !== 30) {
    throw new Error("T2E1 requiere 720×1280 a 30 FPS.");
  }
  if (!pkg.dialogue.length || pkg.durationSeconds <= 0 || pkg.dialogue.some(cue => cue.end <= cue.start)) {
    throw new Error("El capítulo necesita diálogos temporizados y una duración válida.");
  }
  if (!(await canEncodeVideo("vp9", { width: pkg.width, height: pkg.height, frameRate: pkg.fps }))) {
    throw new Error("El navegador de render no tiene codificador VP9 disponible.");
  }

  const totalFrames = Math.round(pkg.durationSeconds * pkg.fps);
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  });
  renderer.setSize(pkg.width, pkg.height, false);
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .96;

  const set = buildBlackoutSet();
  const camera = new THREE.PerspectiveCamera(48, pkg.width / pkg.height, .1, 100);
  const desiredCamera = new THREE.PerspectiveCamera(48, pkg.width / pkg.height, .1, 100);
  const powerBackAt = Math.max(28.6, pkg.dialogue[pkg.dialogue.length - 1].start - .28);
  const canvas = document.createElement("canvas");
  canvas.width = pkg.width;
  canvas.height = pkg.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No se pudo crear el lienzo de T2E1.");

  const target = new BufferTarget();
  const output = new Output({ format: new WebMOutputFormat(), target });
  const videoSource = new CanvasSource(canvas, {
    codec: "vp9",
    quality: new Quality({ bitrate: 8_000_000 }),
  });
  output.addVideoTrack(videoSource, { frameRate: pkg.fps });
  output.setMetadataTags({
    title: pkg.title,
    artist: "Ingredora — Entre Partidas",
    date: new Date(pkg.createdAt),
  });

  let started = false;
  try {
    await output.start();
    started = true;
    let previousShot = "";
    for (let frame = 0; frame < totalFrames; frame++) {
      if (signal?.aborted) throw new Error("Render cancelado.");
      const time = frame / pkg.fps;
      const cue = pkg.dialogue.find(item => time >= item.start && time <= item.end);
      const heldCue = cue ? undefined : pkg.dialogue.reduce<BlackoutCue | undefined>(
        (latest, item) => item.end < time ? item : latest,
        undefined,
      );
      const shot = cue?.shot ?? heldCue?.shot ?? "wide";
      updateBlackoutSet(set, time, cue, powerBackAt);
      frameCamera(desiredCamera, shot, set, cue ?? heldCue);
      if (shot !== previousShot || frame === 0) {
        camera.position.copy(desiredCamera.position);
        camera.quaternion.copy(desiredCamera.quaternion);
        camera.fov = desiredCamera.fov;
        previousShot = shot;
      } else {
        camera.position.lerp(desiredCamera.position, .10);
        camera.quaternion.slerp(desiredCamera.quaternion, .10);
        camera.fov = THREE.MathUtils.lerp(camera.fov, desiredCamera.fov, .10);
      }
      camera.updateProjectionMatrix();

      renderer.render(set.scene, camera);
      ctx.drawImage(renderer.domElement, 0, 0, pkg.width, pkg.height);
      drawCaptions(ctx, pkg, time);
      drawBranding(ctx, pkg, time);
      await videoSource.add(time, 1 / pkg.fps);
      if (frame % 8 === 0 || frame === totalFrames - 1) {
        onProgress({
          frame: frame + 1,
          totalFrames,
          percent: Math.round((frame + 1) / totalFrames * 100),
        });
      }
    }
    videoSource.close();
    await output.finalize();
    if (!target.buffer?.byteLength) throw new Error("El render terminó sin generar el WebM.");
    return new Blob([target.buffer], { type: await output.getMimeType() });
  } catch (error) {
    if (started && output.state !== "finalized" && output.state !== "canceled") {
      await output.cancel().catch(() => undefined);
    }
    throw error instanceof Error ? error : new Error("Falló el render de Se cortó todo.");
  } finally {
    renderer.dispose();
    set.scene.traverse(object => {
      if (!(object instanceof THREE.Mesh)) return;
      object.geometry.dispose();
      const material = object.material;
      if (Array.isArray(material)) material.forEach(item => item.dispose());
      else material.dispose();
    });
    set.phones.forEach(phone => {
      phone.beam.geometry.dispose();
      (phone.beam.material as THREE.Material).dispose();
    });
  }
}
