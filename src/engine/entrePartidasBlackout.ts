import * as THREE from "three";
import {
  BufferTarget,
  CanvasSource,
  Output,
  Quality,
  Mp4OutputFormat,
  getFirstEncodableVideoCodec,
} from "mediabunny";
import {
  createDiner,
  createDinnerRoom,
  type DinnerSpeaker,
  type DinerRig,
} from "./entrePartidasDinner";

export type BlackoutSpeaker = DinnerSpeaker | "mora";
export type BlackoutShot = "wide" | "group" | "bruno" | "martina" | "tomas" | "valentina" | "ernesto" | "mora" | "phone" | "package" | "candle" | "merch" | "recording" | "winner" | "sofa" | "arcade" | "studio";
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
export type BlackoutSet = {
  scene: THREE.Scene;
  actors: ActorRig[];
  roomLights: THREE.PointLight[];
  ambient: THREE.HemisphereLight;
  key: THREE.DirectionalLight;
  phones: PhoneProp[];
  candleLights: THREE.PointLight[];
  candleFlames: THREE.Mesh[];
  exteriorObjects: THREE.Object3D[];
  interiorObjects: THREE.Object3D[];
  exteriorWindows: THREE.Mesh[];
  blackoutHiddenObjects: THREE.Object3D[];
  streetLampLight: THREE.PointLight;
  streetLampBulb: THREE.Mesh;
  nightSky: THREE.Group;
  daySky: THREE.Group;
  windowNightView: THREE.Group;
  windowDayView: THREE.Group;
  daylight: THREE.DirectionalLight;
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
  // Mora has the same visible dining chair as the other five characters.
  // Her seated pose already matches the shared chair seat height; build the chair
  // as part of her rig so it stays aligned in both T2E2 and T2E3.
  const chairWood = mat("#6e5038", .58);
  const chairFabric = mat("#7d6550", .95);
  box(root, [.96, 1.58, .16], chairWood, [0, 1.40, -.72]);
  box(root, [.82, 1.35, .08], chairFabric, [0, 1.43, -.615]);
  box(root, [1.02, .16, .96], chairWood, [0, .78, -.12]);
  for (const side of [-1, 1]) {
    box(root, [.10, .90, .10], chairWood, [side * .41, .32, -.43]);
    box(root, [.10, .90, .10], chairWood, [side * .41, .32, .25]);
  }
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
  // Keep the afro cap behind the skin plane; a separate hairline sits clearly in front.
  // This removes the coplanar forehead surfaces that produced visible texture flicker.
  box(face, [.90, .68, .79], hair, [0, .28, -.16]);
  box(face, [.84, .11, .075], hair, [0, .31, .40], false);
  // All visible curls sit clearly in front of the face or above the crown.
  // This prevents coplanar surfaces from shimmering during phone-light close-ups.
  const curls: Array<[number, number, number, number]> = [
    [-.40,.48,.53,.20],[-.22,.60,.48,.22],[0,.65,.46,.22],[.22,.60,.48,.22],[.40,.48,.53,.20],
    [-.46,.22,.49,.18],[.46,.22,.49,.18],[-.43,-.04,.47,.18],[.43,-.04,.47,.18],
    [-.30,.72,.24,.22],[-.08,.78,.22,.22],[.18,.75,.22,.22],[.38,.66,.19,.20],
    [-.38,.66,-.22,.22],[-.18,.78,-.28,.22],[.08,.80,-.28,.22],[.32,.70,-.24,.22],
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

  // Only candles remain on the tabletop so no object crosses the characters' faces.
  const candleLights: THREE.PointLight[] = [];
  const candleFlames: THREE.Mesh[] = [];
  const candleSpecs: Array<[number, number, number]> = [
    [-2.12, .28, .38],
    [2.16, .35, .50],
  ];
  candleSpecs.forEach(([x, z, height]) => {
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(.12, .14, .14, 12),
      mat("#d6c9ac", .76),
    );
    base.position.set(x, .01, z);
    table.add(base);
    const wax = new THREE.Mesh(
      new THREE.CylinderGeometry(.052, .052, height, 10),
      mat("#eee5d0", .9),
    );
    wax.position.set(x, .08 + height / 2, z);
    table.add(wax);
    const flame = new THREE.Mesh(
      new THREE.SphereGeometry(.075, 10, 8),
      new THREE.MeshBasicMaterial({ color: "#ffbe5a", transparent: true, opacity: 0 }),
    );
    flame.scale.set(.62, 1.6, .62);
    flame.position.set(x, .16 + height, z);
    table.add(flame);
    const light = new THREE.PointLight(0xffb95f, 0, 5.5, 2);
    light.position.set(x, .28 + height, z);
    table.add(light);
    candleFlames.push(flame);
    candleLights.push(light);
  });
  return { candleLights, candleFlames };
}

