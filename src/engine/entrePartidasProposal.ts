import * as THREE from "three";
import {
  BufferTarget, CanvasSource, Output, Quality, Mp4OutputFormat, getFirstEncodableVideoCodec,
} from "mediabunny";
import {
  buildBlackoutSet, updateBlackoutSet, frameCamera, frameExteriorCamera, drawCaptions,
  type BlackoutSet, type BlackoutCue,
} from "./entrePartidasBlackout";

export type ProposalPackage = {
  schemaVersion: 1;
  engineVersion: "entre-partidas-proposal-1.0.0";
  id: string;
  title: string;
  chapterNumber: number;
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
export type ProposalProgress = { frame: number; totalFrames: number; percent: number };

type Extras = {
  merch: THREE.Group;
  tripod: THREE.Group;
  caps: Array<{ cap: THREE.Group; badge: THREE.Group }>;
  revealAt: number;
  capsAt: number;
  recordingAt: number;
};

const mat = (color: string, roughness = .82, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });
const box = (parent: THREE.Object3D, size: [number, number, number], material: THREE.Material,
  pos: [number, number, number], cast = true) => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...pos); mesh.castShadow = cast; mesh.receiveShadow = true; parent.add(mesh); return mesh;
};

function logoTexture() {
  const canvas = document.createElement("canvas"); canvas.width = 768; canvas.height = 256;
  const ctx = canvas.getContext("2d"); if (!ctx) throw new Error("No se pudo crear el logo Ingredora.");
  const gradient = ctx.createLinearGradient(0, 0, 768, 256);
  gradient.addColorStop(0, "#173b32"); gradient.addColorStop(1, "#285947");
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, 768, 256);
  ctx.strokeStyle = "#d5e7b7"; ctx.lineWidth = 10; ctx.strokeRect(12, 12, 744, 232);
  ctx.fillStyle = "#f4f0df"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = "900 100px Arial"; ctx.fillText("INGREDORA", 384, 112);
  ctx.fillStyle = "#d5e7b7"; ctx.font = "700 25px Arial"; ctx.fillText("CREATORS CLUB", 384, 208);
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8;
  return texture;
}

function logoPatch(parent: THREE.Object3D, logo: THREE.Texture, w: number, h: number, p: [number, number, number]) {
  const patch = new THREE.Group(); patch.position.set(...p);
  patch.add(new THREE.Mesh(new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: logo, side: THREE.DoubleSide, toneMapped: false })));
  parent.add(patch); return patch;
}

function creatorCap(logo: THREE.Texture, scale = 1) {
  const cap = new THREE.Group();
  box(cap, [.76, .27, .66], mat("#234d3d", .72), [0, .15, 0]);
  box(cap, [.80, .075, .43], mat("#17362c", .76), [0, .02, .15]);
  box(cap, [.78, .075, .28], mat("#234d3d", .76), [0, .055, -.12]);
  logoPatch(cap, logo, .43, .14, [0, .17, .34]); cap.scale.setScalar(scale); return cap;
}

function addTee(parent: THREE.Object3D, logo: THREE.Texture, color: string, x: number, z: number) {
  const tee = new THREE.Group(); tee.position.set(x, .30, z);
  const fabric = mat(color, .96);
  box(tee, [.78, .16, .62], fabric, [0, 0, 0]);
  box(tee, [.25, .14, .24], fabric, [-.45, .005, -.10]);
  box(tee, [.25, .14, .24], fabric, [.45, .005, -.10]);
  logoPatch(tee, logo, .34, .115, [0, .086, .315]); parent.add(tee);
}

