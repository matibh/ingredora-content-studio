import * as THREE from "three";

export type DinnerSpeaker = "bruno" | "martina" | "tomas" | "valentina" | "ernesto";
export type DinnerCue = { id?: string; speaker: DinnerSpeaker; text: string; start: number; end: number; look?: DinnerSpeaker };
export type DinerRig = { name: DinnerSpeaker; root: THREE.Group; head: THREE.Group; mouth: THREE.Mesh; eyes: THREE.Group[]; leftArm: THREE.Group; rightArm: THREE.Group; leftLeg?: THREE.Group; rightLeg?: THREE.Group; x: number; z: number };
export type EntrePartidasDinnerSet = { update(time: number, dialogue: DinnerCue[]): void; getSpeakerPosition(speaker: DinnerSpeaker): THREE.Vector3 };

const mat=(color:string,roughness=.78,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
const box=(parent:THREE.Object3D,size:[number,number,number],material:THREE.Material,pos:[number,number,number],cast=true)=>{
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(...size),material);mesh.position.set(...pos);mesh.castShadow=cast;mesh.receiveShadow=true;parent.add(mesh);return mesh;
};
const addLowPolyFingers=(parent:THREE.Object3D,skin:THREE.Material,side:number,centerX:number,palmY:number,palmZ:number)=>{
  // Four short blocky fingers and one thumb extend from the existing palm.
  const fingerOffsets=[-.072,-.024,.024,.072];
  fingerOffsets.forEach((offset,index)=>{
    const length=[.105,.125,.125,.105][index];
    box(parent,[.043,length,.09],skin,[centerX+offset,palmY-.105,palmZ+.035],false);
  });
  const thumb=box(parent,[.09,.055,.09],skin,[centerX+side*.115,palmY-.025,palmZ+.055],false);
  thumb.rotation.z=side*.32;
};
const sphere=(parent:THREE.Object3D,scale:[number,number,number],material:THREE.Material,pos:[number,number,number],segments=14)=>{
  const mesh=new THREE.Mesh(new THREE.SphereGeometry(.5,segments,10),material);mesh.position.set(...pos);mesh.scale.set(...scale);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
};
const rod=(parent:THREE.Object3D,a:[number,number,number],b:[number,number,number],radius:number,material:THREE.Material)=>{
  const va=new THREE.Vector3(...a),vb=new THREE.Vector3(...b),delta=vb.clone().sub(va);
  const mesh=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,delta.length(),8),material);
  mesh.position.copy(va.add(vb).multiplyScalar(.5));mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());
  mesh.castShadow=true;parent.add(mesh);return mesh;
};
const texture=(draw:(ctx:CanvasRenderingContext2D,w:number,h:number)=>void,w=512,h=220)=>{
  const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext("2d");if(!ctx)throw new Error("No se pudo crear la textura del departamento.");
  draw(ctx,w,h);const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;return map;
};