function addHandheldProduct(actor: ActorRig) {
  // The single blank pantry packet is held low by Bruno, never left on the table.
  const packet = new THREE.Group();
  packet.name = "blackout-handheld-product";
  packet.position.set(-.56, 1.42, .56);
  packet.rotation.z = -.08;
  box(packet, [.48, .58, .12], mat("#b9854e", .68), [0, 0, 0]);
  box(packet, [.44, .12, .13], mat("#583a2a", .72), [0, .18, .01], false);
  box(packet, [.24, .13, .012], mat("#f3e0bd", .88), [0, -.10, .068], false);
  actor.root.add(packet);
}

export function buildBlackoutSet(): BlackoutSet {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#111722");
  scene.fog = new THREE.Fog("#111722", 24, 55);
  createDinnerRoom(scene);

  // The episode uses its own open night window; hide the opaque placeholder glass,
  // wallpaper panel and the floating shelf/books that read as a thick brown bar.
  scene.traverse(object => {
    if (object.userData.blackoutCreamCeiling === true ||
        object.userData.blackoutWindowGlass === true ||
        object.userData.blackoutReplaceWithNightView === true ||
        object.userData.blackoutRemoveInEpisode === true) {
      object.visible = false;
    }
  });

  // Oversized cream back wall fills the top and both sides of every interior frame.
  const fullFrameWall = box(
    scene,
    [240, 116, .32],
    mat("#d4c8b7", .98),
    [0, 46, -18.4],
    false,
  );
  fullFrameWall.userData.blackoutInteriorBackdrop = true;

  // A tiled floor texture repeated over a much larger plane reaches the bottom edge
  // even in the closer group framing and individual character close-ups.
  const tileCanvas = document.createElement("canvas");
  tileCanvas.width = 512;
  tileCanvas.height = 512;
  const tileContext = tileCanvas.getContext("2d");
  if (!tileContext) throw new Error("No se pudo crear la textura del piso.");
  const tileSize = 64;
  for (let row = 0; row < 8; row++) {
    for (let column = 0; column < 8; column++) {
      tileContext.fillStyle = (row + column) % 2 === 0 ? "#c5c1b8" : "#bbb7ae";
      tileContext.fillRect(column * tileSize, row * tileSize, tileSize, tileSize);
    }
  }
  tileContext.strokeStyle = "#918d85";
  tileContext.lineWidth = 3;
  for (let grid = 0; grid <= 8; grid++) {
    const p = grid * tileSize;
    tileContext.beginPath();
    tileContext.moveTo(p, 0);
    tileContext.lineTo(p, 512);
    tileContext.stroke();
    tileContext.beginPath();
    tileContext.moveTo(0, p);
    tileContext.lineTo(512, p);
    tileContext.stroke();
  }
  const tileMap = new THREE.CanvasTexture(tileCanvas);
  tileMap.colorSpace = THREE.SRGBColorSpace;
  tileMap.wrapS = THREE.RepeatWrapping;
  tileMap.wrapT = THREE.RepeatWrapping;
  tileMap.repeat.set(22, 22);
  tileMap.anisotropy = 4;
  const fullFrameFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(220, 220),
    new THREE.MeshStandardMaterial({ map: tileMap, roughness: .94 }),
  );
  fullFrameFloor.rotation.x = -Math.PI / 2;
  fullFrameFloor.position.set(0, -1.985, -2);
  fullFrameFloor.receiveShadow = false;
  fullFrameFloor.userData.blackoutInteriorBackdrop = true;
  scene.add(fullFrameFloor);

  // Through the rear window there is now a genuine night-sky view, not a beige panel.
  const windowNightView = new THREE.Group();
  windowNightView.position.set(3.9, 2.5, -12.60);
  const windowSkyPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(5.20, 3.05),
    new THREE.MeshBasicMaterial({ color: "#111b2a", fog: false, toneMapped: false }),
  );
  windowNightView.add(windowSkyPlane);
  let windowSeed = 73129;
  const windowRandom = () => {
    windowSeed = (windowSeed * 1664525 + 1013904223) >>> 0;
    return windowSeed / 4294967296;
  };
  const windowStarPositions = new Float32Array(150 * 3);
  for (let i = 0; i < 150; i++) {
    windowStarPositions[i * 3] = (windowRandom() - .5) * 4.95;
    windowStarPositions[i * 3 + 1] = (windowRandom() - .5) * 2.80;
    windowStarPositions[i * 3 + 2] = .055;
  }
  const windowStarGeometry = new THREE.BufferGeometry();
  windowStarGeometry.setAttribute("position", new THREE.BufferAttribute(windowStarPositions, 3));
  const windowStars = new THREE.Points(
    windowStarGeometry,
    new THREE.PointsMaterial({
      color: "#fff3dc",
      size: 2.8,
      sizeAttenuation: false,
      transparent: true,
      opacity: .96,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    }),
  );
  windowStars.frustumCulled = false;
  windowNightView.add(windowStars);
  const windowMoon = new THREE.Mesh(
    new THREE.SphereGeometry(.38, 20, 16),
    new THREE.MeshBasicMaterial({ color: "#fff0cd", fog: false, toneMapped: false }),
  );
  windowMoon.position.set(1.55, .82, .075);
  windowNightView.add(windowMoon);
  scene.add(windowNightView);
  const windowDayView = new THREE.Group();
  windowDayView.position.copy(windowNightView.position);
  const windowDaySky = new THREE.Mesh(new THREE.PlaneGeometry(5.20,3.05),new THREE.MeshBasicMaterial({color:'#62b9f4',fog:false,toneMapped:false}));
  windowDayView.add(windowDaySky);
  const windowSunDisk = new THREE.Mesh(new THREE.CircleGeometry(.43,32),new THREE.MeshBasicMaterial({color:'#fff2a8',fog:false,toneMapped:false}));
  windowSunDisk.position.set(1.55,.78,.08); windowDayView.add(windowSunDisk);
  const windowCloudMat = new THREE.MeshBasicMaterial({color:'#fffdf3',fog:false,toneMapped:false});
  [[-1.45,.55,.30],[.05,-.42,.23],[-1.0,-.65,.18]].forEach(([x,y,r])=>{const cloud=new THREE.Mesh(new THREE.CircleGeometry(r,20),windowCloudMat);cloud.position.set(x,y,.09);windowDayView.add(cloud);});
  windowDayView.visible=false; scene.add(windowDayView);

  // The T1 apartment scene already contains the full front facade at x=35.
  // A wide, dense star field fills the entire visible night sky behind the buildings.
  const nightSky = new THREE.Group();
  nightSky.position.set(35, 0, -34);

  // Deterministic pseudo-random points keep every render identical.
  let seed = 20261212;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const makeStarField = (count: number, size: number, opacity: number, spread = 1) => {
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      // Spread stars well beyond both neighboring buildings and over the full upper sky.
      positions[i * 3] = (random() * 76 - 38) * spread;
      positions[i * 3 + 1] = 7 + random() * 62;
      positions[i * 3 + 2] = (random() - .5) * .15;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const points = new THREE.Points(
      geometry,
      new THREE.PointsMaterial({
        color: "#f8f3df",
        size,
        sizeAttenuation: false,
        transparent: true,
        opacity,
        depthWrite: false,
        fog: false,
        toneMapped: false,
      }),
    );
    points.frustumCulled = false;
    nightSky.add(points);
  };
  makeStarField(560, 2.5, .88);
  makeStarField(115, 4.0, .98, .92);

  // One large, fully illuminated moon (not a crescent), clearly above the rooftops.
  const fullMoon = new THREE.Mesh(
    new THREE.SphereGeometry(2.45, 32, 24),
    new THREE.MeshBasicMaterial({
      color: "#fff2d0",
      fog: false,
      toneMapped: false,
    }),
  );
  fullMoon.position.set(9.5, 32.4, 0);
  nightSky.add(fullMoon);

  scene.add(nightSky);
  const daySky = new THREE.Group(); daySky.position.set(35,0,-34);
  const daySkyPlane = new THREE.Mesh(new THREE.PlaneGeometry(130,110),new THREE.MeshBasicMaterial({color:'#69c2f7',fog:false,toneMapped:false}));
  daySkyPlane.position.set(0,42,0); daySky.add(daySkyPlane);
  const exteriorSun = new THREE.Mesh(new THREE.CircleGeometry(4.2,48),new THREE.MeshBasicMaterial({color:'#fff0a5',fog:false,toneMapped:false}));
  exteriorSun.position.set(19,35,.08); daySky.add(exteriorSun);
  const exteriorCloudMat = new THREE.MeshBasicMaterial({color:'#fffdf5',fog:false,toneMapped:false});
  [[-27,24,5],[-10,40,3.4],[25,20,4.4],[3,57,3.8]].forEach(([x,y,r])=>{const cloud=new THREE.Mesh(new THREE.CircleGeometry(r,24),exteriorCloudMat);cloud.position.set(x,y,.1);daySky.add(cloud);});
  daySky.visible=false; scene.add(daySky);

  // Neighbor buildings frame the apartment from the same street-level perspective.
  // Group origin stays at x=35 so the full exterior neighborhood hides with the opening shot.
  const neighborhood = new THREE.Group();
  neighborhood.position.set(35,0,0);
  const neighborhoodWindows: THREE.Mesh[] = [];
  const warmWindow = () => new THREE.MeshBasicMaterial({color:"#f1c982",toneMapped:false});
  const trimMat = mat("#655d53",.82);
  const lowerFacade = mat("#b7aa97",.94);
  const lowerAccent = mat("#d5c8b3",.92);
  const lowerX = -12.25;
  const streetBase = -2.13;

  // Left: a noticeably lower three-storey residential block.
  box(neighborhood,[8.8,9.2,1.05],lowerFacade,[lowerX,streetBase+4.6,-4.95],false);
  box(neighborhood,[9.1,.34,1.16],lowerAccent,[lowerX,streetBase+9.22,-4.95],false);
  box(neighborhood,[8.95,.16,1.08],trimMat,[lowerX,streetBase+.12,-4.95],false);
  const leftFrontZ = -4.39;
  for(let floor=0;floor<3;floor++){
    const y=streetBase+1.72+floor*2.78;
    for(let column=0;column<3;column++){
      if(floor===0 && column===1) continue;
      const x=lowerX+(column-1)*2.55;
      box(neighborhood,[1.42,1.56,.09],trimMat,[x,y,leftFrontZ],false);
      const pane=box(neighborhood,[1.28,1.40,.025],warmWindow(),[x,y,leftFrontZ+.065],false);
      neighborhoodWindows.push(pane);
      box(neighborhood,[.055,1.42,.06],lowerAccent,[x,y,leftFrontZ+.10],false);
      box(neighborhood,[1.32,.055,.06],lowerAccent,[x,y,leftFrontZ+.10],false);
    }
  }
  // A clearly visible street-facing entrance on the lower left building.
  box(neighborhood,[1.48,2.34,.13],trimMat,[lowerX,-.98,leftFrontZ+.015],false);
  box(neighborhood,[1.22,2.12,.045],mat("#594a3e",.9),[lowerX,-1.00,leftFrontZ+.105],false);
  box(neighborhood,[.08,.08,.055],mat("#d7b46c",.55,.3),[lowerX+.42,-1.00,leftFrontZ+.145],false);
  box(neighborhood,[1.58,.18,.35],lowerAccent,[lowerX,-2.02,leftFrontZ+.27],false);

  // Right: a separate two-storey house with a pitched terracotta roof.
  const houseX=12.25;
  const houseWall=mat("#e0d0b8",.94);
  const houseTrim=mat("#765a48",.82);
  const roofMat=mat("#8e4938",.88);
  box(neighborhood,[9.15,5.75,8.45],houseWall,[houseX,streetBase+2.875,-.62],false);
  // Front gable above the two-storey facade.
  const gableShape=new THREE.Shape();
  gableShape.moveTo(-4.62,0);
  gableShape.lineTo(4.62,0);
  gableShape.lineTo(0,2.0);
  gableShape.closePath();
  const gable=new THREE.Mesh(new THREE.ShapeGeometry(gableShape),houseWall);
  gable.position.set(houseX,streetBase+5.75,-4.87);
  gable.castShadow=false;
  gable.receiveShadow=false;
  neighborhood.add(gable);
  const roofLeft=box(neighborhood,[5.25,.24,9.1],roofMat,[houseX-2.32,streetBase+6.18,-.62],false);
  roofLeft.rotation.z=.42;
  const roofRight=box(neighborhood,[5.25,.24,9.1],roofMat,[houseX+2.32,streetBase+6.18,-.62],false);
  roofRight.rotation.z=-.42;
  const houseFrontZ = 3.70;
  for(let floor=0;floor<2;floor++){
    const y=streetBase+1.65+floor*2.78;
    for(const side of [-1,1]){
      const x=houseX+side*2.28;
      box(neighborhood,[1.48,1.50,.09],houseTrim,[x,y,houseFrontZ],false);
      const pane=box(neighborhood,[1.34,1.36,.025],warmWindow(),[x,y,houseFrontZ+.065],false);
      neighborhoodWindows.push(pane);
      box(neighborhood,[.055,1.38,.06],lowerAccent,[x,y,houseFrontZ+.10],false);
      box(neighborhood,[1.38,.055,.06],lowerAccent,[x,y,houseFrontZ+.10],false);
    }
  }
  // Front door, visible from the street, placed between the ground-floor windows.
  box(neighborhood,[1.58,2.34,.13],houseTrim,[houseX,-.98,houseFrontZ+.015],false);
  box(neighborhood,[1.32,2.12,.045],mat("#624b3b",.9),[houseX,-1.00,houseFrontZ+.105],false);
  box(neighborhood,[.08,.08,.055],mat("#d7b46c",.55,.3),[houseX+.47,-1.00,houseFrontZ+.145],false);
  // Short front path and garden beds make the right-hand building read as a house.
  box(neighborhood,[1.7,.08,3.3],lowerAccent,[houseX,-2.06,5.25],false);
  box(neighborhood,[2.0,.48,1.1],mat("#7b8060",.97),[houseX-3.55,-1.88,4.6],false);
  scene.add(neighborhood);

  // Add warm window panels which visibly switch off during the establishing shot.
  const exteriorWindows: THREE.Mesh[] = [...neighborhoodWindows];
  const windowMaterial = new THREE.MeshBasicMaterial({ color: "#f1c982", toneMapped: false });
  const windowPositions: Array<[number, number]> = [
    [31.15, 2.47], [35, 2.47], [38.85, 5.29],
    [31.15, 8.11], [35, 11], [38.85, 13.82],
  ];
  windowPositions.forEach(([x, y]) => {
    const pane = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.16, .018), windowMaterial.clone());
    pane.position.set(x, y, -4.075);
    pane.castShadow = false;
    pane.receiveShadow = false;
    scene.add(pane);
    exteriorWindows.push(pane);
  });
  const exteriorAmbient = new THREE.HemisphereLight(0xc4d8f0, 0x34313b, .92);
  exteriorAmbient.position.set(35, 12, 8);
  scene.add(exteriorAmbient);
  const exteriorKey = new THREE.DirectionalLight(0xb9c9e4, .58);
  exteriorKey.position.set(28, 18, 9);
  exteriorKey.target.position.set(35, 6, -4.5);
  scene.add(exteriorKey, exteriorKey.target);

  // A traditional streetlamp at the sidewalk edge; its bulb and light follow the blackout.
  const streetLamp = new THREE.Group();
  streetLamp.position.set(35, 0, 0);
  const lampX = -7.6;
  const lampZ = 1.0;
  const lampMetal = mat("#292e31", .56, .42);
  box(streetLamp, [.20, 7.35, .20], lampMetal, [lampX, 1.72, lampZ], false);
  box(streetLamp, [.72, .24, .72], mat("#4b4d4b", .78), [lampX, -1.88, lampZ], false);
  const lampArm = box(streetLamp, [1.35, .16, .16], lampMetal, [lampX + .62, 5.22, lampZ], false);
  lampArm.rotation.z = -.05;
  box(streetLamp, [.78, .16, .46], lampMetal, [lampX + 1.12, 5.08, lampZ], false);
  const streetLampBulb = new THREE.Mesh(
    new THREE.SphereGeometry(.22, 16, 12),
    new THREE.MeshBasicMaterial({ color: "#ffe2a8", fog: false, toneMapped: false }),
  );
  streetLampBulb.position.set(lampX + 1.12, 4.88, lampZ);
  streetLamp.add(streetLampBulb);
  scene.add(streetLamp);
  const streetLampLight = new THREE.PointLight(0xffd58a, 4.2, 18, 1.65);
  streetLampLight.position.set(35 + lampX + 1.12, 4.88, lampZ);
  streetLampLight.castShadow = false;
  scene.add(streetLampLight);

  const roomLights: THREE.PointLight[] = [];
  const blackoutHiddenObjects: THREE.Object3D[] = [];
  scene.traverse(object => {
    if (object instanceof THREE.PointLight && object.position.x < 24) roomLights.push(object);
    // The beige placeholder behind the window is replaced by the night-sky plane permanently.
    if (object.userData.blackoutHideOnOutage === true &&
        object.userData.blackoutReplaceWithNightView !== true &&
        object.userData.blackoutCreamCeiling !== true) {
      // The ceiling slab is removed for the entire episode, including after power returns.
      blackoutHiddenObjects.push(object);
    }
  });

  const ambient = new THREE.HemisphereLight(0xc8d9ee, 0x4c4036, .92);
  scene.add(ambient);
  const key = new THREE.DirectionalLight(0xffe6c6, .48);
  key.position.set(-5, 8, 5);
  scene.add(key);
  const daylight = new THREE.DirectionalLight(0xffe7bd,2.8);
  daylight.position.set(4.5,8.5,-10.5); daylight.target.position.set(-1.8,-.8,1.8); daylight.visible=false;
  scene.add(daylight,daylight.target);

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

  const bruno = actors.find(actor => actor.name === "bruno");
  if (bruno) addHandheldProduct(bruno);

  const props = addTableAndProps(scene);
  const phones = actors.map((actor, index) => createPhone(actor, scene, index));
  const exteriorObjects = scene.children.filter(object => object.position.x > 24);
  // Keep the ceiling slab excluded from the interior visibility toggle.
  // It was hidden during setup, but this broad list otherwise made it visible again
  // as soon as the camera switched from the exterior opening to the apartment.
  const interiorObjects = scene.children.filter(
    object => object.position.x <= 24 && object.userData.blackoutCreamCeiling !== true,
  );
  return {
    scene,
    actors,
    roomLights,
    ambient,
    key,
    phones,
    candleLights: props.candleLights,
    candleFlames: props.candleFlames,
    exteriorObjects,
    interiorObjects,
    exteriorWindows,
    blackoutHiddenObjects,
    streetLampLight,
    streetLampBulb,
    nightSky,
    daySky,
    windowNightView,
    windowDayView,
    daylight,
  };
}