function makeExtras(set: BlackoutSet, pkg: ProposalPackage): Extras {
  set.phones.forEach(phone => { phone.group.visible = false; phone.light.intensity = 0; phone.beam.visible = false; });
  set.candleLights.forEach(light => { light.intensity = 0; });
  set.candleFlames.forEach(flame => { flame.visible = false; });
  set.actors.forEach(actor => {
    const packet = actor.root.children.find(child => child.name === "blackout-handheld-product");
    if (packet) packet.visible = false;
  });
  const logo = logoTexture();

  // El teléfono de Bruno queda sobre la mesa como callback del capítulo anterior.
  const tablePhone = new THREE.Group(); tablePhone.position.set(-2.30, -.005, .35);
  box(tablePhone, [.35, .055, .58], mat("#171c22", .34, .18), [0, 0, 0]);
  box(tablePhone, [.29, .012, .48], new THREE.MeshBasicMaterial({ color: "#09141a", toneMapped: false }), [0, .035, 0], false);
  box(tablePhone, [.16, .012, .018], mat("#b64a4a", .54), [0, .043, -.12], false);
  box(tablePhone, [.055, .012, .018], mat("#e5d8bb", .65), [0, .043, .12], false);
  const cable = new THREE.CatmullRomCurve3([
    new THREE.Vector3(.16, .045, .08), new THREE.Vector3(.35, .075, .02),
    new THREE.Vector3(.53, .06, -.10), new THREE.Vector3(.62, .06, -.30),
  ]);
  tablePhone.add(new THREE.Mesh(new THREE.TubeGeometry(cable, 18, .025, 7, false), mat("#343a3b", .7)));
  box(tablePhone, [.22, .15, .20], mat("#e9e7dd", .4), [.69, .07, -.34]); set.scene.add(tablePhone);

  // Caja abierta de merchandising con remeras dobladas y gorras de Ingredora.
  const merch = new THREE.Group(); merch.visible = false; merch.position.set(.10, -.02, -.22); set.scene.add(merch);
  const carton = mat("#d9c8a7", .92), green = mat("#244a3a", .78), gold = mat("#c4a260", .45, .25);
  box(merch, [2.08, .13, 1.45], green, [0, .12, 0]);
  box(merch, [2.08, .58, .12], carton, [0, .43, .65]);
  box(merch, [2.08, .58, .12], carton, [0, .43, -.65]);
  box(merch, [.12, .58, 1.30], carton, [-.98, .43, 0]);
  box(merch, [.12, .58, 1.30], carton, [.98, .43, 0]);
  box(merch, [2.12, .035, .045], gold, [0, .70, .70]);
  logoPatch(merch, logo, 1.10, .32, [0, .44, .718]);
  addTee(merch, logo, "#e6e0d3", -.52, -.20);
  addTee(merch, logo, "#24483b", .43, -.20);
  addTee(merch, logo, "#27323a", 0, -.46);
  const firstCap = creatorCap(logo, .86); firstCap.position.set(-.55, .70, .27); merch.add(firstCap);
  const secondCap = creatorCap(logo, .78); secondCap.position.set(.55, .67, .28); secondCap.rotation.y = -.22; merch.add(secondCap);

  // Trípode con teléfono vertical: aparece cuando empieza la grabación del primer video.
  const tripod = new THREE.Group(); tripod.visible = false; tripod.position.set(4.48, -1.96, .20); set.scene.add(tripod);
  const metal = mat("#252d32", .48, .46), metalLight = mat("#59646a", .46, .52);
  const rod = (a: THREE.Vector3, b: THREE.Vector3, radius: number, material: THREE.Material) => {
    const d = b.clone().sub(a), mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, d.length(), 10), material);
    mesh.position.copy(a.clone().add(b).multiplyScalar(.5));
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); tripod.add(mesh);
  };
  const base = new THREE.Vector3(0, .10, 0);
  rod(base, new THREE.Vector3(-.46, 0, .38), .045, metal);
  rod(base, new THREE.Vector3(.46, 0, .38), .045, metal);
  rod(base, new THREE.Vector3(0, 0, -.48), .045, metal);
  rod(new THREE.Vector3(0, .10, 0), new THREE.Vector3(0, 2.70, 0), .055, metal);
  rod(new THREE.Vector3(-.28, 2.70, 0), new THREE.Vector3(.28, 2.70, 0), .055, metalLight);
  const mount = new THREE.Group(); mount.position.set(0, 2.91, -.04); mount.rotation.y = Math.PI; tripod.add(mount);
  box(mount, [.46, .82, .07], mat("#141a20", .28, .25), [0, 0, 0]);
  box(mount, [.39, .69, .012], mat("#141e28", .22, .12), [0, 0, .042], false);
  box(mount, [.12, .026, .018], mat("#e34e4b", .38), [0, .29, .052], false);

  // Las cinco personas creadoras incorporan la gorra; Mora mantiene su vestuario.
  const caps: Array<{ cap: THREE.Group; badge: THREE.Group }> = [];
  for (const actor of set.actors) {
    if (actor.name === "mora") continue;
    const cap = creatorCap(logo, .92); cap.visible = false; cap.position.set(0, .52, -.005); actor.head.add(cap);
    const badge = new THREE.Group(); badge.visible = false;
    const patch = new THREE.Mesh(new THREE.PlaneGeometry(.42, .18), new THREE.MeshBasicMaterial({
      map: logo, side: THREE.DoubleSide, toneMapped: false,
    }));
    patch.position.set(0, 2.12, .305); badge.add(patch); actor.root.add(badge);
    caps.push({ cap, badge });
  }
  const merchCue = pkg.dialogue.find(cue => cue.id === "27-mora-merch");
  const capCue = pkg.dialogue.find(cue => cue.id === "28-bruno-gorra");
  const recordCue = pkg.dialogue.find(cue => cue.id === "36-mora-grabacion");
  const chapterThree = pkg.chapterNumber === 3;
  return {
    merch, tripod, caps,
    revealAt: merchCue?.start ?? Number.POSITIVE_INFINITY,
    capsAt: capCue?.start ?? (chapterThree ? 0 : Number.POSITIVE_INFINITY),
    recordingAt: recordCue?.start ?? (chapterThree ? (pkg.dialogue[0]?.start ?? 0) : Number.POSITIVE_INFINITY),
  };
}