export function createDiner(name:DinnerSpeaker,x:number,z:number,turn:number,includeChair=true,standing=false,groundSeated=false,rooftopMartina=false,busStopValentina=false,articulatedStanding=false,sleevelessTop=false,balancedProportions=true,moraBodyTemplate=false):DinerRig{
  const root=new THREE.Group();root.position.set(x,groundSeated?-2.08:-1.92,z);root.rotation.y=turn;
  const skinColors:Record<DinnerSpeaker,string>={bruno:"#c98e6e",martina:"#d6a080",tomas:"#e1b18e",valentina:"#dfaa8b",ernesto:"#c99a79"};
  const hairColors:Record<DinnerSpeaker,string>={bruno:"#30241f",martina:"#30201c",tomas:"#4b3328",valentina:"#211b1a",ernesto:"#8b8a82"};
  const shirtColors:Record<DinnerSpeaker,string>={bruno:"#c46a43",martina:"#bd7958",tomas:"#527c78",valentina:"#47788a",ernesto:"#718064"};
  const skin=mat(skinColors[name]),hair=mat(hairColors[name],.92),shirt=mat(rooftopMartina&&name==="martina"?"#f4cbd6":shirtColors[name],.88);
  const pants=mat(name==="ernesto"?"#4b5148":"#35414a"),shorts=mat(busStopValentina&&name==="valentina"?"#547f9c":"#35414a"),shoes=mat("#23282a",.58),dark=mat("#25201e",.7),ivory=mat("#fff8e9",.42);
  let leftLeg:THREE.Group|undefined,rightLeg:THREE.Group|undefined;
  // The same character rig can be reused in another seat without carrying its dining chair.
  if(includeChair){
    const chairWood=mat("#6e5038",.58),chairFabric=mat(name==="bruno"||name==="valentina"?"#526b69":"#7d6550",.95);
    box(root,[.96,1.58,.16],chairWood,[0,1.40,-.72]);box(root,[.82,1.35,.08],chairFabric,[0,1.43,-.615]);
    box(root,[1.02,.16,.96],chairWood,[0,.78,-.12]);
    for(const side of [-1,1]){box(root,[.10,.90,.10],chairWood,[side*.41,.32,-.43]);box(root,[.10,.90,.10],chairWood,[side*.41,.32,.25]);}
  }
  // Bruno's standing pose is a complete body; the seated silhouettes remain unchanged for the four diners.
  if(standing){
    if(name==="martina"&&(rooftopMartina||sleevelessTop)){
      const torsoWidth=moraBodyTemplate ? .88 : (balancedProportions ? .88 : .96);
      // Exact Mora body volume: same torso width, height and depth; only the material differs.
      box(root,[torsoWidth,moraBodyTemplate ? 1.30 : 1.12,.56],shirt,[0,2.05,-.035]);
      box(root,[.12,.31,.56],shirt,[-.24,2.62,-.04]);
      box(root,[.12,.31,.56],shirt,[.24,2.62,-.04]);
      box(root,[torsoWidth,.38,.60],pants,[0,1.34,.02]);
      if(!articulatedStanding)for(const side of [-1,1]){
        const legWidth=balancedProportions?torsoWidth*.5:.46;
        const legX=balancedProportions?torsoWidth*.25:.24;
        box(root,[legWidth,.68,.39],skin,[side*legX,.69,.045]);
        box(root,[legWidth*.96,.49,.35],skin,[side*legX,.16,.035]);
        box(root,[legWidth*1.02,.18,.46],shoes,[side*legX,-.12,.14]);
      }
    }else if(name==="valentina"&&(busStopValentina||sleevelessTop)){
      const torsoWidth=moraBodyTemplate ? .88 : (balancedProportions ? .88 : .96);
      // Exact Mora body volume, recoloured with Valentina's own shirt material.
      box(root,[torsoWidth,moraBodyTemplate ? 1.30 : 1.08,.56],shirt,[0,2.05,-.035]);
      box(root,[.12,.29,.54],shirt,[-.24,2.65,-.035]);
      box(root,[.12,.29,.54],shirt,[.24,2.65,-.035]);
      const lowerGarment=busStopValentina?shorts:pants;
      box(root,[torsoWidth,.38,.60],lowerGarment,[0,1.34,.02]);
      box(root,[torsoWidth,.065,.60],lowerGarment,[0,1.465,.02]);
    }else{
      const torsoWidth=balancedProportions ? .96 : 1.04;
      box(root,[torsoWidth,1.32,.58],shirt,[0,2.08,-.04]);
      box(root,[balancedProportions?torsoWidth:.98,.62,.60],pants,[0,1.17,.015]);
      if(!articulatedStanding){
        for(const side of [-1,1]){
          const legWidth=balancedProportions?torsoWidth*.5:.48;
          const legX=balancedProportions?torsoWidth*.25:.25;
          box(root,[legWidth,1.02,.46],pants,[side*legX,.50,.045]);
          box(root,[legWidth*1.02,.18,.54],shoes,[side*legX,-.09,.15]);
        }
        box(root,[balancedProportions?torsoWidth*.5:.22,.42,.48],pants,[0,.73,.045]);
      }
    }
    if(articulatedStanding){
      const makeStandingLeg=(side:number)=>{
        const leg=new THREE.Group();
        const femaleCast=name==="martina"||name==="valentina";
        const bodyWidth=moraBodyTemplate&&femaleCast ? .88 : (femaleCast ? .88 : .96);
        const legOffset=moraBodyTemplate&&femaleCast ? .24 : (balancedProportions ? bodyWidth*.25 : .25);
        leg.position.set(side*legOffset,.82,.025);
        root.add(leg);
        const legMaterial=name==="valentina"&&busStopValentina?skin:pants;
        const width=moraBodyTemplate&&femaleCast ? .44 : (balancedProportions ? bodyWidth*.5 : .46);
        box(leg,[width,.72,.39],legMaterial,[0,0,0]);
        box(leg,[width,.58,.34],legMaterial,[0,-.41,.025]);
        box(leg,[width,.18,.48],shoes,[0,-.91,.14]);
        return leg;
      };
      leftLeg=makeStandingLeg(-1);rightLeg=makeStandingLeg(1);
    }else if(name==="valentina"&&busStopValentina){
      for(const side of [-1,1]){
        box(root,[.46,.72,.39],skin,[side*.24,.46,.045]);
        box(root,[.44,.58,.34],skin,[side*.24,.05,.07]);
        box(root,[.48,.18,.48],shoes,[side*.24,-.09,.14]);
      }
    }
  }else if(groundSeated){
    // Compact, unmistakably seated-on-the-ground silhouette for the camping circle.
    // The torso and head sit lower; the pelvis is deliberately wider and the legs rest near the floor.
    const torsoWidth=(name==="martina"||name==="valentina") ? .88 : .96;
    box(root,[torsoWidth,1.22,.60],shirt,[0,1.42,-.04]);
    if(name==="bruno")box(root,[.22,.14,.035],mat("#a95637"),[0,.98,.268],false);
    else if(name==="ernesto")box(root,[.05,.76,.035],mat("#d3c7a9"),[0,1.43,.285],false);
    else if(name==="martina")box(root,[.14,.68,.035],mat("#e5c3a7"),[0,1.46,.278],false);
    else if(name==="valentina")box(root,[.09,.60,.035],mat("#d6d7d0"),[0,1.45,.278],false);
    else {box(root,[.08,.72,.035],mat("#d9d3c4"),[0,1.40,.278],false);box(root,[.42,.10,.04],mat("#d9d3c4"),[0,1.75,.30],false);}
    // Broad hip block closes the waist-to-thigh junction; generous overlap avoids a pinched crotch.
    box(root,[balancedProportions?torsoWidth:torsoWidth*.98,.66,.68],pants,[0,.88,.10]);
    box(root,[torsoWidth*(balancedProportions ? .62 : .46),.42,.58],pants,[0,.57,.50]);
    for(const side of [-1,1]){
      // The pair of thighs and the pelvis continue the torso's full silhouette, with no pinched hip.
      const legWidth=torsoWidth*(balancedProportions ? .5 : .47);
      const legX=side*torsoWidth*(balancedProportions ? .25 : .255);
      box(root,[legWidth,.38,.72],pants,[legX,.55,.55]);
      box(root,[legWidth,.58,.38],pants,[legX,.25,.94]);
      box(root,[legWidth*1.02,.18,.48],shoes,[legX,.02,1.03]);
    }
  }else{
    // Original seated silhouettes from Chapter 2.
    if(name==="bruno"){box(root,[.96,1.34,.58],shirt,[0,2.08,-.04]);box(root,[.22,.16,.035],mat("#a95637"),[0,1.42,.262],false);}
    else if(name==="ernesto"){box(root,[.96,1.28,.62],shirt,[0,2.05,-.04]);box(root,[.05,.80,.035],mat("#d3c7a9"),[0,2.10,.284],false);box(root,[.10,.38,.04],mat("#d3c7a9"),[0,1.80,.29],false);}
    else{
      const femaleSleeveless=sleevelessTop&&(name==="martina"||name==="valentina");
      box(root,[(name==="martina"||name==="valentina") ? .88 : .96,moraBodyTemplate ? 1.30 : 1.28,.56],shirt,[0,2.05,-.035]);
      if(femaleSleeveless){
        box(root,[.12,.26,.54],shirt,[-.245,2.62,-.04]);
        box(root,[.12,.26,.54],shirt,[.245,2.62,-.04]);
      }
      if(name==="martina")box(root,[.14,.80,.035],mat("#e5c3a7"),[0,2.12,.278],false);
      else if(name==="valentina")box(root,[.09,.64,.035],mat("#d6d7d0"),[0,2.10,.278],false);
      else{box(root,[.08,.92,.035],mat("#d9d3c4"),[0,2.08,.278],false);box(root,[.44,.10,.04],mat("#d9d3c4"),[0,2.48,.30],false);}
    }
    const femaleSeat=name==="martina"||name==="valentina";
    const seatedBodyWidth=femaleSeat ? .88 : .96;
    if(moraBodyTemplate&&femaleSeat){
      // Keep the same waist/hip envelope as Mora while rotating the thighs into a seated pose.
      box(root,[.88,.38,.60],pants,[0,1.34,.02]);
    }else{
      box(root,[balancedProportions?seatedBodyWidth:seatedBodyWidth*.98,.46,.60],pants,[0,1.32,.16]);
    }
    const seatedLegWidth=moraBodyTemplate&&femaleSeat ? .44 : seatedBodyWidth*(balancedProportions ? .5 : .47);
    for(const side of [-1,1]){
      const legX=side*(moraBodyTemplate&&femaleSeat ? .24 : seatedBodyWidth*(balancedProportions ? .25 : .255));
      const thigh=box(root,[seatedLegWidth,.42,.88],pants,[legX,.93,.53]);thigh.rotation.x=-.09;
      box(root,[seatedLegWidth,.18,.75],shoes,[legX,.73,1.02]);
    }
  }
  // Individually recognizable cubic heads and hairstyles.
  const head=new THREE.Group();head.position.set(0,groundSeated?2.35:3.02,.02);if(name==="valentina"&&busStopValentina)head.scale.setScalar(.90);root.add(head);box(head,[.78,.84,.70],skin,[0,0,0]);
  if(name==="bruno"){box(head,[.82,.23,.74],hair,[0,.33,-.015]);box(head,[.73,.14,.64],hair,[-.04,.47,.005]);box(head,[.19,.18,.22],hair,[-.29,.20,.25]);}
  else if(name==="martina"){box(head,[.84,.24,.72],hair,[0,.34,-.03]);box(head,[.75,.58,.18],hair,[0,-.04,-.34]);box(head,[.15,.56,.43],hair,[-.34,-.04,-.02]);box(head,[.15,.56,.43],hair,[.34,-.04,-.02]);box(head,[.23,.16,.20],hair,[.15,.52,-.34]);box(head,[.10,.11,.12],mat("#d8a64c"),[.15,.51,-.45]);box(head,[.22,.38,.20],hair,[.19,.29,-.55]);}
  else if(name==="tomas"){box(head,[.85,.24,.70],hair,[0,.35,-.02]);box(head,[.69,.20,.36],hair,[-.10,.49,.10]);box(head,[.24,.18,.30],hair,[.22,.40,.18]);box(head,[.15,.25,.18],hair,[-.27,.30,.20]);box(head,[.12,.43,.18],hair,[-.34,-.08,-.28]);box(head,[.12,.43,.18],hair,[.34,-.08,-.28]);}
  else if(name==="valentina"&&busStopValentina){
    // Crown swept back into a low ponytail; the sides of her face and shoulders stay clear.
    box(head,[.83,.24,.72],hair,[0,.35,-.025]);
    box(head,[.70,.12,.25],hair,[0,.455,.19]);
    box(head,[.13,.27,.20],hair,[-.34,.20,.04]);box(head,[.13,.27,.20],hair,[.34,.20,.04]);
    sphere(head,[.25,.20,.22],hair,[0,.20,-.40],10);
    rod(head,[0,.12,-.48],[.10,-.22,-.53],.13,hair);
    rod(head,[.10,-.22,-.53],[.20,-.55,-.46],.105,hair);
    rod(head,[0,.11,-.47],[.035,.075,-.49],.055,mat("#d7ad55",.55));
    sphere(head,[.09,.12,.07],mat("#d7ad55",.34,.7),[.42,-.13,.36],10);
  }
  else if(name==="valentina"){box(head,[.83,.25,.72],hair,[0,.35,-.03]);box(head,[.72,.62,.19],hair,[0,-.05,-.35]);box(head,[.16,.76,.27],hair,[-.36,-.20,-.04]);box(head,[.16,.76,.27],hair,[.36,-.20,-.04]);box(head,[.12,.54,.22],hair,[-.34,-.50,-.08]);box(head,[.12,.54,.22],hair,[.34,-.50,-.08]);sphere(head,[.09,.12,.07],mat("#d7ad55",.34,.7),[.42,-.13,.36],10);}
  else{box(head,[.82,.22,.70],hair,[0,.35,-.03]);box(head,[.74,.18,.60],hair,[0,.47,-.05]);box(head,[.14,.36,.28],hair,[-.34,.20,.13]);box(head,[.14,.36,.28],hair,[.34,.20,.13]);}
  const eyes: THREE.Group[] = [];
  for(const side of [-1,1]){
    const eye = new THREE.Group();
    eye.position.set(side*.18,.035,.355);
    box(eye,[.14,.095,.018],ivory,[0,0,0],false);
    box(eye,[.048,.068,.012],dark,[.006,0,.012],false);
    box(eye,[.15,.026,.014],hair,[0,.125,-.007],false);
    head.add(eye); eyes.push(eye);
  }
  if(name==="ernesto"){
    const glasses=mat("#6a665d",.32,.55);
    for(const side of [-1,1]){const rim=new THREE.Mesh(new THREE.TorusGeometry(.105,.012,6,16),glasses);rim.position.set(side*.18,.03,.365);head.add(rim);}
    box(head,[.15,.035,.025],glasses,[0,.03,.365],false);box(head,[.72,.23,.12],mat("#77786e"),[0,-.34,.325],false);box(head,[.56,.13,.10],mat("#88877c"),[0,-.43,.34],false);
  }
  const mouth=box(head,[.16,.026,.02],mat("#713b37"),[0,-.25,.36],false);
  const makeArm=(side:number)=>{
    const pivot=new THREE.Group();
    const bareShoulders=sleevelessTop||(standing&&((name==="martina"&&rooftopMartina)||(name==="valentina"&&busStopValentina)));
    const femaleRig=name==="martina"||name==="valentina";
    const shoulderOffset=standing?(femaleRig?.56:.60):(femaleRig?.60:.65);
    pivot.position.set(side*shoulderOffset,standing?2.44:(groundSeated?1.82:2.54),.02);root.add(pivot);
    if(bareShoulders){
      // Bare, narrower arms keep the tank-top shoulders visibly uncovered.
      box(pivot,[.23,.54,.25],skin,[side*.025,-.07,.02]);
      box(pivot,[.19,.44,.21],skin,[side*.035,-.50,.055]);
      box(pivot,[.18,.16,.18],skin,[side*.035,-.78,.085]);
      addLowPolyFingers(pivot,skin,side,side*.035,-.78,.085);
    }else if(standing){
      // Sleeve is embedded slightly into the shoulder; forearm and hand have deliberate overlap.
      const sleeve=box(pivot,[.34,.62,.38],shirt,[side*.025,-.06,.02]);sleeve.rotation.z=side*-.035;
      box(pivot,[.22,.44,.24],skin,[side*.025,-.50,.055]);
      box(pivot,[.20,.16,.20],skin,[side*.025,-.78,.085]);
      addLowPolyFingers(pivot,skin,side,side*.025,-.78,.085);
    }else{
      const sleeve=box(pivot,[.31,.60,.35],shirt,[side*.04,-.05,.12]);sleeve.rotation.z=side*-.10;
      box(pivot,[.21,.42,.22],skin,[side*.08,-.43,.32]);box(pivot,[.20,.15,.20],skin,[side*.08,-.66,.42]);
      addLowPolyFingers(pivot,skin,side,side*.08,-.66,.42);
    }
    return pivot;
  };
  const leftArm=makeArm(-1),rightArm=makeArm(1);
  if(groundSeated&&name==="bruno"){
    // Smartphone firmly held in Bruno's right hand, screen facing camera.
    const phone=new THREE.Group();phone.position.set(0,-.70,.58);phone.rotation.x=-.12;phone.rotation.z=.08;rightArm.add(phone);
    box(phone,[.19,.32,.045],mat("#171b20",.34,.22),[0,0,0]);
    box(phone,[.165,.285,.012],mat("#4f91a7",.28,.12),[0,0,.027],false);
    box(phone,[.045,.008,.006],mat("#d9e7eb",.2),[0,-.135,.035],false);
    sphere(phone,[.018,.018,.012],mat("#aab9bf",.2),[0,.143,.035],8);
  }
  root.traverse(object=>{if(object instanceof THREE.Mesh){object.castShadow=false;object.receiveShadow=false;}});
  return{name,root,head,mouth,eyes,leftArm,rightArm,leftLeg,rightLeg,x,z};
}