export function updateBlackoutSet(
  set: BlackoutSet,
  time: number,
  cue: BlackoutCue | undefined,
  powerBackAt: number,
  powerOffAt: number,
  storyStartAt: number,
) {
  const exteriorActive = time < storyStartAt;
  set.exteriorObjects.forEach(object => { object.visible = exteriorActive; });
  set.interiorObjects.forEach(object => { object.visible = !exteriorActive; });

  const outage = time >= powerOffAt && time < powerBackAt;
  const exteriorFlickerStart = powerOffAt - .30;
  set.exteriorWindows.forEach((window,index) => {
    const flickerOn = time < exteriorFlickerStart ||
      (time < powerOffAt && Math.sin((time - exteriorFlickerStart) * 92 + index * .8) > -.15);
    (window.material as THREE.MeshBasicMaterial).color.set(flickerOn ? "#f1c982" : "#111a27");
  });
  const streetLampOn = time < exteriorFlickerStart ||
    (time < powerOffAt && Math.sin((time - exteriorFlickerStart) * 92 + 1.7) > -.15);
  set.streetLampLight.intensity = streetLampOn ? 4.2 : 0;
  (set.streetLampBulb.material as THREE.MeshBasicMaterial).color.set(
    streetLampOn ? "#ffe2a8" : "#373b3e",
  );

  const introOffset = Math.max(0, storyStartAt - 1.55);
  let roomFactor = outage ? 0 : 1;
  if (time >= powerOffAt - .30 && time < powerOffAt) {
    const flicker = Math.sin((time - (powerOffAt - .30)) * 92) > -.15 ? 1 : .12;
    roomFactor *= flicker;
  }
  set.roomLights.forEach(light => { light.intensity = 9 * roomFactor; });
  set.ambient.intensity = outage ? 0 : .92 * roomFactor;
  set.key.intensity = outage ? 0 : .48 * roomFactor;
  set.blackoutHiddenObjects.forEach(object => { object.visible = !outage; });
  (set.scene.background as THREE.Color).set(outage ? "#020307" : "#111722");
  if (exteriorActive) {
    set.scene.fog = null;
  } else {
    if (!set.scene.fog) set.scene.fog = new THREE.Fog("#111722",24,55);
    set.scene.fog.color.set(outage ? "#000000" : "#111722");
  }

  const candleOn = time >= powerOffAt && time < powerBackAt;
  set.candleLights.forEach((light, index) => {
    light.intensity = candleOn ? 2.45 + Math.sin(time * 9.2 + index) * .18 : 0;
  });
  set.candleFlames.forEach((flame, index) => {
    (flame.material as THREE.MeshBasicMaterial).opacity = candleOn ? .96 : 0;
    flame.scale.y = candleOn ? 1.50 + Math.sin(time * 10 + index) * .10 : 0.01;
  });

  set.phones.forEach(phone => {
    const phoneDead = (phone.actor.name === "tomas" && time >= 21.6 + introOffset) ||
      (phone.actor.name === "bruno" && time >= powerBackAt - .55);
    const active = time >= powerOffAt && time < powerBackAt && !phoneDead;
    phone.actor.root.updateMatrixWorld(true);
    phone.light.intensity = active ? 12 : 0;
    phone.beam.visible = active;
    (phone.beam.material as THREE.MeshBasicMaterial).opacity = active ? .055 : 0;
    (phone.screen.material as THREE.MeshBasicMaterial).color.set(phoneDead ? "#03070a" : active ? "#a4c8df" : "#183b4b");
    if (active) {
      const origin = phone.actor.root.localToWorld(new THREE.Vector3(.43, 2.05, .66));
      const target = phone.actor.root.localToWorld(new THREE.Vector3(0, 2.96, .12));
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

export function frameExteriorCamera(camera: THREE.PerspectiveCamera) {
  // Front-facing street-level view, tilted upward with room for the night sky.
  // Pull back enough to include the lower block at left and the two-storey house at right.
  // Keep the viewpoint from the opposite sidewalk and tilt upward toward the night sky.
  camera.position.set(35, -0.35, 39);
  camera.lookAt(35, 10.7, -4.72);
  camera.fov = 54;
  camera.updateProjectionMatrix();
}

export function frameCamera(camera: THREE.PerspectiveCamera, shot: BlackoutShot, set: BlackoutSet, cue?: BlackoutCue) {
  const subject = cue ? speakerPosition(set, cue.speaker) : new THREE.Vector3(0, .95, -1.0);
  if (shot === "phone") {
    camera.position.set(-1.9, 2.15, 7.4);
    camera.lookAt(-1.95, .95, -1.05);
    camera.fov = 33;
  } else if (shot === "package") {
    camera.position.set(-1.72, 1.38, 6.2);
    camera.lookAt(-2.49, -.50, -1.25);
    camera.fov = 35;
  } else if (shot === "merch") {
    camera.position.set(-.15, 2.45, 7.7);
    camera.lookAt(0, .36, -.18);
    camera.fov = 38;
  } else if (shot === "recording") {
    camera.position.set(5.55, 3.0, 7.7);
    camera.lookAt(3.45, 1.02, -.55);
    camera.fov = 36;
  } else if (shot === "candle") {
    camera.position.set(2.9, 1.55, 5.4);
    camera.lookAt(1.9, -.62, -.05);
    camera.fov = 32;
  } else if (shot === "wide" || shot === "group") {
    // One closer group-wide composition only; no second distant general shot.
    camera.position.set(.15, 4.25, 17.5);
    camera.lookAt(0, 1.12, -1.1);
    camera.fov = 60;
  } else {
    camera.position.set(subject.x * .66, 2.75, subject.z + 7.7);
    camera.lookAt(subject.x, 1.16, subject.z);
    camera.fov = 34;
  }
  camera.updateProjectionMatrix();
}

export function drawCaptions(ctx: CanvasRenderingContext2D, pkg: Pick<BlackoutPackage, "width" | "height" | "dialogue">, time: number) {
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
  // One unified title card, held long enough to read over the lit exterior.
  const titleStart = .20;
  const titleEnd = 3.35;
  if (time >= titleStart && time < titleEnd) {
    const fadeIn = Math.min(1,(time-titleStart)/.25);
    const fadeOut = Math.min(1,(titleEnd-time)/.30);
    ctx.save();
    ctx.globalAlpha = Math.max(0,Math.min(fadeIn,fadeOut));
    const panelX = pkg.width * .07;
    const panelY = pkg.height * .355;
    const panelW = pkg.width * .86;
    const panelH = pkg.height * .285;
    ctx.fillStyle = "rgba(4,10,18,.78)";
    ctx.fillRect(panelX,panelY,panelW,panelH);
    ctx.strokeStyle = "rgba(215,232,173,.82)";
    ctx.lineWidth = 2 * scale;
    ctx.strokeRect(panelX,panelY,panelW,panelH);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#d7e8ad";
    ctx.font = "900 " + Math.round(24 * scale) + "px Arial";
    ctx.fillText("INGREDORA ORIGINALS",pkg.width/2,pkg.height*.405);
    ctx.fillStyle = "#fffaf0";
    ctx.font = "900 " + Math.round(51 * scale) + "px Arial Black,Arial";
    ctx.fillText("ENTRE PARTIDAS",pkg.width/2,pkg.height*.505);
    ctx.fillStyle = "#f0d18b";
    ctx.font = "900 " + Math.round(25 * scale) + "px Arial";
    ctx.fillText("CAPÍTULO 1 · SE CORTÓ TODO",pkg.width/2,pkg.height*.595);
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
    ctx.strokeRect(pkg.width * .10, pkg.height * .22, pkg.width * .80, pkg.height * .56);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#d7e8ad";
    ctx.font = "900 " + Math.round(22 * scale) + "px Arial";
    ctx.fillText("INGREDORA ORIGINALS", pkg.width / 2, pkg.height * .31);
    ctx.fillStyle = "#fffaf0";
    ctx.font = "900 " + Math.round(58 * scale) + "px Arial Black,Arial";
    ctx.fillText("ENTRE PARTIDAS", pkg.width / 2, pkg.height * .435);
    ctx.fillStyle = "#f0d18b";
    ctx.font = "900 " + Math.round(24 * scale) + "px Arial";
    ctx.fillText("CAPÍTULO 1 · SE CORTÓ TODO", pkg.width / 2, pkg.height * .54);
    ctx.fillStyle = "#f0d18b";
    ctx.font = "900 " + Math.round(34 * scale) + "px Arial";
    ctx.fillText("CONTINUARÁ…", pkg.width / 2, pkg.height * .66);
    ctx.restore();
  }
}

export async function renderEntrePartidasBlackoutToMP4(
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
  const format = new Mp4OutputFormat({ fastStart: "in-memory" });
  const videoQuality = new Quality({ bitrate: 6_500_000 });
  const videoCodec = await getFirstEncodableVideoCodec(
    format.getSupportedVideoCodecs(),
    { width: pkg.width, height: pkg.height, frameRate: pkg.fps, quality: videoQuality },
  );
  if (!videoCodec) {
    throw new Error("El navegador de render no tiene un codificador compatible con MP4.");
  }

  const totalFrames = Math.round(pkg.durationSeconds * pkg.fps);
  const renderer = new THREE.WebGLRenderer({
    antialias: false,
    alpha: false,
    powerPreference: "high-performance",
  });
  renderer.setSize(pkg.width, pkg.height, false);
  renderer.setPixelRatio(1);
  // SwiftShader in GitHub Actions is CPU-bound; avoid per-frame shadow work.
  // The scene keeps its baked lighting, emissive candles and phone beams.
  renderer.shadowMap.enabled = false;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .96;

  const set = buildBlackoutSet();
  const camera = new THREE.PerspectiveCamera(48, pkg.width / pkg.height, .1, 100);
  const desiredCamera = new THREE.PerspectiveCamera(48, pkg.width / pkg.height, .1, 100);
  const storyStartAt = pkg.dialogue[0].start;
  const powerOffAt = storyStartAt - .55;
  const lightReturnsCue = pkg.dialogue.find(item => item.id === "28-bruno-volvio-luz")
    ?? pkg.dialogue[pkg.dialogue.length - 1];
  const powerBackAt = Math.max(28.6 + Math.max(0, storyStartAt - 1.55), lightReturnsCue.start - 2.8);
  const canvas = document.createElement("canvas");
  canvas.width = pkg.width;
  canvas.height = pkg.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No se pudo crear el lienzo de T2E1.");

  const target = new BufferTarget();
  const output = new Output({ format, target });
  const videoSource = new CanvasSource(canvas, {
    codec: videoCodec,
    quality: videoQuality,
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
      let shot = cue?.shot ?? heldCue?.shot ?? "wide";
      const exteriorShot = time < storyStartAt;
      if (!exteriorShot && time >= powerBackAt && time <= lightReturnsCue.end) {
        shot = "group";
      }
      updateBlackoutSet(set, time, cue, powerBackAt, powerOffAt, storyStartAt);
      const powerIsOff = time >= powerOffAt && time < powerBackAt;
      // The larger cream wall and floor backdrops fill every indoor framing.
      // Keep the established black void during the outage, when only candle/phone
      // illumination is visible; after power returns, no shot exposes a night sky.
      if (!exteriorShot && !powerIsOff) {
        (set.scene.background as THREE.Color).set("#e8decd");
        if (set.scene.fog) set.scene.fog.color.set("#e8decd");
      }
      if (exteriorShot) frameExteriorCamera(desiredCamera);
      else frameCamera(desiredCamera, shot, set, cue ?? heldCue);
      const cameraShot = exteriorShot ? "exterior" :
        (shot === "wide" || shot === "group" ? "group" : shot);
      if (cameraShot !== previousShot || frame === 0) {
        camera.position.copy(desiredCamera.position);
        camera.quaternion.copy(desiredCamera.quaternion);
        camera.fov = desiredCamera.fov;
        previousShot = cameraShot;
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
    if (!target.buffer?.byteLength) throw new Error("El render terminó sin generar el MP4.");
    return new Blob([target.buffer], { type: "video/mp4" });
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