function drawProposalBranding(ctx: CanvasRenderingContext2D, pkg: ProposalPackage, time: number) {
  const scale = pkg.width / 720;
  if (time >= .20 && time < 3.45) {
    const alpha = Math.max(0, Math.min(1, (time - .20) / .25, (3.45 - time) / .30));
    ctx.save(); ctx.globalAlpha = alpha;
    const x = pkg.width * .07, y = pkg.height * .355, w = pkg.width * .86, h = pkg.height * .285;
    ctx.fillStyle = "rgba(4,10,18,.80)"; ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = "rgba(215,232,173,.86)"; ctx.lineWidth = 2 * scale; ctx.strokeRect(x, y, w, h);
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillStyle = "#d7e8ad"; ctx.font = "900 " + Math.round(24 * scale) + "px Arial";
    ctx.fillText("INGREDORA ORIGINALS", pkg.width / 2, pkg.height * .405);
    ctx.fillStyle = "#fffaf0"; ctx.font = "900 " + Math.round(52 * scale) + "px Arial Black,Arial";
    ctx.fillText("ENTRE PARTIDAS", pkg.width / 2, pkg.height * .505);
    ctx.fillStyle = "#f0d18b"; ctx.font = "900 " + Math.round(25 * scale) + "px Arial";
    ctx.fillText("CAPÍTULO " + pkg.chapterNumber + " · " + pkg.chapterTitle, pkg.width / 2, pkg.height * .595);
    ctx.restore();
  }
  if (time >= pkg.endCardStart) {
    const alpha = Math.max(0, Math.min(1, (time - pkg.endCardStart) / .5));
    ctx.save(); ctx.globalAlpha = alpha;
    const veil = ctx.createLinearGradient(0, 0, 0, pkg.height);
    veil.addColorStop(0, "rgba(9,19,17,.97)"); veil.addColorStop(.55, "rgba(15,34,26,.99)"); veil.addColorStop(1, "rgba(5,12,10,1)");
    ctx.fillStyle = veil; ctx.fillRect(0, 0, pkg.width, pkg.height);
    ctx.strokeStyle = "rgba(215,232,173,.68)"; ctx.lineWidth = 2 * scale;
    ctx.strokeRect(pkg.width * .10, pkg.height * .22, pkg.width * .80, pkg.height * .56);
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#d7e8ad";
    ctx.font = "900 " + Math.round(22 * scale) + "px Arial"; ctx.fillText("INGREDORA ORIGINALS", pkg.width / 2, pkg.height * .31);
    ctx.fillStyle = "#fffaf0"; ctx.font = "900 " + Math.round(58 * scale) + "px Arial Black,Arial";
    ctx.fillText("ENTRE PARTIDAS", pkg.width / 2, pkg.height * .435);
    ctx.fillStyle = "#f0d18b"; ctx.font = "900 " + Math.round(24 * scale) + "px Arial";
    ctx.fillText("CAPÍTULO " + pkg.chapterNumber + " · " + pkg.chapterTitle, pkg.width / 2, pkg.height * .54);
    ctx.font = "900 " + Math.round(34 * scale) + "px Arial"; ctx.fillText("CONTINUARÁ…", pkg.width / 2, pkg.height * .66);
    ctx.restore();
  }
}