function createCokeBottle(world:THREE.Scene,x:number,y:number,z:number){
  const cola=mat("#24130c",.12,.08),glass=new THREE.MeshStandardMaterial({color:"#28180f",roughness:.18,metalness:.1,transparent:true,opacity:.94}),red=mat("#c51d2a",.34,.1);
  const bottle=new THREE.Group();bottle.position.set(x,y,z);world.add(bottle);
  const body=new THREE.Mesh(new THREE.CylinderGeometry(.38,.34,1.16,20),cola);body.position.y=.73;bottle.add(body);
  const shoulder=new THREE.Mesh(new THREE.CylinderGeometry(.19,.38,.35,20),glass);shoulder.position.y=1.46;bottle.add(shoulder);
  const neck=new THREE.Mesh(new THREE.CylinderGeometry(.16,.19,.43,16),glass);neck.position.y=1.82;bottle.add(neck);
  const cap=new THREE.Mesh(new THREE.CylinderGeometry(.17,.17,.055,16),red);cap.position.y=2.065;bottle.add(cap);
  const labelMap=texture((ctx,w,h)=>{
    const g=ctx.createLinearGradient(0,0,w,h);g.addColorStop(0,"#a90919");g.addColorStop(.55,"#e22232");g.addColorStop(1,"#8e0616");ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    ctx.fillStyle="#fff";ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="italic 900 78px Brush Script MT, Georgia, cursive";ctx.fillText("Coca-Cola",w/2,h*.48,w*.92);
    ctx.font="700 18px Arial";ctx.fillText("SABOR ORIGINAL",w/2,h*.83);
  },768,220);
  const label=new THREE.Mesh(new THREE.CylinderGeometry(.386,.386,.46,32,1,true),new THREE.MeshStandardMaterial({map:labelMap,roughness:.46}));
  label.position.y=.76;bottle.add(label);
  // A clean front-facing Coca-Cola badge keeps the product name readable in close-ups.
  const logo=new THREE.Mesh(new THREE.PlaneGeometry(.70,.20),new THREE.MeshBasicMaterial({map:labelMap,side:THREE.DoubleSide,toneMapped:false}));
  logo.position.set(0,.76,.405);bottle.add(logo);
  bottle.traverse(o=>{if(o instanceof THREE.Mesh)o.castShadow=true;});
  // A real-world 2L bottle is a table prop, not a foreground hero object.
  bottle.scale.setScalar(.58);
  return bottle;
}

export function createDinnerRoom(world:THREE.Scene){
  const plaster=mat("#d9cdb9",.97),warm=mat("#eee3d1",.96),sage=mat("#a7b19a",.9),wood=mat("#76543a",.52),darkWood=mat("#3e3027",.56),brass=mat("#bd9858",.34,.64);
  const glass=mat("#d9cdb9",.97);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(32,32),mat("#b9ad9a",.88));floor.rotation.x=-Math.PI/2;floor.position.set(0,-2,-2);world.add(floor);
  for(let x=-8;x<=8;x+=1.25)box(world,[.018,.008,20],mat("#a79b89",.96),[x,-1.993,-2],false);
  for(let z=-12;z<=8;z+=1.25)box(world,[18,.008,.018],mat("#a79b89",.96),[0,-1.992,z],false);
  // Interior ceiling: same plaster tone as the walls, so the blue sky stays outside.
  const ceilingPanel=box(world,[18,.18,20],plaster,[0,6.12,-2],false);
  ceilingPanel.userData.blackoutHideOnOutage=true;
  ceilingPanel.userData.blackoutCreamCeiling=true;
  // Rear wall with a real window opening behind Ernesto; the window looks outdoors.
  box(world,[11.0,8.2,.28],plaster,[-3.5,2,-8.2],false);
  box(world,[3.2,8.2,.28],plaster,[7.4,2,-8.2],false);
  box(world,[3.8,1.8,.28],plaster,[3.9,5.2,-8.2],false);
  box(world,[3.8,2.8,.28],plaster,[3.9,-.7,-8.2],false);
  box(world,[18,1.05,.3],sage,[0,-1.15,-8],false);
  box(world,[18,.11,.34],brass,[0,-.57,-7.82],false);
  // The curtained window behind Ernesto is finished in the same plaster color as the apartment walls; no blue exterior color is visible in the interior shot.
  box(world,[5.7,3.5,.12],darkWood,[3.9,2.5,-7.99],false);
  const blackoutWindowGlass=box(world,[5.38,3.18,.07],glass,[3.9,2.5,-7.88],false);
  blackoutWindowGlass.userData.blackoutWindowGlass=true;
  box(world,[.12,3.2,.13],darkWood,[2.05,2.5,-7.8],false);box(world,[.12,3.2,.13],darkWood,[5.75,2.5,-7.8],false);
  box(world,[5.45,.11,.14],darkWood,[3.9,.92,-7.79],false);box(world,[5.45,.11,.14],darkWood,[3.9,4.08,-7.79],false);box(world,[.08,3.1,.13],darkWood,[3.9,2.5,-7.75],false);
  const wallBackdrop=texture((ctx,w,h)=>{ctx.fillStyle="#d9cdb9";ctx.fillRect(0,0,w,h);ctx.fillStyle="rgba(255,255,255,.10)";for(let y=0;y<h;y+=48)ctx.fillRect(0,y,w,2);ctx.fillStyle="rgba(117,102,82,.035)";for(let x=0;x<w;x+=64)ctx.fillRect(x,0,1,h);},1024,640);
  const windowBackdrop=new THREE.Mesh(new THREE.PlaneGeometry(8.2,5.2),new THREE.MeshBasicMaterial({map:wallBackdrop,side:THREE.DoubleSide,toneMapped:false}));
  windowBackdrop.position.set(3.9,2.5,-12.72);
  windowBackdrop.userData.blackoutHideOnOutage=true;
  windowBackdrop.userData.blackoutReplaceWithNightView=true;
  world.add(windowBackdrop);
  // Cozy apartment details: patterned rug under the dining area and a warm framed gallery wall.
  const rug=mat("#718276",.98);box(world,[10.8,.035,5.2],rug,[0,-1.965,.65],false);
  for(let x=-5.1;x<=5.1;x+=.34){box(world,[.018,.012,4.75],mat("#aeb49b",.96),[x,-1.94,.65],false);}
  for(const z of [-1.62,2.92])box(world,[10.35,.014,.025],mat("#d6c5a6",.9),[0,-1.94,z],false);
  // Curtain rails and soft side panels frame the apartment window.
  rod(world,[1.78,4.48,-7.52],[6.02,4.48,-7.52],.035,brass);
  for(const x of [1.92,5.88]){
    const curtain=mat("#8d9b86",.96);box(world,[.34,3.25,.12],curtain,[x,2.43,-7.56],false);
    for(let fold=0;fold<3;fold++)box(world,[.035,3.12,.13],mat("#aab39d",.96),[x-.10+fold*.10,2.43,-7.48],false);
  }
  // A floating shelf, books and small framed art make the apartment feel inhabited.
  const floatingShelf=box(world,[2.9,.12,.42],wood,[-2.7,3.45,-7.78],false);
  floatingShelf.userData.blackoutRemoveInEpisode=true;
  for(let i=0;i<5;i++){
    const floatingBook=box(world,[.16,.52,.22],mat(["#b66c4d","#d0ad70","#627d70","#9b7657","#c5b99f"][i],.9),[-3.75+i*.28,3.76,-7.72],false);
    floatingBook.userData.blackoutRemoveInEpisode=true;
  }
  const martinaLeftPictureFrame=box(world,[1.05,.78,.08],darkWood,[-.42,3.25,-7.78],false);
  martinaLeftPictureFrame.userData.blackoutHideOnOutage=true;
  const martinaLeftPictureBacking=box(world,[.91,.64,.035],mat("#d8b77e",.9),[-.42,3.25,-7.72],false);
  martinaLeftPictureBacking.userData.blackoutHideOnOutage=true;
  // Integrated kitchen, cabinets, fridge and the apartment sofa.
  box(world,[5.2,2.9,.35],warm,[-6.15,1.5,-7.9],false);box(world,[5.4,.58,1],wood,[-6,-.55,-5.65],false);box(world,[5.5,.12,1.08],mat("#d7d4c9",.28),[-6,-.18,-5.65],false);
  for(let i=0;i<4;i++){box(world,[1.18,.72,.3],wood,[-7.9+i*1.34,1.55,-7.38],false);box(world,[.04,.35,.035],brass,[-7.9+i*1.34+.42,1.55,-7.2],false);box(world,[.04,.35,.035],brass,[-7.9+i*1.34-.42,1.55,-7.2],false);box(world,[1.18,.72,.3],mat("#8a6949",.74),[-7.9+i*1.34,-.97,-7.35],false);}
  box(world,[1.1,2.85,1],mat("#d4d7d2",.38,.22),[-8,-.48,-4.65],false);box(world,[.95,.08,.04],mat("#596360",.42,.56),[-8,.36,-4.12],false);
  for(let i=0;i<6;i++)box(world,[.14,.32+(i%3)*.08,.18],mat(["#d4a346","#66856e","#b84e43"][i%3]),[-7.95+i*.33,-.88,-5],false);
  box(world,[4.4,.7,1],mat("#65786e",.97),[-5.8,-.95,1.1],false);box(world,[4.35,.85,.3],mat("#72877b",.97),[-5.8,-.35,.55],false);
  for(const x of [-7.45,-4.15])box(world,[.26,.48,.4],mat("#53665c"),[x,-.44,1],false);
  box(world,[1.8,1.25,.12],darkWood,[-5.65,2.7,-7.94],false);
  const pictureMap=texture((ctx,w,h)=>{ctx.fillStyle="#e7deca";ctx.fillRect(0,0,w,h);ctx.fillStyle="#638071";ctx.beginPath();ctx.arc(w*.5,h*.53,h*.28,0,Math.PI*2);ctx.fill();ctx.fillStyle="#d4a45a";ctx.beginPath();ctx.arc(w*.5,h*.53,h*.17,0,Math.PI*2);ctx.fill();});
  const picture=new THREE.Mesh(new THREE.PlaneGeometry(1.64,1.08),new THREE.MeshBasicMaterial({map:pictureMap}));
  picture.position.set(-5.65,2.7,-7.85);
  picture.userData.blackoutHideOnOutage=true;
  world.add(picture);
  const pot=new THREE.Mesh(new THREE.CylinderGeometry(.32,.27,.55,12),mat("#a65e45"));pot.position.set(7.45,-1.7,-4.7);world.add(pot);
  for(let i=0;i<8;i++){const a=i*Math.PI/4;const leaf=sphere(world,[.28,.62,.18],mat("#587d55",.95),[7.45+Math.cos(a)*.32,-1.02,-4.7+Math.sin(a)*.32],9);leaf.rotation.z=Math.cos(a)*.42;leaf.rotation.x=Math.sin(a)*.32;}
  // Pendant lights are hidden only during the outage and restored with the room lights.
  for(const x of [-2.3,2.3]){
    const pendantCord=rod(world,[x,5.7,-.2],[x,4.7,-.2],.026,mat("#bd9858",.34,.64));
    pendantCord.userData.blackoutHideOnOutage=true;
    const shade=new THREE.Mesh(new THREE.CylinderGeometry(.64,.34,.4,16,1,true),mat("#d4ad70",.38,.22));
    shade.position.set(x,4.55,-.2);
    shade.userData.blackoutHideOnOutage=true;
    world.add(shade);
    const bulb=sphere(world,[.24,.18,.24],new THREE.MeshStandardMaterial({color:"#fff1cf",emissive:"#ffe4a8",emissiveIntensity:2.1}),[x,4.31,-.2],12);
    bulb.userData.blackoutHideOnOutage=true;
    const light=new THREE.PointLight(0xffd8a5,22,12,1.8);
    light.position.set(x,4.25,-.2);
    light.userData.blackoutHideOnOutage=true;
    world.add(light);
  }
  box(world,[3.1,.62,.72],wood,[1,-1.3,-6],false);box(world,[3.2,.09,.78],darkWood,[1,-.95,-6],false);
  const bowl=new THREE.Mesh(new THREE.CylinderGeometry(.32,.22,.18,18,1,true),mat("#d5c6a8",.32));bowl.position.set(.15,-.78,-5.86);world.add(bowl);
  for(let i=0;i<3;i++)box(world,[.35,.018,.34],mat("#f0e9db",.98),[1.15+i*.3,-.85,-5.8],false);
  // Exterior establishing-shot location, kept off-camera from the apartment set.
  // Camera begins at street level and tilts upward to reveal the apartment building.
  const bx=35,frontZ=-4.2;
  const facade=mat("#c9bca8",.94),facadeLight=mat("#e1d4c0",.92),concrete=mat("#8d887e",.86),frame=mat("#554f49",.62),windowGlass=new THREE.MeshStandardMaterial({color:"#263b4b",roughness:.22,metalness:.18,emissive:"#182a35",emissiveIntensity:.18});
  box(world,[13.2,19,.95],facade,[bx,7.45,-4.72],false);
  box(world,[13.45,.42,1.08],concrete,[bx,17.15,-4.72],false);
  box(world,[13.35,.22,1.02],facadeLight,[bx,-2.05,-4.72],false);
  box(world,[.34,18.2,1.04],facadeLight,[bx-6.35,7.45,-4.72],false);
  box(world,[.34,18.2,1.04],facadeLight,[bx+6.35,7.45,-4.72],false);
  for(let floor=0;floor<6;floor++){
    const y=-.35+floor*2.82;
    for(let column=0;column<3;column++){
      const x=bx+(column-1)*3.85;
      box(world,[1.82,1.62,.075],frame,[x,y,frontZ],false);
      box(world,[1.64,1.44,.035],windowGlass,[x,y,frontZ+.045],false);
      box(world,[.055,1.48,.055],facadeLight,[x,y,frontZ+.08],false);
      box(world,[1.70,.055,.055],facadeLight,[x,y+.72,frontZ+.08],false);
      box(world,[1.70,.055,.055],facadeLight,[x,y-.72,frontZ+.08],false);
      box(world,[.045,1.42,.045],frame,[x,y,frontZ+.085],false);
      if((floor+column)%2===0&&floor<5){
        const balconyY=y-.98;
        box(world,[2.75,.14,.92],concrete,[x,balconyY,frontZ-.48],false);
        box(world,[2.78,.07,.07],frame,[x,balconyY+.68,frontZ-.86],false);
        for(let rail=0;rail<9;rail++)box(world,[.035,.66,.035],frame,[x-1.34+rail*.335,balconyY+.34,frontZ-.86],false);
        box(world,[.08,.62,.08],facadeLight,[x-1.35,balconyY+.34,frontZ-.48],false);
        box(world,[.08,.62,.08],facadeLight,[x+1.35,balconyY+.34,frontZ-.48],false);
        if(column===0){
          const pot=new THREE.Mesh(new THREE.BoxGeometry(.34,.28,.30),mat("#9a634a",.95));pot.position.set(x+.72,balconyY+.18,frontZ-.58);world.add(pot);
          sphere(world,[.46,.38,.34],mat("#5d8055",.95),[x+.72,balconyY+.50,frontZ-.58],9);
        }
      }
    }
    // Continuous floor bands and a subtle lit corridor strip.
    box(world,[12.8,.10,.18],facadeLight,[bx,y-1.28,frontZ+.04],false);
    box(world,[12.8,.035,.035],brass,[bx,y+1.02,frontZ+.02],false);
  }
  // Recessed main entrance, canopy, stair lights and building number plaque.
  box(world,[2.15,2.55,.12],frame,[bx,-.72,frontZ-.02],false);
  box(world,[1.82,2.26,.05],mat("#243640",.32,.2),[bx,-.78,frontZ+.06],false);
  box(world,[.09,2.25,.08],brass,[bx-.91,-.78,frontZ+.11],false);
  box(world,[.09,2.25,.08],brass,[bx+.91,-.78,frontZ+.11],false);
  box(world,[2.8,.18,1.05],darkWood,[bx,-2.12,frontZ-.35],false);
  box(world,[1.45,.42,.08],facadeLight,[bx,1.12,frontZ-.04],false);
  const buildingNumber=texture((ctx,w,h)=>{ctx.fillStyle="#344b40";ctx.fillRect(0,0,w,h);ctx.fillStyle="#f7e9cc";ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="900 92px Arial";ctx.fillText("284",w/2,h/2);},256,128);
  const numberPlate=new THREE.Mesh(new THREE.PlaneGeometry(1.35,.34),new THREE.MeshBasicMaterial({map:buildingNumber}));numberPlate.position.set(bx,1.12,frontZ+.012);world.add(numberPlate);
  const streetGround=mat("#3b3d40",.99),sidewalk=mat("#aaa69d",.96);
  const roadPaint=mat("#eee9df",.88);
  const curbMat=mat("#817f7a",.92);
  const sidewalkGrout=mat("#8d8a83",.95);
  // Continuous asphalt runs from the building to the camera; it no longer ends mid-frame.
  box(world,[42,.16,100],streetGround,[bx,-2.24,16],false);
  // Raised curb and full-width tiled sidewalk in front of the apartment entrance.
  box(world,[27,.28,.34],curbMat,[bx,-2.08,-.95],false);
  box(world,[27,.18,4.7],sidewalk,[bx,-2.12,1.55],false);
  for(let x=-13;x<=13;x+=1.25){
    box(world,[.025,.025,4.48],sidewalkGrout,[bx+x,-2.015,1.55],false);
  }
  for(let z=-.65;z<=3.85;z+=.82){
    box(world,[26.7,.025,.025],sidewalkGrout,[bx,-2.015,z],false);
  }
  // The street lanes now read horizontally from left to right in the exterior shot.
  // Solid lane boundaries and the dashed centre divider share the same horizontal axis.
  for(const z of [8,22]){
    box(world,[42,.025,.14],roadPaint,[bx,-2.153,z],false);
  }
  for(let x=-18;x<=18;x+=7.2){
    box(world,[3.35,.028,.16],roadPaint,[bx+x,-2.15,15],false);
  }
  // The pedestrian crossing runs perpendicular to the horizontal lanes.
  for(let i=-5;i<=5;i++){
    box(world,[.42,.026,3.0],roadPaint,[bx+i*1.05,-2.145,5.15],false);
  }
  // Warm interior windows and discreet wall sconces bring the facade to life.
  for(const [x,y] of [[bx-3.85,2.47],[bx+3.85,5.29],[bx,11.0],[bx-3.85,13.82]] as Array<[number,number]>){
    sphere(world,[.16,.18,.06],new THREE.MeshStandardMaterial({color:"#ffd48b",emissive:"#ffbb65",emissiveIntensity:1.4}),[x,y,frontZ-.02],10);
  }
}