export async function renderEntrePartidasProposalToMP4(
  pkg: ProposalPackage,
  onProgress: (progress: ProposalProgress) => void,
  signal?: AbortSignal,
): Promise<Blob> {
  if (pkg.schemaVersion !== 1 || pkg.engineVersion !== "entre-partidas-proposal-1.0.0")
    throw new Error("El paquete de La propuesta no es compatible con este renderer.");
  if (pkg.width !== 720 || pkg.height !== 1280 || pkg.fps !== 30)
    throw new Error("T2E2 requiere 720×1280 a 30 FPS.");
  if (!pkg.dialogue.length || pkg.durationSeconds <= 0 || pkg.dialogue.some(cue => cue.end <= cue.start))
    throw new Error("El capítulo necesita diálogos temporizados y una duración válida.");

  const format = new Mp4OutputFormat({ fastStart: "in-memory" });
  const quality = new Quality({ bitrate: 6_500_000 });
  const codec = await getFirstEncodableVideoCodec(format.getSupportedVideoCodecs(),
    { width: pkg.width, height: pkg.height, frameRate: pkg.fps, quality });
  if (!codec) throw new Error("El navegador de render no tiene un codificador MP4 compatible.");

  // Render the 3D scene at 75% linear resolution to reduce SwiftShader work on GitHub runners.
  // The final MP4 canvas remains full 720x1280, so delivery dimensions and frame rate do not change.
  const renderScale = 0.75;
  const renderWidth = Math.round(pkg.width * renderScale);
  const renderHeight = Math.round(pkg.height * renderScale);
  const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: "high-performance" });
  renderer.setSize(renderWidth, renderHeight, false); renderer.setPixelRatio(1); renderer.shadowMap.enabled = false;
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = pkg.chapterNumber === 2 ? 1.10 : .98;
  const set = buildBlackoutSet();
  const extras = makeExtras(set, pkg);
  const camera = new THREE.PerspectiveCamera(48, pkg.width / pkg.height, .1, 100);
  const desired = new THREE.PerspectiveCamera(48, pkg.width / pkg.height, .1, 100);
  const startAt = pkg.dialogue[0].start;
  const canvas = document.createElement("canvas"); canvas.width = pkg.width; canvas.height = pkg.height;
  const ctx = canvas.getContext("2d"); if (!ctx) throw new Error("No se pudo crear el lienzo del capítulo 2.");
  const target = new BufferTarget();
  const output = new Output({ format, target });
  const video = new CanvasSource(canvas, { codec, quality });
  output.addVideoTrack(video, { frameRate: pkg.fps });
  output.setMetadataTags({ title: pkg.title, artist: "Ingredora — Entre Partidas", date: new Date(pkg.createdAt) });
  const totalFrames = Math.round(pkg.durationSeconds * pkg.fps);
  let started = false;

  try {
    await output.start(); started = true;
    let previous = "";
    for (let frame = 0; frame < totalFrames; frame++) {
      if (signal?.aborted) throw new Error("Render cancelado.");
      const time = frame / pkg.fps;
      const cue = pkg.dialogue.find(item => time >= item.start && time <= item.end);
      const held = cue ? undefined : pkg.dialogue.reduce<BlackoutCue | undefined>((latest, item) => item.end < time ? item : latest, undefined);
      const shot = cue?.shot ?? held?.shot ?? "wide";
      const exterior = time < startAt;
      updateBlackoutSet(set, time, cue, -1, -2, startAt);
      if (pkg.chapterNumber === 2) {
        // T2E2 is the sunny morning after the blackout: open, bright window and daylight both outside and inside.
        set.nightSky.visible = false;
        set.daySky.visible = true;
        set.windowNightView.visible = false;
        set.windowDayView.visible = true;
        set.daylight.visible = true;
        set.daylight.intensity = exterior ? 2.4 : 3.8;
        set.daylight.position.set(4.5, 8.5, -10.5);
        set.roomLights.forEach(light => { light.intensity = 12.2; });
        set.ambient.intensity = 1.35;
        set.key.intensity = 1.05;
        set.streetLampLight.intensity = 0;
        (set.streetLampBulb.material as THREE.MeshBasicMaterial).color.set("#66716f");
        set.exteriorWindows.forEach(window => (window.material as THREE.MeshBasicMaterial).color.set("#9edcff"));
        if (exterior) {
          set.scene.background = new THREE.Color("#69c2f7");
          if (set.scene.fog) set.scene.fog.color.set("#b8e2fb");
        } else {
          set.scene.background = new THREE.Color("#dceef8");
          if (set.scene.fog) set.scene.fog.color.set("#dceef8");
        }
      }
      // T2E2 gets a brighter, warmer apartment grade; T2E3 keeps the approved softer grade.
      if (pkg.chapterNumber === 2) {
        set.roomLights.forEach(light => { light.intensity = 12.2; });
        set.ambient.intensity = 1.12;
        set.key.intensity = .68;
      }
      if (!exterior) {
        (set.scene.background as THREE.Color).set("#e8decd");
        if (set.scene.fog) set.scene.fog.color.set("#e8decd");
      }
      extras.merch.visible = time >= extras.revealAt;
      if (extras.merch.visible) {
        const t = Math.max(0, Math.min(1, (time - extras.revealAt) / .38));
        const eased = t * t * (3 - 2 * t); extras.merch.scale.set(1, .94 + eased * .06, 1);
      }
      extras.tripod.visible = time >= extras.recordingAt;
      extras.caps.forEach(({ cap, badge }, index) => {
        const t = Math.max(0, Math.min(1, (time - extras.capsAt) / .42));
        cap.visible = t > 0; badge.visible = t > 0;
        if (cap.visible) cap.position.y = .52 + (1 - t * t * (3 - 2 * t)) * .14 + Math.sin(time * 5 + index) * .006;
      });

      if (exterior) frameExteriorCamera(desired);
      else if (shot === "wide" || shot === "group") {
        desired.position.set(.08, 4.0, 14.0); desired.lookAt(0, 1.12, -.95); desired.fov = 56; desired.updateProjectionMatrix();
      } else frameCamera(desired, shot, set, cue ?? held);

      const shotId = exterior ? "exterior" : ((shot === "wide" || shot === "group") ? "group" : shot);
      if (shotId !== previous || frame === 0) {
        camera.position.copy(desired.position); camera.quaternion.copy(desired.quaternion); camera.fov = desired.fov; previous = shotId;
      } else {
        camera.position.lerp(desired.position, .12); camera.quaternion.slerp(desired.quaternion, .12);
        camera.fov = THREE.MathUtils.lerp(camera.fov, desired.fov, .12);
      }
      camera.updateProjectionMatrix();
      renderer.render(set.scene, camera);
      // Richer T2E2 colors and a stronger lift; preserve the approved palette and T2E3 grade.
      ctx.filter = pkg.chapterNumber === 2
        ? "saturate(1.36) sepia(0.045) brightness(1.085) contrast(1.045)"
        : "saturate(1.18) sepia(0.04) brightness(1.025) contrast(1.025)";
      ctx.drawImage(renderer.domElement, 0, 0, pkg.width, pkg.height);
      ctx.filter = "none";
      drawCaptions(ctx, pkg, time);
      drawProposalBranding(ctx, pkg, time);
      await video.add(time, 1 / pkg.fps);
      if (frame % 8 === 0 || frame === totalFrames - 1)
        onProgress({ frame: frame + 1, totalFrames, percent: Math.round((frame + 1) / totalFrames * 100) });
    }
    video.close(); await output.finalize();
    if (!target.buffer?.byteLength) throw new Error("El render terminó sin generar el MP4.");
    return new Blob([target.buffer], { type: "video/mp4" });
  } catch (error) {
    if (started && output.state !== "finalized" && output.state !== "canceled") await output.cancel().catch(() => undefined);
    throw error instanceof Error ? error : new Error("Falló el render de La propuesta.");
  } finally {
    renderer.dispose();
    set.scene.traverse(object => {
      if (!(object instanceof THREE.Mesh)) return;
      object.geometry.dispose();
      const material = object.material;
      if (Array.isArray(material)) material.forEach(item => item.dispose()); else material.dispose();
    });
    set.phones.forEach(phone => { phone.beam.geometry.dispose(); (phone.beam.material as THREE.Material).dispose(); });
  }
}