function createPizzaSlice(world:THREE.Scene,x:number,y:number,z:number,index:number){
  const crust=mat("#bd8245",.82),cheese=mat("#e8bd62",.72),sauce=mat("#a83e2d",.82),pepperoni=mat("#a9362c",.66),herb=mat("#587344",.92);
  // One triangular slice per guest, with different amounts already eaten.
  const remaining=[1,.82,.60,.93,.72][index]??.8;
  const bites=[0,1,2,0,2][index]??1;
  const radius=.61*remaining,angleStart=-.66,angleEnd=.66,steps=26;
  const makeShape=(r:number,notches:number)=>{
    const shape=new THREE.Shape();shape.moveTo(0,0);
    for(let i=0;i<=steps;i++){
      const t=i/steps,angle=angleStart+(angleEnd-angleStart)*t;
      let edge=r;
      for(let n=0;n<notches;n++){
        const center=notches===1?.50:(n+.5)/notches;
        const distance=Math.abs(t-center);
        edge-=r*.25*Math.exp(-Math.pow(distance/.075,2));
      }
      shape.lineTo(Math.cos(angle)*edge,Math.sin(angle)*edge);
    }
    shape.lineTo(0,0);shape.closePath();return shape;
  };
  const baseGeometry=new THREE.ExtrudeGeometry(makeShape(radius,bites),{depth:.105,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.014,bevelThickness:.012,curveSegments:12});
  const base=new THREE.Mesh(baseGeometry,crust);base.rotation.x=-Math.PI/2;base.position.set(x,y,z);base.castShadow=true;base.receiveShadow=true;world.add(base);
  const sauceGeometry=new THREE.ExtrudeGeometry(makeShape(radius*.91,bites),{depth:.012,bevelEnabled:false,curveSegments:12});
  const sauceMesh=new THREE.Mesh(sauceGeometry,sauce);sauceMesh.rotation.x=-Math.PI/2;sauceMesh.position.set(x,y+.105,z);world.add(sauceMesh);
  const cheeseGeometry=new THREE.ExtrudeGeometry(makeShape(radius*.86,bites),{depth:.018,bevelEnabled:false,curveSegments:12});
  const cheeseMesh=new THREE.Mesh(cheeseGeometry,cheese);cheeseMesh.rotation.x=-Math.PI/2;cheeseMesh.position.set(x,y+.117,z);world.add(cheeseMesh);
  const toppings=[[.18,.45],[.43,.58],[.70,.42],[.34,.72],[.62,.70],[.52,.25]];
  toppings.forEach(([t,r],i)=>{
    if(i>=Math.ceil(6*remaining))return;
    const angle=angleStart+(angleEnd-angleStart)*t,dist=radius*r;
    const px=Math.cos(angle)*dist,pz=-Math.sin(angle)*dist;
    if(i%2===0)sphere(world,[.072,.021,.072],pepperoni,[x+px,y+.145,z+pz],10);
    else sphere(world,[.035,.012,.035],herb,[x+px,y+.145,z+pz],8);
  });
  // Crumbs on the plate make the partially eaten portions read clearly.
  for(let crumb=0;crumb<bites*3;crumb++){
    const dx=.22+crumb*.055,dz=(crumb%2===0?-.17:.16);
    sphere(world,[.022,.014,.02],crust,[x+dx,y+.02,z+dz],7);
  }
}

function createTableSetting(world:THREE.Scene,diners:DinerRig[],finished=false){
  const tabletop=mat("#876342",.38),edge=mat("#5e3e2a",.48),ceramic=mat("#f1eee4",.27),fork=mat("#b7b9b3",.22,.82);
  box(world,[10.3,.23,4.15],tabletop,[0,.25,.82]);box(world,[10.34,.1,4.2],edge,[0,.09,.82]);
  // A woven runner and beveled table trim make the shared dining table feel lived-in.
  box(world,[9.7,.025,1.05],mat("#b7a17e",.96),[0,.375,.82],false);
  box(world,[9.55,.018,.08],mat("#e1d2b5",.9),[0,.394,.34],false);box(world,[9.55,.018,.08],mat("#e1d2b5",.9),[0,.394,1.30],false);
  for(const x of [-4.25,4.25])for(const z of [-.65,2.3])box(world,[.2,2,.2],edge,[x,-.94,z]);
  diners.forEach((diner,index)=>{
    const x=diner.x,z=-.18+(index%2)*.12;
    const plate=new THREE.Mesh(new THREE.CylinderGeometry(.64,.64,.07,32),ceramic);plate.position.set(x,.42,z);plate.castShadow=true;plate.receiveShadow=true;world.add(plate);
    const rim=new THREE.Mesh(new THREE.TorusGeometry(.54,.018,6,32),mat("#c5b89e",.34,.1));rim.rotation.x=Math.PI/2;rim.position.set(x,.465,z);world.add(rim);
    // A single portion per plate; portions show different amounts eaten.
    if(!finished)createPizzaSlice(world,x,.46,z-.02,index);
    else for(let crumb=0;crumb<3;crumb++)sphere(world,[.045,.018,.035],mat("#c9a46f",.92),[x-.16+crumb*.12,.51,z+.02+(crumb%2)*.08],8);
    rod(world,[x-.78,.49,z-.15],[x-.78,.49,z+.43],.025,fork);for(let tine=0;tine<4;tine++)rod(world,[x-.87+tine*.06,.49,z-.12],[x-.87+tine*.06,.49,z+.02],.009,fork);
    rod(world,[x+.76,.49,z-.15],[x+.76,.49,z+.43],.022,fork);
    box(world,[.42,.028,.34],mat("#d2c2a8",.94),[x-.98,.46,z+.3],false);
    const tumblerGlass=new THREE.MeshStandardMaterial({color:"#d8e2df",transparent:true,opacity:.28,roughness:.1,metalness:.08});
    const tumbler=new THREE.Mesh(new THREE.CylinderGeometry(.2,.17,.66,20,1,true),tumblerGlass);tumbler.position.set(x+.56,.78,z-.6);world.add(tumbler);
    const drink=new THREE.Mesh(new THREE.CylinderGeometry(.169,.165,.28,18),mat("#3a1b0d",.08,.04));drink.position.set(x+.56,.59,z-.6);world.add(drink);
    const straw=rod(world,[x+.64,.91,z-.6],[x+.73,1.22,z-.6],.018,mat("#ece2d0",.42));straw.castShadow=false;
  });
  const basket=new THREE.Mesh(new THREE.CylinderGeometry(.45,.4,.28,18,1,true),mat("#98734e",.96));basket.position.set(-1.25,.52,1.15);world.add(basket);
  for(let i=0;i<5;i++){const bread=sphere(world,[.36,.18,.23],mat("#c89a56",.72),[-1.55+i*.14,.69+(i%2)*.02,1.1+Math.sin(i)*.12],10);bread.rotation.y=i*.2;}
  const bottle=createCokeBottle(world,.05,.4,1.23);bottle.rotation.y=-.07;
  const spareCap=new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,.045,18),mat("#d3222d",.25,.15));spareCap.position.set(1.05,.43,1.35);world.add(spareCap);
  return bottle;
}


export function createEntrePartidasFeedbackSet(world:THREE.Scene){
  world.background=new THREE.Color("#91cef4");world.fog=new THREE.Fog("#c7e7f8",32,70);
  world.add(new THREE.HemisphereLight(0xc9eaff,0x777d6b,2.2));
  const key=new THREE.DirectionalLight(0xffe5bd,3.15);key.position.set(-5.8,10.8,7.6);key.castShadow=true;world.add(key);
  const rim=new THREE.DirectionalLight(0xd8efff,1.35);rim.position.set(5,5.8,-6.6);world.add(rim);
  const windowSun=new THREE.DirectionalLight(0xffedcf,1.05);windowSun.position.set(4.5,7.5,-13.8);world.add(windowSun);
  const fill=new THREE.PointLight(0xffd09a,18,20,1.8);fill.position.set(0,4.5,2.2);world.add(fill);
  createDinnerRoom(world);
  const placements:Array<[DinnerSpeaker,number,number,number]>=[
    ["martina",-3.82,-1.64,.12],["tomas",-1.28,-1.78,0],["valentina",1.28,-1.78,-.05],["ernesto",3.82,-1.64,-.12]
  ];
  const diners=placements.map(([name,x,z,turn])=>createDiner(name,x,z,turn));diners.forEach(d=>world.add(d.root));
  createTableSetting(world,diners,true);
  const bruno=createDiner("bruno",6.70,1.05,-.65,false,true);
  const brunoGroundY=-1.78;
  bruno.root.position.y=brunoGroundY;
  const apron=mat("#eee9dc",.96),apronEdge=mat("#b9a98f",.88),apronPocket=mat("#e0d7c6",.96);
  // A single continuous apron bib covers Bruno's shirt down to the top of the trouser pelvis.
  box(bruno.root,[.80,1.34,.055],apron,[0,1.92,.34],false);
  // Shoulder straps visibly join the bib at the neckline; the waist tie sits on the hip seam.
  box(bruno.root,[.105,.34,.05],apronEdge,[-.235,2.72,.315],false);
  box(bruno.root,[.105,.34,.05],apronEdge,[.235,2.72,.315],false);
  box(bruno.root,[.84,.075,.06],apronEdge,[0,1.43,.375],false);
  box(bruno.root,[.32,.23,.035],apronPocket,[0,1.88,.376],false);
  world.add(bruno.root);
  const all=[...diners,bruno];
  const update=(time:number,dialogue:DinnerCue[])=>{
    const cue=dialogue.find(item=>time>=item.start&&time<=item.end);
    all.forEach((rig,index)=>{
      const talking=rig.name===cue?.speaker,phase=index*.91;
      const lookAt=cue?.look===rig.name;
      rig.head.rotation.y=THREE.MathUtils.lerp(rig.head.rotation.y,lookAt?(rig.name==="bruno"?0:0):Math.sin(time*.35+phase)*.012,.10);
      rig.head.rotation.x=talking?Math.sin(time*3.0+phase)*.028:Math.sin(time*.55+phase)*.009;
      const syllables=cue?.text.match(/[aeiouáéíóúü]/gi)?.length??2;
      const progress=cue?Math.max(0,Math.min(.999,(time-cue.start)/Math.max(.1,cue.end-cue.start))):0;
      rig.mouth.scale.set(1,talking?.04+Math.pow(Math.max(0,Math.sin(progress*Math.max(2,syllables)*Math.PI*2)),.8)*.62:.026,1);
      const gesture=talking?1:0;
      // Bruno is standing: keep his arms close to the body and use small, readable gestures.
      const armMove=rig.name==="bruno"?.032:.075;
      rig.leftArm.rotation.z=gesture?-armMove-Math.sin(time*1.8+phase)*armMove*.35:-.014-Math.sin(time*.7+phase)*.009;
      rig.rightArm.rotation.z=gesture?armMove+Math.sin(time*1.7+phase)*armMove*.35:.014+Math.sin(time*.7+phase)*.009;
      rig.leftArm.rotation.x=gesture?(rig.name==="bruno"?.018:.035):0;
      rig.rightArm.rotation.x=gesture?(rig.name==="bruno"?-.018:-.035):0;
      if(rig.name!=="bruno")rig.root.position.y=-1.92+Math.sin(time*.72+phase)*.004;
      else rig.root.position.y=brunoGroundY+Math.sin(time*.72+phase)*.004;
    });
  };
  return {update,cast:all};
}

export function createEntrePartidasDinnerSet(world:THREE.Scene):EntrePartidasDinnerSet{
  world.background=new THREE.Color("#91cef4");world.fog=new THREE.Fog("#c7e7f8",32,70);
  world.add(new THREE.HemisphereLight(0xc9eaff,0x777d6b,2.2));
  const key=new THREE.DirectionalLight(0xffe5bd,3.15);key.position.set(-5.8,10.8,7.6);world.add(key);
  const rim=new THREE.DirectionalLight(0xd8efff,1.35);rim.position.set(5,5.8,-6.6);world.add(rim);
  const windowSun=new THREE.DirectionalLight(0xffedcf,1.05);windowSun.position.set(4.5,7.5,-13.8);world.add(windowSun);
  const fill=new THREE.PointLight(0xffd09a,18,20,1.8);fill.position.set(0,4.5,2.2);world.add(fill);
  createDinnerRoom(world);
  const placements:Array<[DinnerSpeaker,number,number,number]>=[
    ["martina",-3.82,-1.48,.12],["bruno",-1.92,-1.64,.05],["tomas",0,-1.78,0],["valentina",1.92,-1.64,-.05],["ernesto",3.82,-1.48,-.12],
  ];
  const diners=placements.map(([name,x,z,turn])=>createDiner(name,x,z,turn));diners.forEach(d=>world.add(d.root));
  const bottle=createTableSetting(world,diners);
  const update=(time:number,dialogue:DinnerCue[])=>{
    const cue=dialogue.find(item=>time>=item.start&&time<=item.end),speaker=cue?.speaker;
    const ease=(v:number)=>{const q=Math.max(0,Math.min(1,v));return q*q*(3-2*q);};
    diners.forEach((diner,index)=>{
      const talking=diner.name===speaker,phase=index*.93;
      const targetX=cue?.look===diner.name?0:cue?.look?Math.sign(diners.find(d=>d.name===cue.look)!.x-diner.x)*.1:0;
      diner.head.rotation.y=THREE.MathUtils.lerp(diner.head.rotation.y,targetX,.1);
      diner.head.rotation.x=talking?Math.sin(time*3.1+phase)*.022:Math.sin(time*.52+phase)*.007;
      diner.head.rotation.z=Math.sin(time*.44+phase)*.005;
      let mouthOpen=.026;
      if(talking&&cue){const syllables=cue.text.toLowerCase().match(/[aeiouáéíóúü]/g)?.length??1;const cycles=Math.max(2,syllables);const progress=Math.max(0,Math.min(.999,(time-cue.start)/Math.max(.08,cue.end-cue.start)));mouthOpen=.04+Math.pow(Math.max(0,Math.sin(progress*cycles*Math.PI*2)),.8)*.74;}
      diner.mouth.scale.set(1,mouthOpen,1);diner.mouth.position.y=-.25-mouthOpen*.006;
      const gesture=talking?1:0;
      diner.leftArm.rotation.z=gesture?-.09-Math.sin(time*2.1+phase)*.08:-.025;
      diner.rightArm.rotation.z=gesture?.08+Math.sin(time*1.9+phase+.8)*.075:.025;
      diner.leftArm.rotation.x=gesture?.04+Math.sin(time*2.3+phase)*.04:0;
      diner.rightArm.rotation.x=gesture?-.04+Math.sin(time*2+phase+1)*.04:0;
      diner.root.position.y=-1.92+Math.sin(time*.72+phase)*.004;
    });
    const labelBeat=ease((time-3)/.35)*(1-ease((time-7.8)/.45));bottle.rotation.z=-.018+labelBeat*.02;bottle.rotation.y=-.07+labelBeat*.05;
  };
  return{update,getSpeakerPosition(speaker){const d=diners.find(item=>item.name===speaker);return d?new THREE.Vector3(d.x,.95,d.z):new THREE.Vector3(0,0,0);}};
}

export function drawEntrePartidasDinnerCaptions(ctx:CanvasRenderingContext2D,time:number,width:number,height:number,dialogue:DinnerCue[]){
  const cue=dialogue.find(item=>time>=item.start&&time<=item.end);if(!cue)return;
  const names:Record<DinnerSpeaker,string>={bruno:"BRUNO",martina:"MARTINA",tomas:"TOMÁS",valentina:"VALENTINA",ernesto:"ERNESTO"};
  const scale=width/720,maxWidth=width*.9;ctx.save();ctx.textAlign="center";ctx.textBaseline="middle";ctx.lineJoin="round";ctx.strokeStyle="rgba(0,0,0,.98)";
  const words=cue.text.split(/\s+/).filter(Boolean);let line="";const all:string[]=[];ctx.font="800 "+Math.round(29*scale)+"px Arial";
  for(const word of words){const candidate=line?line+" "+word:word;if(ctx.measureText(candidate).width>maxWidth&&line){all.push(line);line=word;}else line=candidate;}
  if(line)all.push(line);
  const pages=Math.max(1,Math.ceil(all.length/2)),page=Math.min(pages-1,Math.floor(((time-cue.start)/Math.max(.01,cue.end-cue.start))*pages)),lines=all.slice(page*2,page*2+2);
  const lineH=38*scale,nameH=26*scale;let y=height*.955-(nameH+lines.length*lineH+5*scale)/2;
  ctx.font="900 "+Math.round(18*scale)+"px Arial";ctx.fillStyle="#d5e8b2";ctx.lineWidth=6*scale;ctx.strokeText(names[cue.speaker],width/2,y);ctx.fillText(names[cue.speaker],width/2,y);
  y+=nameH+5*scale;ctx.font="900 "+Math.round(29*scale)+"px Arial";ctx.fillStyle="#fffaf0";ctx.lineWidth=7*scale;
  lines.forEach(value=>{ctx.strokeText(value,width/2,y);ctx.fillText(value,width/2,y);y+=lineH;});ctx.restore();
}

export function drawEntrePartidasDinnerBranding(ctx:CanvasRenderingContext2D,time:number,width:number,height:number,endCardStart:number){
  const scale=width/720,rounded=(x:number,y:number,w:number,h:number,r:number)=>{ctx.beginPath();ctx.roundRect(x,y,w,h,r);};
  if(time<2.25){
    const fade=Math.min(1,time/.28,(2.25-time)/.36);ctx.save();ctx.globalAlpha=Math.max(0,fade);
    const panelW=width*.9,panelH=height*.155,x=(width-panelW)/2,y=height*.045;
    ctx.shadowColor="rgba(0,0,0,.38)";ctx.shadowBlur=24*scale;
    const g=ctx.createLinearGradient(x,y,x+panelW,y+panelH);g.addColorStop(0,"rgba(20,48,39,.96)");g.addColorStop(1,"rgba(31,67,54,.94)");
    ctx.fillStyle=g;rounded(x,y,panelW,panelH,20*scale);ctx.fill();ctx.shadowBlur=0;ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.fillStyle="#d7e8ad";ctx.font="900 "+Math.round(16*scale)+"px Arial";ctx.fillText("INGREDORA ORIGINALS",width/2,y+panelH*.17);
    ctx.fillStyle="#fffaf0";ctx.font="900 "+Math.round(54*scale)+"px Arial Black,Arial";ctx.fillText("ENTRE PARTIDAS",width/2,y+panelH*.49);
    ctx.fillStyle="#f0d18b";ctx.font="900 "+Math.round(22*scale)+"px Arial";ctx.fillText("CAPÍTULO 2",width/2,y+panelH*.82);ctx.restore();
  }
  if(time>=endCardStart){
    const fade=Math.min(1,(time-endCardStart)/.42);ctx.save();ctx.globalAlpha=fade;
    const veil=ctx.createLinearGradient(0,0,0,height);veil.addColorStop(0,"rgba(10,25,20,.96)");veil.addColorStop(.52,"rgba(13,35,27,.98)");veil.addColorStop(1,"rgba(7,18,15,1)");
    ctx.fillStyle=veil;ctx.fillRect(0,0,width,height);ctx.strokeStyle="rgba(215,232,173,.62)";ctx.lineWidth=2*scale;
    rounded(width*.105,height*.205,width*.79,height*.59,22*scale);ctx.stroke();ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.fillStyle="#d7e8ad";ctx.font="900 "+Math.round(22*scale)+"px Arial";ctx.fillText("INGREDORA ORIGINALS",width/2,height*.285);
    ctx.fillStyle="#fffaf0";ctx.font="900 "+Math.round(61*scale)+"px Arial Black,Arial";ctx.fillText("ENTRE PARTIDAS",width/2,height*.395);
    ctx.fillStyle="#f0d18b";ctx.font="800 "+Math.round(23*scale)+"px Arial";ctx.fillText("Una serie de Ingredora",width/2,height*.475);
    ctx.fillStyle="#f4d58d";ctx.font="900 "+Math.round(40*scale)+"px Arial";ctx.fillText("ingredora.com",width/2,height*.585);
    ctx.fillStyle="#e6e0cf";ctx.font="700 "+Math.round(18*scale)+"px Arial";ctx.fillText("Creado y producido por Ingredora",width/2,height*.685);
    ctx.fillStyle="rgba(230,224,207,.82)";ctx.font="600 "+Math.round(16*scale)+"px Arial";ctx.fillText("Bruno · Martina · Tomás · Valentina · Ernesto",width/2,height*.735);ctx.restore();
  }
}
