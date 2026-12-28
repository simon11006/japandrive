import {planSigns} from './road-signs.mjs';
import {drawSprintMap} from './sprint-map.mjs';
import {decorateRace} from './race-scene.mjs';
import { WindshieldGuide, laneOffsetFor } from "./ar-guidance.mjs";
import { t } from "./i18n.mjs";
import {countryProfile,signalLensPositions,signalAppearance} from './country-profiles.mjs';
import {prepareSignalLayouts,roadsideSpace,curbCorners,roadJunctions,pedestrianSignalMounts} from "./junctions.mjs";
import {leftLanePaint,stripPolygon,approachMarkings,maneuverGuides,laneLayout,dashSpans} from './road-markings.mjs';
import { pointInRing } from './map-data.mjs';
import { buildCourseBuildings, buildCourseEnvironment, updateTollObjects } from './course-environment.mjs';
import * as THREE from "./vendor/three.module.js";
import {
  roadWidth,
  signalPhase,
  signalRightArrow,
  signalTurnPhase,
  forward,
  reverseGuides,
  distance,nearestOnSegment,
  headingBetween,
} from "./simulation.mjs";
import { practiceSurface, groundSurface, ribbonSections, surfacePose } from "./road-surface.mjs";
import { buildCockpit } from "./cockpit.mjs";
import { makeRaceBody, vehicleReflections } from './vehicle-body.mjs';
import { racePaint, gridPlates, raceAero } from './race-livery.mjs';
import { makeCarModel, disposeCarModel } from "./car-model.mjs";
import {REGIONAL_SCENERY,regionalGroundColor} from './regional-scenery.mjs';
import { drawNavOverlay } from "./nav-display.mjs";
import { navigationScale } from './navigation.mjs';
import {StreetEncounters,pedestrianGreen} from './street-encounters.mjs';
import {PeopleModels} from './people-model.mjs';
import {MenuStage} from './menu-stage.mjs';
import { driverEye, verticalFov, viewSettings, lookIntoTurn, GLANCE } from "./driver-view.mjs";
import { steeringLimit, sprintBoost } from "./vehicles.mjs";
import {
  makeSky,
  SUN_DIRECTION,
  HAZE,
  asphaltTexture,
  grassTexture,
  concreteTexture,
  facadeTexture,
  WALL_COLORS,
  planarUV,
} from "./graphics.mjs";

const mat = (color, roughness = 0.8, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, ...extra });
function box(parent, size, pos, material) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  m.position.set(...pos);
  parent.add(m);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
function roundedBox(parent, size, pos, material, radius = 0.02) {
  const [w, h, d] = size,
    r = Math.min(radius, w / 3, h / 3),
    s = new THREE.Shape();
  s.moveTo(-w / 2 + r, -h / 2);
  s.lineTo(w / 2 - r, -h / 2);
  s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  s.lineTo(w / 2, h / 2 - r);
  s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  s.lineTo(-w / 2 + r, h / 2);
  s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  s.lineTo(-w / 2, -h / 2 + r);
  s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  const geometry = new THREE.ExtrudeGeometry(s, {
    depth: d,
    bevelEnabled: true,
    bevelSize: Math.min(0.004, d / 5),
    bevelThickness: Math.min(0.004, d / 5),
    bevelSegments: 2,
    steps: 1,
  });
  geometry.translate(0, 0, -d / 2);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...pos);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}
function cylinderBetween(parent, a, b, r, material) {
  const av = new THREE.Vector3(...a),
    bv = new THREE.Vector3(...b),
    d = bv.clone().sub(av);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), material);
  mesh.position.copy(av.add(bv).multiplyScalar(0.5));
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  parent.add(mesh);
  return mesh;
}
function cabinBeam(parent, a, b, width, depth, material) {
  const av = new THREE.Vector3(...a),
    bv = new THREE.Vector3(...b),
    direction = bv.clone().sub(av);
  const mesh = box(
    parent,
    [width, direction.length(), depth],
    av.clone().add(bv).multiplyScalar(0.5).toArray(),
    material,
  );
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  return mesh;
}
function dashboard(parent, width, height, material, tall) {
  const positions = [],
    indices = [],
    profile = [
      [-1.46, 0.01],
      [-1.18, 0.065],
      [-0.7, 0.025],
      [-0.48, -0.02],
      [-0.46, -0.1],
      [-0.57, -0.26],
      [-1.46, -0.3],
    ],
    n = 32;
  for (let i = 0; i <= n; i++) {
    const x = -width / 2 + (width * i) / n,
      bulge = Math.exp(-(((x - 0.4) / 0.29) ** 2)) * (tall ? 0.025 : 0.012),
      curve = 0.08 * Math.cos((x / width) * Math.PI);
    for (const [z, y] of profile) positions.push(x, height + y + bulge, z + curve);
  }
  const count = profile.length;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < count; j++) {
      const a = i * count + j,
        b = (i + 1) * count + j,
        c = (i + 1) * count + ((j + 1) % count),
        d = i * count + ((j + 1) % count);
      indices.push(a, d, b, b, d, c);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
function canvasTexture(w, h, paint) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const context = canvas.getContext("2d");
  paint?.(context, w, h);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return { canvas, context, texture };
}
function surfaceTexture(type) {
  return canvasTexture(512, 512, (c, w, h) => {
    c.fillStyle = type === "fabric" ? "#b1b1ac" : "#6f7275";
    c.fillRect(0, 0, w, h);
    let seed = 47;
    for (let i = 0; i < 18000; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const x = seed % 512;
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const y = seed % 512;
      c.fillStyle = i % 2 ? "#ffffff13" : "#00000020";
      c.fillRect(x, y, type === "fabric" ? 2 : 1, type === "fabric" ? 1 : 2);
    }
  }).texture;
}
function shapeSolid(parent, points, depth, position, material) {
  const s = new THREE.Shape(points.map((p) => new THREE.Vector2(...p)));
  const g = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelSize: 0.004,
    bevelThickness: 0.003,
    bevelSegments: 3,
  });
  g.translate(0, 0, -depth / 2);
  const m = new THREE.Mesh(g, material);
  m.position.set(...position);
  m.castShadow = true;
  parent.add(m);
  return m;
}
function labelTexture(text, color = "#e9f1e5", bg = "#234758") {
  return canvasTexture(512, 128, (c, w, h) => {
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    c.fillStyle = color;
    c.textAlign = "center";
    c.font = "bold 48px Malgun Gothic";
    c.fillText(t(text), w / 2, 83);
  }).texture;
}
// Release course-owned GPU resources when replacing a scene. Render-target
// textures belong to their own target, and shared maps survive course changes.
export function disposeGroup(group,keep=new Set()) {
  const resources=new Set();
  group.traverse(o=>{
    if(o.isInstancedMesh)resources.add(o);
    if(o.geometry&&!o.isSprite)resources.add(o.geometry);
    for(const m of [o.material].flat()){
      if(!m||keep.has(m))continue;
      resources.add(m);
      for(const v of Object.values(m)){
        if(v?.isTexture&&!v.isRenderTargetTexture&&!keep.has(v))resources.add(v);
      }
    }
  });
  group.clear();
  for(const resource of resources)resource.dispose();
}

export function renderRatio(level,w,h,dpr){
  const pixels=[1300000,2400000,4500000][level];
  const ratio=[.8,Math.min(dpr,1.25),Math.min(2,Math.max(1.4,dpr))][level];
  return Math.min(ratio,Math.sqrt(pixels/Math.max(1,w*h)),4096/Math.max(1,w,h));
}

// Distribute the three rear views across the existing quality interval.
// A fresh cockpit needs one complete set before any mirror is displayed.
export function mirrorDue(frame,interval,index,count){
  return frame===0 || frame%interval===Math.floor(index*interval/count);
}

import {WheelTravel} from './wheel-travel.mjs';
import {makeTrafficCar,fleet} from './traffic-model.mjs';
export {makeTrafficCar};
import {parkingNeighbours} from './parking-detail.mjs';
import {rippleMap,contactMap} from './surface-detail.mjs';

export class DriveRenderer {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(renderRatio(1,innerWidth,innerHeight,devicePixelRatio));
    this.quality = null;
    this.mirrorEvery = 3;
    this.renderer.setSize(innerWidth, innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene();
    this.scene.background = HAZE.clone();
    this.scene.fog = new THREE.FogExp2(HAZE.clone(), 0.00085);
    this.sky = makeSky();
    this.scene.add(this.sky);
    this.textures = {
      asphalt: asphaltTexture(),paint:asphaltTexture(true),
      grass: grassTexture(),
      concrete: concreteTexture(),
    };
    this.facades = WALL_COLORS.map((c) => {
      const m = mat("#ffffff", 0.9, { map: facadeTexture(c) });
      return m;
    });
    const skyFaces = Array.from({ length: 6 }, (_, i) => {
      const c = document.createElement("canvas");
      c.width = c.height = 64;
      const p = c.getContext("2d"),
        g = p.createLinearGradient(0, 0, 0, 64);
      g.addColorStop(0, i === 3 ? "#424b50" : "#dce5e7");
      g.addColorStop(1, "#697c81");
      p.fillStyle = g;
      p.fillRect(0, 0, 64, 64);
      return c;
    });
    const environment = new THREE.CubeTexture(skyFaces);
    environment.colorSpace = THREE.SRGBColorSpace;
    environment.needsUpdate = true;
    this.scene.environment = environment;
    this.scene.environmentIntensity = 0.55;
    this.scene.add(new THREE.HemisphereLight("#d6ecff", "#a49787", 1.12));
    // The sun and its shadow frustum follow the car so nearby shadows stay
    // crisp wherever the drive goes.
    const sun = new THREE.DirectionalLight("#fff1d6", 3.1);
    sun.position.copy(SUN_DIRECTION).multiplyScalar(220);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -75, right: 75, top: 75, bottom: -75, near: 10, far: 520 });
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.04;
    this.scene.add(sun, sun.target);
    this.sun = sun;
    this.world = new THREE.Group();
    this.roadsGroup = new THREE.Group();
    this.buildingGroup = new THREE.Group();
    this.parkingGroup = new THREE.Group();
    this.signalGroup = new THREE.Group();
    this.trafficGroup = new THREE.Group();
    this.scene.add(
      this.world,
      this.roadsGroup,
      this.buildingGroup,
      this.parkingGroup,
      this.signalGroup,
      this.trafficGroup,
    );
    this.terrainGroup = new THREE.Group();
    this.scene.add(this.terrainGroup);
    this.environmentGroup = new THREE.Group();
    this.scene.add(this.environmentGroup);
    this.ruleGroup = new THREE.Group();
    this.scene.add(this.ruleGroup);
    const cabinLight = new THREE.PointLight("#e7ecf0", 1.4, 3.5, 1);
    cabinLight.position.set(0.1, 1.5, 0.35);
    this.rigLight = cabinLight;
    this.rig = new THREE.Group();
    this.rig.rotation.order = "YXZ";
    this.scene.add(this.rig);
    this.rig.add(cabinLight);
    this.camera = new THREE.PerspectiveCamera(66, innerWidth / innerHeight, 0.035, 5000);
    this.rig.add(this.camera);
    this.guidance=new WindshieldGuide(this.scene,this.camera);
    this.introCamera = new THREE.PerspectiveCamera(46, innerWidth / innerHeight, 0.1, 6000);
    this.interior = new THREE.Group();
    this.rig.add(this.interior);
    this.externalCar = makeTrafficCar("van");
    this.scene.add(this.externalCar);
    this.base = { x: 0, y: 0 };
    this.elevation = () => 0;
    this.travel=new WheelTravel();
    this.trafficBatches = new Map();this.contact=contactMap();
    this.signalHeads = [];
    this.mirrors = [];
    this.lastRoads = null;
    this.lastCar = "";
    this.parked = [];
    this.frame = 0;
    this.aerialTextures = new Map();
    this.nav = canvasTexture(768, 448);
    this.meter = canvasTexture(768, 256);
    this.lastNav = 0;
    this.mirrorOverlay = new THREE.Scene();
    this.overlayCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    this.overlayCamera.position.z = 2;
    this.overlayMirrors = [];
    this.reverseTarget = new THREE.WebGLRenderTarget(768, 448);
    this.reverseCamera = new THREE.PerspectiveCamera(74, 768 / 448, 0.12, 200);
    this.reverseGuidesGroup = new THREE.Group();
    this.reverseGuidesGroup.visible = false;
    this.scene.add(this.reverseGuidesGroup);
    this.reverseCamera.layers.enable(31);
    this.reverseCamera.fov = 88;
    this.reverseCamera.updateProjectionMatrix();
    this.reverseTarget.texture.repeat.x = -1;
    this.reverseTarget.texture.offset.x = 1;
    this.guideMaterials = {
      blue: new THREE.MeshBasicMaterial({
        color: "#5cafff",
        depthTest: false,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
      yellow: new THREE.MeshBasicMaterial({
        color: "#ffe058",
        depthTest: false,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
      red: new THREE.MeshBasicMaterial({
        color: "#ff5147",
        depthTest: false,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    };
    const warning = canvasTexture(1024, 96, (c, w, h) => {
      c.fillStyle = "#00000080";
      c.fillRect(0, 0, w, h);
      c.textAlign = "center";
      c.font = "38px Malgun Gothic";
      c.fillStyle = "#fff";
      c.fillText(t("주변을 직접 확인하세요"), w / 2, 65);
    });
    warning.texture.repeat.x = -1;
    warning.texture.offset.x = 1;
    const warningMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.9, 0.085),
      new THREE.MeshBasicMaterial({
        map: warning.texture,
        transparent: true,
        depthTest: false,
        depthWrite: false,
      }),
    );
    warningMesh.position.set(0, -0.22, -0.3);
    warningMesh.layers.set(31);
    warningMesh.renderOrder = 100;
    this.reverseCamera.add(warningMesh);
    this.scene.add(this.reverseCamera);
    this.ripples=rippleMap();
    const ocean = new THREE.Mesh(
      new THREE.PlaneGeometry(200000, 200000),
      mat("#4d9baf", 0.25, { metalness: 0.18,bumpMap:this.ripples,bumpScale:.075 }),
    );
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.y = -0.45;
    this.scene.add(ocean);
    this.ocean = ocean;
    this.shared=new Set([...Object.values(this.textures),this.nav.texture,this.ripples,this.contact,
      ...this.facades,...Object.values(this.guideMaterials)]);
    this.setView(viewSettings());
  }
  // Keep the selected resolution stable across menus and drives.
  // 2 = full, 1 = medium, 0 = low.
  setQuality(level) {
    this.quality = Math.max(0, Math.min(2, level));
    const ratio=renderRatio(this.quality,innerWidth,innerHeight,devicePixelRatio),
      shadow = [512, 1024, 2048][this.quality];
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(innerWidth, innerHeight);
    this.sun.shadow.mapSize.set(shadow, shadow);
    const span=[32,48,65][this.quality];
    Object.assign(this.sun.shadow.camera,{left:-span,right:span,top:span,bottom:-span});
    this.sun.shadow.camera.updateProjectionMatrix();
    this.sun.shadow.map?.dispose();
    this.sun.shadow.map = null;
    this.sun.shadow.needsUpdate=true;
    this.mirrorEvery = [6, 4, 3][this.quality];
  }
  setView(settings) {
    this.view = viewSettings(settings);
    if(this.view.quality!==this.quality)this.setQuality(this.view.quality);
  }
  local(p, y = 0) {
    return new THREE.Vector3(p.x - this.base.x, this.elevation(p) + y, p.y - this.base.y);
  }
  setup({ base, roads, features, coast, elevation, signals, bays, car, projection, course }) {
    this.travel.clear();
    this.sky.visible=true;this.scene.background.copy(HAZE);
    this.sun.intensity=3.1;this.scene.environmentIntensity=.55;
    if(this.course?.country!==course?.country||!!this.course?.race!==!!course?.race){
      disposeGroup(this.trafficGroup,this.shared);this.trafficBatches.clear();
    }
    this.course = course;
    this.skyAttitude=null;
    this.cloudSections=null;
    this.turnGuides=[];
    this.courseRoads = roads;
    this.coastRing = coast?.map(p=>[p.x,p.y]);
    disposeGroup(this.environmentGroup,this.shared);
    this.tollObjects = [];
    this.ruleSignature = null;
    this.base = { ...base };
    const landscape=course?.landscape,regional=REGIONAL_SCENERY[course?.style];
    this.waterAt=landscape?.waterAt;
    this.projection=projection;
    this.scene.fog.color.set(regional?.haze||HAZE);this.scene.fog.density=regional?.fog||.00085;
    this.camera.far=regional?22000:5000;this.camera.updateProjectionMatrix();
    this.introCamera.far=regional?22000:6000;this.introCamera.updateProjectionMatrix();
    const groundHeight=p=>this.waterAt?.(p)?(landscape.waterLevel-1.5):(elevation?.(p)||0);
    this.surface=course&&!course.race?practiceSurface(groundHeight,roads):groundSurface(groundHeight);
    this.elevation = course?.race?.def.lap?elevation:this.surface.height;
    this.bays = bays || [];
    this.signals = signals || [];
    this.lastNav = -Infinity;
    this.mapScale = null;
    this.ocean.position.x = 0;
    this.ocean.position.z = 0;
    disposeGroup(this.world,this.shared);
    this.aerialTextures.clear();
    if(course?.race?.def.lap){
      this.ocean.position.y=-240;
    }else if(regional){
      if(landscape?.coast.length||landscape?.lakes.length){const water=new THREE.Mesh(new THREE.PlaneGeometry(36000,36000),mat(regional.water||'#3b8195',.28,{metalness:.25,bumpMap:this.ripples,bumpScale:.075}));water.rotation.x=-Math.PI/2;water.position.y=(landscape.waterLevel||0)-.02;this.world.add(water);}
    } else if (coast?.length) {
      const shape = new THREE.Shape(coast.map((p) => new THREE.Vector2(p.x - base.x, -(p.y - base.y))));
      const land = new THREE.Mesh(
        new THREE.ShapeGeometry(shape),
        mat("#ffffff", 1, { map: this.textures.grass }),
      );
      land.rotation.x = -Math.PI / 2;
      land.position.y = -0.12;
      land.receiveShadow = true;
      this.world.add(land);
    } else {
      const land = new THREE.Mesh(
        new THREE.PlaneGeometry(15000, 15000),
        mat("#ffffff", 1, { map: this.textures.grass }),
      );
      land.rotation.x = -Math.PI / 2;
      land.position.y = -0.08;
      land.receiveShadow = true;
      this.world.add(land);
    }
    if(course?.race?.def.id==='pine'){
      this.ocean.position.y=-16;
      for(const o of this.world.children)if(o.geometry?.type==='PlaneGeometry')o.position.y=-15;
    }else if(!course?.race?.def.lap)this.ocean.position.y=-.45;
    this.terrainCenter = null;
    this.terrainBuild = null;
    disposeGroup(this.terrainGroup,this.shared);
    this.terrainTiles = new Map();
    this.terrainMaterial = new THREE.MeshStandardMaterial({
      vertexColors:true,roughness:1,
      ...(regional?{bumpMap:this.textures.grass,bumpScale:.06}:{map:this.textures.grass})
    });
    this.setTerrain(base);
    this.lastRoads = null;
    this.setRoads(roads);
    this.setBuildings(features || []);
    const neighbours=course&&!course.race&&bays?.[0]?.target?parkingNeighbours(bays[0],roads,features||[],course.route,this.waterAt):[];
    this.parkedCars=neighbours.flatMap(b=>b.car?[b.car]:[]);
    this.setParking([...this.bays,...neighbours]);
    const goal=this.bays[0];
    if(course&&goal?.lotPoints?.length>=3){
      const ground=this.surface.drape(goal.lotPoints,.138).flatMap(p=>[p.x-base.x,p.height,p.y-base.y]);
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(ground,3));
      g.computeVertexNormals();planarUV(g,4);
      const pavement=new THREE.Mesh(g,mat('#e2e3de',.95,{map:this.textures.asphalt,side:THREE.DoubleSide}));
      pavement.receiveShadow=true;this.parkingGroup.add(pavement);
    }
    this.setSignals(this.signals, roads);
    this.encounters=course&&!course.race?new StreetEncounters({...course,roads,signals:this.signals,features}):null;
    this.peopleModels??=new PeopleModels(this.scene);
    if(this.encounters){
      const paint=[];
      for(const c of this.encounters.crossings.filter(c=>!c.signal)){
        const f=forward(c.heading),r={x:Math.cos(c.heading),y:Math.sin(c.heading)};
        const at=(x,y)=>({x:c.x+r.x*x+f.x*y,y:c.y+r.y*x+f.y*y});
        for(let x=-c.width/2+.3;x<c.width/2-.3;x+=.95)paint.push([at(x,-1.45),at(Math.min(x+.5,c.width/2-.2),-1.45),at(Math.min(x+.5,c.width/2-.2),1.45),at(x,1.45)]);
        for(const side of [-1,1])paint.push(stripPolygon(at(side*(-c.width/2+.2),-side*3),at(-side*.1,-side*3),.5));
      }
      this.paintGround(this.environmentGroup,paint,'#fffdef',.25);
    }
    if(course?.maneuvers)this.setManeuvers(course.route,course.maneuvers,roads);
    this.setCar(car);
    if (projection) this.addAerial(projection, course?.aerial);
    this.padTrails=null;
    if(course?.race){
      decorateRace(this,course.race);
      // One shared pair of cyan ribbons per rival, only on a real pad hit.
      const strip=new THREE.BufferGeometry();
      strip.setAttribute('position',new THREE.Float32BufferAttribute([-.085,0,0,.085,0,0,0,0,1],3));
      this.padTrails=new THREE.InstancedMesh(strip,new THREE.MeshBasicMaterial({
        color:0x37ffeb,side:THREE.DoubleSide,transparent:true,opacity:.84,depthWrite:false,toneMapped:false
      }),38);
      this.padTrails.frustumCulled=false;
      this.padTrails.count=0;
      this.environmentGroup.add(this.padTrails);
    }
    else if (course) {
      const paths=buildCourseEnvironment(this, {...course, roads, features, coast});
      this.encounters.connectSidewalks(paths,this.pedestrianObstacles);
    }
  }
  setTerrain(focus) {
    if(this.course?.race?.def.lap)return;
    const center = { x: Math.round(focus.x / 400) * 400, y: Math.round(focus.y / 400) * 400 };
    if(!this.terrainBuild){
      if(center.x===this.terrainCenter?.x&&center.y===this.terrainCenter?.y)return;
      this.terrainBuild=this.buildTiles(center);
    }
    // Keep the previous surface until the incoming strip is complete.
    // The initial build must finish before the first view of a course.
    const start=performance.now();
    do {
      if(this.terrainBuild.next().done){this.terrainBuild=null;return}
    } while(!this.terrainCenter||performance.now()-start<1.25);
  }
  *buildTiles(center){
    const regional=REGIONAL_SCENERY[this.course?.style];
    const tiers=[{range:1600,step:this.surface?.cell??25,inner:0},...(regional?[{range:this.course.style==='queenstown'?14000:8000,step:200,inner:1600}]:[])];
    const keep=new Set();
    for(const {range,step,inner}of tiers){
      const span=inner?16*step:400;
      for(let x=center.x-range;x<center.x+range;x+=span)
        for(let y=center.y-range;y<center.y+range;y+=span){
          // Distant hills have a moving cut-out for the fine road surface.
          const key=[step,x,y,inner?center.x:0,inner?center.y:0].join('/');
          keep.add(key);
          if(this.terrainTiles.has(key))continue;
          const tile=this.terrainTile(x,y,Math.min(x+span,center.x+range),Math.min(y+span,center.y+range),step,inner,center);
          this.terrainTiles.set(key,tile);
          yield;
        }
    }
    for(const [key,tile] of this.terrainTiles){
      if(!keep.has(key)){
        this.terrainTiles.delete(key);
        if(tile){this.terrainGroup.remove(tile);tile.geometry.dispose()}
      }else if(tile&&!tile.parent)this.terrainGroup.add(tile);
    }
    this.terrainCenter=center;
  }
  terrainTile(left,top,right,bottom,step,inner,center){
    const positions=[],colors=[];
    for (let x = left; x < right; x += step)
      for (let y = top; y < bottom; y += step) {
        if(inner&&Math.abs(x+step/2-center.x)<inner&&Math.abs(y+step/2-center.y)<inner)continue;
        if (this.coastRing && !pointInRing([x + step / 2, y + step / 2], this.coastRing)) continue;
        const pts = [
          { x, y },
          { x: x + step, y },
          { x: x + step, y: y + step },
          { x, y: y + step },
        ];
        for (const p of pts) {
          const h = this.elevation(p);
          p.ground=this.course?.race?.terrainHeight?.(p,h)??h;
          // Lowland fields and settlements are paler; hills carry denser forest.
          const slope=Math.abs(this.elevation({x:p.x+step,y:p.y})-h)/step;
          p.color = this.course?.race?.def.id==='pine'
            ? new THREE.Color('#586348').lerp(new THREE.Color('#9c915e'),.5+.25*Math.sin(x*.12)+.25*Math.cos(y*.09))
            : new THREE.Color(regionalGroundColor(this.course?.style,h,slope));
        }
        for(const i of [0,2,1,0,3,2]){
          const p=pts[i],c=p.color;
          positions.push(p.x-this.base.x,p.ground,p.y-this.base.y);
          colors.push(c.r, c.g, c.b);
        }
      }
    if(!positions.length)return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    planarUV(g, 9);
    g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g,this.terrainMaterial);
    mesh.receiveShadow = true;
    return mesh;
  }
  addAerial(projection, tiles) {
    tiles ||= Array.from({length:15},(_,i)=>({z:18,x:224191+Math.floor(i/3),y:110898+i%3,path:`references/gsi-18-${224191+Math.floor(i/3)}-${110898+i%3}.jpg`}));
    for (const tile of tiles) {
      const z=tile.z,n=2**z,tx=tile.x,ty=tile.y;
      const geo = (x, y) => [
      (x / n) * 360 - 180,
      (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n))) * 180) / Math.PI,
    ];
        const sw = projection.toLocal(geo(tx, ty + 1)),
          ne = projection.toLocal(geo(tx + 1, ty));
        const width = ne.x - sw.x,
          depth = sw.y - ne.y,
          cx = (sw.x + ne.x) / 2,
          cy = (sw.y + ne.y) / 2;
        const draped = this.surface.drape([{ x: sw.x, y: ne.y }, ne, { x: ne.x, y: sw.y }, sw], 0.008),
          vertices = [],
          uv = [];
        for (let i=0;i<draped.length;i+=3) {
          const triangle=draped.slice(i,i+3),cx=triangle.reduce((n,p)=>n+p.x/3,0),cy=triangle.reduce((n,p)=>n+p.y/3,0);
          if(this.course&&this.coastRing&&!pointInRing([cx,cy],this.coastRing))continue;
          for(const p of triangle){vertices.push(p.x - this.base.x, p.height, p.y - this.base.y);uv.push((p.x - sw.x) / width, 1 - (p.y - ne.y) / depth);}
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
        geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
        geometry.computeVertexNormals();
        const key = `${z}-${tx}-${ty}`;
        let texture = this.aerialTextures.get(key);
        if (!texture) {
          texture = new THREE.TextureLoader().load(
            new URL(tile.path, import.meta.url).href,
          );
          texture.colorSpace = THREE.SRGBColorSpace;
          texture.anisotropy = 4;
          this.aerialTextures.set(key, texture);
        }
        // Orthophotos already contain sunlight; light them softly so they do
        // not bleach white under the scene's sun.
        const mesh = new THREE.Mesh(
          geometry,
          new THREE.MeshStandardMaterial({ map: texture, roughness: 1, color: "#b9b9b2", envMapIntensity: 0.2 }),
        );
        mesh.receiveShadow = true;
        this.world.add(mesh);
      }
  }
  setRoads(roads) {
    const signature = roads.map((r) => r.id).join("|");
    if (signature === this.lastRoads) return;
    this.lastRoads = signature;
    this.guidance.offsetFor=laneOffsetFor(roads);
    disposeGroup(this.roadsGroup,this.shared);
    this.curbArcs=[];
    if(!roads.length)return;
    const junctions=roadJunctions(roads).map(j=>({...j,radius:Math.max(...j.arms.map(a=>a.width/2))+1}));
    const p = [],
      mark = [], centerWhite=[], centerYellow=[], contrast=[], studs=[],
      wear = [], shoulders = [];
    const addPolygon = (array, polygon, lift) => {
      for (const q of this.surface.drape(polygon, lift))
        array.push(q.x - this.base.x, q.height, q.y - this.base.y);
    };
    this.curbArcs=curbCorners(junctions,roadsideSpace(roads));
    for(const {j,at,a,b} of this.curbArcs){
      j.edgeRadius=Math.max(j.edgeRadius||0,distance(j,at(0)),distance(j,at(12)));
      for(let k=0;k<12;k++){
        addPolygon(p,[j,at(k),at(k+1)],.121);
        if([a,b].every(r=>r.width>=5&&r.tags.lane_markings!=='no'&&r.tags.highway!=='service'))
          addPolygon(mark,[at(k,-.22),at(k,-.12),at(k+1,-.12),at(k+1,-.22)],.165);
      }
    }
    const addQuad = (array, a, b, width, offset = 0, lift = 0.04) => {
      const dx = b.x - a.x,
        dz = b.y - a.y,
        len = Math.hypot(dx, dz);
      if (!len) return;
      // Do not carry edge/centre lines straight across a crossing road.
      if(array!==wear){
        const nearby=junctions.filter(j=>Math.min(a.x,b.x)-j.radius<=j.x&&Math.max(a.x,b.x)+j.radius>=j.x&&Math.min(a.y,b.y)-j.radius<=j.y&&Math.max(a.y,b.y)+j.radius>=j.y);
        if(nearby.length){
          for(let d=0;d<len;d+=1.5){
            const end=Math.min(d+1.5,len),middle=(d+end)/2/len;
            if(nearby.some(j=>Math.hypot(a.x+dx*middle-j.x,a.y+dz*middle-j.y)<(array===mark&&width===.10&&j.edgeRadius?j.edgeRadius-1:j.radius)))continue;
            const aa={x:a.x+dx*d/len,y:a.y+dz*d/len},bb={x:a.x+dx*end/len,y:a.y+dz*end/len};
            const polygon=stripPolygon(aa,bb,width).map(q=>({x:q.x+dz/len*offset,y:q.y-dx/len*offset}));
            addPolygon(array,polygon,lift+.1);
          }
          return;
        }
      }
      const nx = dz / len,
        nz = -dx / len;
      const points = [
        [-width / 2, 0],
        [width / 2, 0],
        [width / 2, 1],
        [-width / 2, 1],
      ].map(([side, t]) => ({
        x: a.x + dx * t + nx * (side + offset),
        y: a.y + dz * t + nz * (side + offset),
      }));
      addPolygon(array, points, lift + 0.1);
    };
    for (const r of roads) {
      const width = roadWidth(r.tags);
      for (const quad of ribbonSections(r.points, width + 0.6)) addPolygon(shoulders, quad, 0.075);
      for (const quad of ribbonSections(r.points, width)) addPolygon(p, quad, 0.12);
      // Worn asphalt follows bends and the same elevation lattice as the markings.
      if(width>=5.3 && r.tags.highway!=="service"){
        const lanes=Math.min(6,Math.max(1,parseInt(r.tags.lanes,10)||2));
        for(let i=0;i<lanes;i++)for(const wheel of [-.76,.76]){
          const offset=width*((i+.5)/lanes-.5)+wheel;
          for(const quad of ribbonSections(r.points,.43,offset))addPolygon(wear,quad,.131);
        }
      }
      const {center,separators}=laneLayout(r.tags,this.course?.country);
      let travelled=0;
      for (let i=1;i<r.points.length;i++){
        const a=r.points[i-1],b=r.points[i],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
        if(len<.001||r.tags.highway==="service")continue;
        const at=d=>({x:a.x+dx*d/len,y:a.y+dy*d/len});
        if(r.tags.lane_markings!=="no"&&width>=5)
          for(const side of [-1,1]){
            // A single dashed separator shared by the through road and ramp.
            if(r.id==='practice-acceleration'&&side===-1)continue;
            if(r.id==='e58-main'&&i===2&&side===1){
              for(const [from,to] of dashSpans(0,len,6,3))addQuad(mark,at(from),at(to),.18,width/2,.074);
            }else addQuad(mark,a,b,.10,side*(width/2-.17),.065);
          }
        for(const offset of separators)
          for(const [from,to] of dashSpans(travelled,len,8,3))
            addQuad(mark,at(from),at(to),.105,offset,.069);
        if(center){
          const spans=center.solid?[[0,len]]:dashSpans(travelled,len,10,6);
          for(const [from,to] of spans){
            const u=at(from),v=at(to);
            addQuad(contrast,u,v,center.double?.51:.29,center.offset,.072);
            for(const delta of center.double?[-.135,.135]:[0])
              addQuad(center.yellow?centerYellow:centerWhite,u,v,center.double?.14:.19,center.offset+delta,.087);
          }
          for(const [from,to] of dashSpans(travelled+2,len,10,.18)){
            addQuad(contrast,at(from),at(to),.26,center.offset,.09);
            addQuad(studs,at(from),at(to),.16,center.offset,.099);
          }
        }
        travelled+=len;
      }
    }
    for (const [data, material, scale] of [
      [shoulders, mat("#ffffff", 0.95, { map: this.textures.concrete }), 3],
      [p, mat("#ffffff", 0.93, { map: this.textures.asphalt }), 5],
      [wear, mat("#20252d",.82,{transparent:true,opacity:.083,depthWrite:false}),0],
      [mark, mat("#eeeae1",.88,{map:this.textures.paint}), 3],
      [contrast,mat("#343b40",.96),0],
      [centerWhite,mat("#ffffff",.76,{emissive:0x292827}),0],
      [centerYellow,mat("#ffb627",.78,{emissive:0x462000}),0],
      [studs,mat("#ffffed",.38,{emissive:0x757264}),0],
    ]) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(data, 3));
      geo.computeVertexNormals();
      if (scale) planarUV(geo, scale);
      const mesh = new THREE.Mesh(geo, material);
      mesh.receiveShadow = true;
      this.roadsGroup.add(mesh);
    }
  }
  setBuildings(features) {
    disposeGroup(this.buildingGroup,this.shared);
    if (this.course) {
      buildCourseBuildings(this,features,this.course.theme,this.courseRoads,this.course.nodes,this.course.style);
      return;
    }
    const roof = (this.roofMaterial ??= mat("#ffffff", 0.95, { map: this.textures.concrete }));
    const pick = (id) => {
      let n = 2166136261;
      for (const ch of String(id)) n = Math.imul(n ^ ch.charCodeAt(0), 16777619);
      return (n >>> 0) % this.facades.length;
    };
    // Thousands of real footprints: merge them into one mesh per facade
    // texture (roofs first, walls second) so a city block is a few draw calls.
    const buckets = this.facades.map(() => ({ roofs: [], walls: [] }));
    const seen = new Set();
    for (const f of features) {
      if (!f.tags.building || seen.has(f.id)) continue;
      seen.add(f.id);
      const levels = Number(f.tags["building:levels"]);
      // Massing heights inferred from mapped floor count are approximations;
      // source quality is documented in the data panel, not presented as CAD.
      const height = Math.min(f.height ?? (levels ? levels * 3.1 : 3.1), 200);
      let geometry;
      try {
        const shape = new THREE.Shape(
          f.points.map((p) => new THREE.Vector2(p.x - this.base.x, -(p.y - this.base.y))),
        );
        geometry = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
      } catch {
        continue;
      }
      geometry.rotateX(-Math.PI / 2);
      geometry.translate(0, this.elevation(f.center), 0);
      const g = geometry.index ? geometry.toNonIndexed() : geometry;
      const bucket = buckets[pick(f.id ?? f.center.x)];
      for (const group of g.groups.length ? g.groups : [{ start: 0, count: g.attributes.position.count, materialIndex: 1 }])
        (group.materialIndex === 0 ? bucket.roofs : bucket.walls).push({ g, start: group.start, count: group.count });
      if (f.tags.name?.includes("カンプー"))
        this.signBoard("SUNSET RESORT CANPHOU", f.center, height * 0.76, 0.0, this.buildingGroup);
    }
    buckets.forEach((bucket, i) => {
      const parts = [...bucket.roofs, ...bucket.walls];
      if (!parts.length) return;
      const total = parts.reduce((n, p) => n + p.count, 0);
      const position = new Float32Array(total * 3),
        normal = new Float32Array(total * 3),
        uv = new Float32Array(total * 2);
      let at = 0;
      for (const p of parts) {
        const a = p.g.attributes;
        position.set(a.position.array.subarray(p.start * 3, (p.start + p.count) * 3), at * 3);
        normal.set(a.normal.array.subarray(p.start * 3, (p.start + p.count) * 3), at * 3);
        uv.set(a.uv.array.subarray(p.start * 2, (p.start + p.count) * 2), at * 2);
        at += p.count;
      }
      const roofCount = bucket.roofs.reduce((n, p) => n + p.count, 0);
      const merged = new THREE.BufferGeometry();
      merged.setAttribute("position", new THREE.BufferAttribute(position, 3));
      merged.setAttribute("normal", new THREE.BufferAttribute(normal, 3));
      merged.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
      merged.addGroup(0, roofCount, 0);
      merged.addGroup(roofCount, total - roofCount, 1);
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(merged, [roof, this.facades[i]]);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.buildingGroup.add(mesh);
    });
    for (const bucket of buckets) for (const p of [...bucket.roofs, ...bucket.walls]) p.g.dispose();
    // Surface polygons are geographic map geometry, not invented parking lots.
    for (const f of features.filter((f) => f.tags.amenity === "parking")) {
      const positions = this.surface
        .drape(f.points, 0.025)
        .flatMap((p) => [p.x - this.base.x, p.height, p.y - this.base.y]);
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
      g.computeVertexNormals();
      const m = new THREE.Mesh(
        g,
        mat("#8a8b80", 0.98, { transparent: true, opacity: 0.14, depthWrite: false }),
      );
      m.receiveShadow = true;
      this.buildingGroup.add(m);
    }
  }
  signBoard(text, point, height, heading, parent = this.world) {
    const material = new THREE.MeshBasicMaterial({ map: labelTexture(text), side: THREE.DoubleSide });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(8, 1.8), material);
    m.position.copy(this.local(point, height));
    m.rotation.y = heading;
    parent.add(m);
  }
  paintGround(group, polygons, color, lift, opacity=1) {
    const positions=polygons.flatMap(polygon=>this.surface.drape(polygon,lift)
      .flatMap(p=>[p.x-this.base.x,p.height,p.y-this.base.y]));
    if(!positions.length)return;
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    group.add(new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,transparent:opacity<1,opacity,depthWrite:opacity===1,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})));
  }
  setManeuvers(route, steps, roads) {
    const paint=leftLanePaint(roads),arrows=paint.lines;
    this.turnGuides=maneuverGuides(route,steps,roads);
    const guideArrows=this.turnGuides.filter(g=>g.turn!==-1);
    for(const guide of [...paint.arrows,...guideArrows]){
      const {position:p,turn}=guide,f=forward(p.heading),r={x:Math.cos(p.heading),y:Math.sin(p.heading)};
      const at=([side,ahead])=>({x:p.x+r.x*side+f.x*ahead,y:p.y+r.y*side+f.y*ahead});
      const uturn=guide.modifier==='uturn';
      const path=uturn?[[.5,-2],[.5,1],[.35,1.5],[-.35,1.5],[-.5,1],[-.5,-.5]]:[[0,-2],[0,.3],[turn*.2,.8],[turn,.8]];
      for(let i=1;i<path.length;i++)arrows.push(stripPolygon(at(path[i-1]),at(path[i]),.2));
      const end=path.at(-1);
      arrows.push(uturn
        ? [at([end[0]-.48,end[1]+.65]),at([end[0]+.48,end[1]+.65]),at([end[0],end[1]-.25])]
        : [at([end[0]-turn*.65,end[1]-.48]),at([end[0]-turn*.65,end[1]+.48]),at([end[0]+turn*.25,end[1]])]);
    }
    this.paintGround(this.roadsGroup,arrows,'#f6f4df',.205);
  }
  setParking(bays) {
    disposeGroup(this.parkingGroup,this.shared);
    for (const [i, b] of bays.entries()) {
      const target = b.target ?? i === 1;
      this.paintGround(this.parkingGroup,[b.points],target?'#48db8a':'#bcc7ad',.23,target?.3:.04);
      const borders=b.points.map((p,i)=>stripPolygon(p,b.points[(i+1)%b.points.length],target?.18:.1));
      this.paintGround(this.parkingGroup,borders,target?'#beffbd':'#f0efdf',.25);
      if(target){
        const f=forward(b.heading),r={x:Math.cos(b.heading),y:Math.sin(b.heading)};
        const at=([x,y])=>({x:b.center.x+r.x*x+f.x*y,y:b.center.y+r.y*x+f.y*y});
        const letter=[[-.35,-.7],[-.35,.7],[.35,.7],[.35,.1],[-.35,.1]];
        this.paintGround(this.parkingGroup,letter.slice(1).map((p,i)=>stripPolygon(at(letter[i]),at(p),.18)),'#e5ffcf',.27);
        const marker=new THREE.Sprite(new THREE.SpriteMaterial({map:labelTexture('P  목표 주차','#d5ffca','#174735'),depthTest:true}));
        marker.position.copy(this.local({x:b.center.x+f.x*b.length/2,y:b.center.y+f.y*b.length/2},2.5));marker.scale.set(3.6,.9,1);
        this.parkingGroup.add(marker);
        box(this.parkingGroup,[.085,2.46,.085],this.local(at([0,b.length/2]),1.23).toArray(),mat('#51636b'));
      }
    }
  }
  setSignals(signals, roads) {
    disposeGroup(this.signalGroup,this.shared);
    this.signalObstacles=[];
    this.signalHeads = [];
    prepareSignalLayouts(signals, roads);
    const metal=mat("#747e7f",.4,{metalness:.5}),armMetal=mat('#747e7f',.4,{metalness:.5});
    const clear=roadsideSpace(roads);
    const country=this.course?.country||'JP',profile=countryProfile(country),appearance=signalAppearance(country,this.course?.id||this.course?.region),{vertical}=appearance;
    const lensPositions=signalLensPositions(country,this.course?.id||this.course?.region);
    metal.color.set(appearance.pole);
    const pedestrianIcons=[false,true].map(walking=>canvasTexture(96,112,c=>{
      c.fillStyle='#060d12';c.fillRect(0,0,96,112);
      c.fillStyle='#fff';c.beginPath();c.arc(walking?51:48,19,8,0,Math.PI*2);c.fill();
      c.strokeStyle='#fff';c.lineWidth=9;c.lineCap='round';c.lineJoin='round';
      const lines=walking?[[[49,35],[42,61]],[[47,37],[32,49],[19,47]],[[48,37],[62,48],[75,42]],[[42,61],[30,80],[17,94]],[[42,61],[59,75],[69,96]]]
        :[[[48,35],[48,64]],[[37,38],[34,63]],[[59,38],[62,63]],[[43,62],[41,96]],[[53,62],[55,96]]];
      for(const line of lines){c.beginPath();line.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();}
    }).texture);
    const stops=[],backings=[],crossings=[];
    for(const s of signals){
      s.country=country;
      const heads=[];
      for(const approach of s.approaches){
        const head=new THREE.Group();
        head.position.copy(this.local(approach.head,5.2));
        head.rotation.y=-approach.heading;
        box(head,vertical?[.48,1.35,.30]:[1.35,.48,.30],[0,0,0],mat(appearance.housing));
        if(appearance.backboard){
          const bw=s.profile==='arrow'?1.12:.59,bx=s.profile==='arrow'?.255:0;
          box(head,[bw,1.53,.045],[bx,0,-.18],mat('#e3e4d9'));
          box(head,[bw-.035,1.495,.05],[bx,0,-.152],mat('#10161a'));
        }
        const bulbs=[];
        for(const [i,color]of ["#32965b","#b59432","#933c39"].entries()){
          const bulb=new THREE.Mesh(new THREE.CircleGeometry(.16,24),new THREE.MeshBasicMaterial({color}));
          const [x,y]=lensPositions[i];bulb.position.set(x,y,.16);head.add(bulb);bulbs.push(bulb);
          // Sun visors leave the lenses visible to an approaching driver.
          const hood=new THREE.Mesh(new THREE.CylinderGeometry(.19,.19,.25,16,1,true,0,Math.PI),mat(appearance.housing,.7,{side:THREE.DoubleSide}));
          hood.rotation.x=Math.PI/2;hood.position.set(x,y,.25);head.add(hood);
        }
        let arrow;const turnArrows=[];
        if(s.profile==='arrow'){
          const texture=canvasTexture(128,128,c=>{
            c.fillStyle='#080f12';c.fillRect(0,0,128,128);c.strokeStyle='#fff';c.lineWidth=12;c.lineCap='square';
            c.beginPath();c.moveTo(25,64);c.lineTo(98,64);c.moveTo(69,35);c.lineTo(98,64);c.lineTo(69,93);c.stroke();
          }).texture;
          for(const [color,ay]of appearance.threeArrows?[['green',-.43],['yellow',0],['red',.43]]:[['green',vertical?-.99:-.49]]){
            const ax=appearance.threeArrows?.50:vertical?0:.43;
            box(head,[.47,.47,.30],[ax,ay,0],mat(appearance.housing));
            const lamp=new THREE.Mesh(new THREE.CircleGeometry(.16,24),new THREE.MeshBasicMaterial({map:texture,color:'#17241f',toneMapped:false}));
            lamp.position.set(ax,ay,.16);head.add(lamp);turnArrows.push({lamp,color});
            box(head,[.35,.025,.18],[ax,ay+.20,.22],mat('#222b2c'));
            if(color==='green')arrow=lamp;
          }
        }
        const pedestrians=[];
        if(s.profile!=='flash')for(const mount of pedestrianSignalMounts(approach,clear)){
          this.signalObstacles.push({...mount,radius:.08});
          const unit=new THREE.Group();unit.position.copy(this.local(mount,3));unit.rotation.y=mount.rotation;
          box(unit,[.44,.91,.24],[0,0,0],mat('#1b2529'));
          const lamps=pedestrianIcons.map((texture,i)=>{
            const lamp=new THREE.Mesh(new THREE.PlaneGeometry(.34,.39),new THREE.MeshBasicMaterial({map:texture,toneMapped:false}));
            lamp.position.set(0,i?-.22:.22,.125);unit.add(lamp);
            box(unit,[.42,.025,.18],[0,(i?-.22:.22)+.22,.18],metal);return lamp;
          });
          cylinderBetween(this.signalGroup,this.local(mount).toArray(),this.local(mount,3.15).toArray(),.055,metal);
          this.signalGroup.add(unit);pedestrians.push(lamps);
        }
        // Pedestrian unit belongs on the roadside support, not in the lane.
        if(approach.pole){
          this.signalObstacles.push({...approach.pole,radius:.11});
          const foot=this.local(approach.pole),top=this.local(approach.pole,5.6),end=this.local(approach.head,5.6);
          cylinderBetween(this.signalGroup,foot.toArray(),top.toArray(),.09,metal);
          cylinderBetween(this.signalGroup,top.toArray(),end.toArray(),.065,armMetal);
          cylinderBetween(this.signalGroup,end.toArray(),this.local(approach.head,5.2).toArray(),.05,armMetal);
          if(country!=='JP'){
            // Roadside repeater shares lamp materials with the overhead head.
            const repeater=head.clone();repeater.position.copy(this.local(approach.pole,3.2));repeater.scale.setScalar(.8);this.signalGroup.add(repeater);
          }
        }
        this.signalGroup.add(head);
        heads.push({position:head.position,bulbs,arrow,turnArrows,pedestrians,heading:approach.heading});
        const markings=approachMarkings(approach,profile.crossing);stops.push(markings.stop);backings.push(markings.backing);crossings.push(...markings.crossing);
      }
      this.signalHeads.push({signal:s,heads});
    }
    this.paintGround(this.signalGroup,backings,'#283136',.205);
    this.paintGround(this.signalGroup,stops,'#fffdec',.22);
    this.paintGround(this.signalGroup,crossings,'#f8f5e6',.21);
  }
  setCar(car) {
    if (this.lastCar === car.id&&this.car?.finish===car.finish&&!!this.car?.racing===!!car.racing) return;
    this.lastCar = car.id;
    this.car = car;
    disposeGroup(this.interior,this.shared);
    for (const m of this.mirrors) m.target.dispose();
    this.mirrors = [];
    for(const mirror of this.overlayMirrors||[])mirror.label.remove();
    this.frame=0;
    this.overlayMirrors = [];
    this.meter.texture.dispose();
    this.meter = canvasTexture(car.id === "prius" ? 640 : 768, 256);
    const cockpit = buildCockpit({
      parent: this.interior,
      car,
      navTexture: this.nav.texture,
      meterTexture: this.meter.texture,
    });
    this.steeringWheel = cockpit.wheel;
    this.navigation = cockpit.navigation;
    this.navigationAnchor = cockpit.navigationAnchor;
    this.cockpitLayout = cockpit.layout;
    for (const mount of cockpit.mirrors) {
      // Side mirrors: convex glass, about 42° wide. Cabin mirror: about 44°.
      const target = new THREE.WebGLRenderTarget(512, mount.side ? 288 : 160, {
          generateMipmaps: true,
          minFilter: THREE.LinearMipmapLinearFilter,
          samples: 2,
        }),
        camera = new THREE.PerspectiveCamera(mount.side ? 24 : 15, 512 / (mount.side ? 288 : 160), 0.08, 1500);
      mount.plane.material.map = target.texture;
      this.mirrors.push({ ...mount, target, camera });
    }
    this.scene.remove(this.externalCar);
    disposeCarModel(this.externalCar);
    // Your own car, seen on the title screen and in the door mirrors.
    this.externalCar = makeCarModel(car.id,car.finish,car.racing);
    this.scene.add(this.externalCar);
  }
  setRoadRules(records, roads, focus = this.base) {
    const signature =
      this.course?.id+":"+records.length + ":" + roads.length + ":" + Math.floor(focus.x / 500) + ":" + Math.floor(focus.y / 500);
    if (this.ruleSignature === signature) return;
    this.ruleSignature = signature;
    disposeGroup(this.ruleGroup,this.shared);
    const clear=roadsideSpace(roads);
    if(this.course?.route)for(const sign of planSigns(this.course,roads)){
      const g=new THREE.Group();g.position.copy(this.local(sign));g.rotation.y=-sign.heading;
      this.ruleGroup.add(g);
      const round=sign.kind==='speed';
      const board=canvasTexture(round?256:768,256,(c,w,h)=>{
        c.textAlign='center';c.textBaseline='middle';
        if(round){
          c.fillStyle='#fff';c.beginPath();c.arc(128,128,125,0,Math.PI*2);c.fill();
          c.lineWidth=22;c.strokeStyle='#e21f27';c.beginPath();c.arc(128,128,111,0,Math.PI*2);c.stroke();
          c.fillStyle=this.course.country==='JP'?'#16377b':'#101215';c.font='900 132px Arial';
          c.fillText(sign.limit,128,136,182);
        }else{
          c.fillStyle=sign.green?'#006544':'#084da2';c.fillRect(0,0,w,h);
          c.strokeStyle='#fff';c.lineWidth=9;c.strokeRect(10,10,w-20,h-20);
          c.fillStyle='#fff';c.font='bold 152px Arial';c.fillText(sign.arrow,104,123);
          c.font='bold 90px sans-serif';c.fillText(sign.text,467,128,525);
        }
      });
      const top=round?2.55:3.45;
      cylinderBetween(g,[0,0,0],[0,top,0],.047,mat('#adbabd',.45));
      const face=new THREE.Mesh(new THREE.PlaneGeometry(round?1.08:3.24,1.08),
        new THREE.MeshBasicMaterial({map:board.texture,alphaTest:.25,toneMapped:false}));
      face.position.set(0,top,.063);g.add(face);
    }
    for (const rule of records) {
      if (Math.hypot(rule.x - focus.x, rule.y - focus.y) > 2100) continue;
      let best = { distance: Infinity, heading: 0 };
      for (const road of roads)
        for (let i = 1; i < road.points.length; i++) {
          const match = nearestOnSegment(rule, road.points[i - 1], road.points[i]);
          if (match.distance < best.distance)
            best = { ...match, heading: headingBetween(road.points[i - 1], road.points[i]), road };
        }
      if (best.distance > 16) continue;
      const r={x:Math.cos(best.heading),y:Math.sin(best.heading)},f=forward(best.heading),side=rule.tags.highway==='speed_camera'?1:-1;
      let support;
      for(const extra of [0,3,6,10,16])for(const along of [0,-6,6,-12,12]){
        const p={x:best.point.x+r.x*side*(roadWidth(best.road.tags)/2+1.2+extra)+f.x*along,y:best.point.y+r.y*side*(roadWidth(best.road.tags)/2+1.2+extra)+f.y*along};
        if(!support&&clear(p,.9))support=p;
      }
      if(!support)continue;
      const legacyOffset=side>0?3.8:-3.7;
      const group = new THREE.Group();
      group.position.copy(this.local({x:support.x-r.x*legacyOffset,y:support.y-r.y*legacyOffset}));
      group.rotation.y = -best.heading;
      this.ruleGroup.add(group);
      const pole = mat("#9aaba9", 0.5, { metalness: 0.35 });
      if (rule.tags.highway === "speed_camera") {
        cylinderBetween(group, [3.8, 0, 0], [3.8, 3.6, 0], 0.06, pole);
        roundedBox(group, [0.5, 0.36, 0.35], [3.8, 3.3, 0], mat("#d6dcd8"), 0.025);
        for (const x of [3.67, 3.92]) {
          const lens = new THREE.Mesh(
            new THREE.CircleGeometry(0.065, 20),
            mat("#112a36", 0.15, { metalness: 0.65 }),
          );
          lens.position.set(x, 3.3, 0.183);
          group.add(lens);
        }
      } else {
        cylinderBetween(group, [-3.7, 0, 0], [-3.7, 2.5, 0], 0.035, pole);
        const tex = canvasTexture(256, 256, (c, w, h) => {
          const profile=countryProfile(this.course?.country);
          c.fillStyle = "#ba3838";
          c.beginPath();
          if(profile.stopShape==='octagon'){
            for(let i=0;i<8;i++){const a=(i+.5)*Math.PI/4,x=w/2+Math.cos(a)*w*.45,y=h/2+Math.sin(a)*h*.45;i?c.lineTo(x,y):c.moveTo(x,y);}
          }else{
            c.moveTo(w * 0.5, h * 0.91);c.lineTo(w * 0.05, h * 0.1);c.lineTo(w * 0.95, h * 0.1);
          }
          c.closePath();
          c.fill();
          c.strokeStyle = "#fff";
          c.lineWidth = 9;
          c.stroke();
          c.fillStyle = "#fff";
          c.font = "bold 38px sans-serif";
          c.textAlign = "center";
          c.fillText(profile.stopText, w / 2, h * (profile.stopShape==='octagon'?.56:.43));
        });
        const sign = new THREE.Mesh(
          new THREE.PlaneGeometry(0.65, 0.65),
          new THREE.MeshBasicMaterial({ map: tex.texture, transparent: true, side: THREE.DoubleSide }),
        );
        sign.position.set(-3.7, 2.35, 0.01);
        group.add(sign);
      }
    }
  }
  createMirror(side, eye) {
    const target = new THREE.WebGLRenderTarget(384, 224);
    const camera = new THREE.PerspectiveCamera(52, 384 / 224, 0.1, 1000);
    const frame = box(
      this.interior,
      [0.28, 0.17, 0.065],
      [side * (this.car.width / 2 + 0.06), eye - 0.23, -1.08],
      mat("#20282b", 0.4),
    );
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.25, 0.14),
      new THREE.MeshBasicMaterial({ map: target.texture, side: THREE.DoubleSide }),
    );
    plane.position.set(frame.position.x, frame.position.y, frame.position.z + 0.036);
    plane.scale.x = -1;
    this.interior.add(plane);
    this.mirrors.push({ target, camera, plane, side });
  }
  // Mirror insets drawn over the cockpit view. Portrait phones show both door
  // mirrors; landscape shows only the passenger-side (left) mirror, which a
  // right-hand-drive driver sees about 50° to the left, outside a normal
  // monitor's frame. It hides while the player glances toward it with Q.
  drawMirrorInsets(width, height, portrait) {
    if (this.overlayMirrors.length !== 2) {
      disposeGroup(this.mirrorOverlay,this.shared);
      for(const mirror of this.overlayMirrors)mirror.label.remove();
      this.overlayMirrors = [];
      for (const side of [-1, 1]) {
        const group = new THREE.Group(),
          bg = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: "#0e1b20" }));
        group.add(bg);
        const mirror = this.mirrors.find((m) => m.side === side),
          plane = new THREE.Mesh(
            new THREE.PlaneGeometry(1, 1),
            new THREE.MeshBasicMaterial({ map: mirror.target.texture }),
          );
        plane.position.z = 0.01;
        group.add(plane);
        // Native text stays sharp even when WebGL runs below screen resolution.
        const label=document.createElement('span');
        label.className='mirror-caption';
        label.textContent=t(side<0?'왼쪽 미러':'오른쪽 미러');
        label.style.cssText='position:fixed;z-index:1;pointer-events:none;white-space:nowrap;text-align:center;font:700 13px/21px system-ui,sans-serif;letter-spacing:0;color:white;background:#091721;box-sizing:border-box';
        label.hidden=true;
        this.renderer.domElement.after(label);
        this.mirrorOverlay.add(group);
        this.overlayMirrors.push({ side, group, bg, plane, label });
      }
    }
    Object.assign(this.overlayCamera, { left: -width / 2, right: width / 2, top: height / 2, bottom: -height / 2 });
    this.overlayCamera.updateProjectionMatrix();
    const mw = portrait ? Math.min(190, width * 0.28) : Math.min(200, width * 0.145),
      mh = mw * 0.56,
      top = portrait ? Math.min(224, height * 0.31) : width<=700 ? Math.max(64,Math.min(112,height-188-mh)) : height < 600 ? Math.max(112, height * 0.31) : Math.max(135, height * 0.34 - mh / 2),
      glancingLeft = (this.headYaw ?? 0) > 0.4;
    let shown = 0;
    for (const m of this.overlayMirrors) {
      m.group.visible = portrait || this.debugInsets || (m.side < 0 && !glancingLeft);
      if(m.label.hidden===m.group.visible)m.label.hidden=!m.group.visible;
      if (!m.group.visible) continue;
      shown++;
      m.group.position.set(m.side * (width / 2 - mw / 2 - 14), height / 2 - top - mh / 2, 0);
      m.bg.scale.set(mw + 6, mh + 24, 1);
      // Mirror textures are already mirrored by the camera flip below.
      m.plane.scale.set(-mw, mh, 1);
      const layout=width+'x'+height;
      if(m.layout!==layout){
        m.layout=layout;
        m.label.style.left=(m.side<0?11:width-Math.round(mw)-17)+'px';
        m.label.style.top=Math.round(top-21)+'px';
        m.label.style.width=Math.round(mw+6)+'px';
        m.label.style.fontSize=(mw<105?11:13)+'px';
      }
    }
    if (!shown) return;
    this.renderer.autoClear = false;
    try{
      this.renderer.clearDepth();
      this.renderer.render(this.mirrorOverlay,this.overlayCamera);
    }finally{this.renderer.autoClear=true;}
  }
  updateDisplays({ speed, gear, engine, raceStatus, steer, navInfo, drawNavigation, parkingBrake, signal, time, blinker, blinkerLit }) {
    this.steeringWheel.rotation.z = -steer * 12;
    const blinkState = blinker && blinkerLit ? blinker : 0;
    // Real time, so the screen still updates while the game waits for roads.
    const now = performance.now() / 1000;
    if (now - this.lastNav < 0.1 && blinkState === this.lastBlink) return;
    this.lastNav = now;
    this.lastBlink = blinkState;
    const c = this.nav.context,
      w = this.nav.canvas.width,
      h = this.nav.canvas.height;
    const targetScale=navigationScale(h,speed,navInfo);
    // Ease into a close view; pull back immediately when necessary to keep
    // the next junction visible instead of hiding it behind the turn banner.
    const mapScale=this.mapScale==null?targetScale:Math.min(targetScale,this.mapScale+(targetScale-this.mapScale)*.32);
    this.mapScale = mapScale;
    if(raceStatus)drawSprintMap(c,w,h,raceStatus);
    else {drawNavigation(c,w,h,mapScale);drawNavOverlay(c,w,h,navInfo)}
    this.nav.texture.needsUpdate = true;
    const m = this.meter.context,
      mw = this.meter.canvas.width,
      mh = this.meter.canvas.height,
      tall = this.car.id !== "prius";
    m.fillStyle = "#08121b";
    m.fillRect(0, 0, mw, mh);
    const arrows = () => {
      for (const side of [-1, 1]) {
        const x = mw / 2 + side * mw * 0.46,
          y = mh * 0.2,
          r = mh * 0.09;
        m.beginPath();
        m.moveTo(x + side * r, y);
        m.lineTo(x - side * r * 0.4, y - r);
        m.lineTo(x - side * r * 0.4, y + r);
        m.closePath();
        m.fillStyle = blinkState === side ? "#45f27e" : "#1b2f29";
        m.fill();
      }
    };

    const rpm=Math.round(engine?.rpm||0);
    const shift=parkingBrake?'P':gear<0?'R':engine?.stepped?'D'+(engine.index+1):'D';
    if (!tall) {
      m.textAlign = "center";
      m.fillStyle="#f2faff";
      m.font="bold 128px Segoe UI";
      m.fillText(Math.round(speed*3.6),mw/2,153);
      m.font="28px Segoe UI";
      m.fillText("km/h",mw/2,189);
      m.fillStyle="#94ebd7";
      m.font="bold 54px Segoe UI";
      m.fillText(shift,84,143);
      m.font="24px Segoe UI";
      m.fillText(rpm+" RPM",526,135);
      m.fillStyle="#214055";
      m.fillRect(78,211,484,9);
      m.fillStyle="#4cddcd";
      m.fillRect(78,211,Math.min(484,rpm/6500*484),9);
      arrows();
      this.meter.texture.needsUpdate = true;
      return;
    }
    const gauge = (x, y, r, color) => {
      m.beginPath();
      m.arc(x, y, r, Math.PI * 0.75, Math.PI * 2.25);
      m.strokeStyle = color;
      m.lineWidth = 3;
      m.stroke();
      m.beginPath();
      m.arc(x, y, r - 7, Math.PI * 0.75, Math.PI * 2.25);
      m.strokeStyle = "#36607866";
      m.lineWidth = 8;
      m.stroke();
      for (let i = 0; i < 13; i++) {
        const a = Math.PI * 0.75 + (i / 12) * Math.PI * 1.5;
        m.beginPath();
        m.moveTo(x + Math.cos(a) * (r - 11), y + Math.sin(a) * (r - 11));
        m.lineTo(x + Math.cos(a) * (r - 20), y + Math.sin(a) * (r - 20));
        m.strokeStyle = "#c7dfec";
        m.lineWidth = 1.5;
        m.stroke();
      }
    };
    if (tall) {
      gauge(mw * 0.21, mh * 0.56, 89, this.car.id==="i30"?"#ee5456":this.car.id==="trail"?"#dadde4":"#55afe3");
      gauge(mw * 0.79, mh * 0.56, 89, this.car.id==="i30"?"#ee5456":this.car.id==="trail"?"#dadde4":"#55afe3");
      m.textAlign = "center";
      m.font = "16px Segoe UI";
      m.fillStyle = "#83aec5";
      m.fillText("RPM",mw*.21,mh*.49);
      m.font="bold 32px Segoe UI";m.fillStyle="#ffffff";m.fillText(rpm,mw*.21,mh*.63);
      m.strokeStyle=rpm>5000?"#ff6739":"#48eac8";m.lineWidth=8;
      m.beginPath();m.arc(mw*.21,mh*.56,82,Math.PI*.75,Math.PI*(.75+1.5*rpm/6500));m.stroke();
      m.font="16px Segoe UI";
      m.fillText("km/h", mw * 0.79, mh * 0.6);
    } else gauge(mw * 0.54, mh * 0.6, 91, "#6bb8a2");
    m.textAlign = "center";
    m.fillStyle = "#eff8fb";
    m.font = `${tall ? "78" : "82"}px Segoe UI`;
    m.fillText(Math.round(speed * 3.6), mw * (tall ? 0.5 : 0.54), mh * 0.62);
    m.font = "19px Segoe UI";
    m.fillStyle = "#b3c6cd";
    m.fillText("km/h", mw * (tall ? 0.5 : 0.54), mh * 0.77);
    m.fillStyle = "#a3dfbc";
    m.font = "32px Segoe UI";
    m.fillText(
      shift,
      mw * (tall ? 0.5 : 0.18),
      mh * (tall ? 0.25 : 0.58),
    );
    m.font = "15px Malgun Gothic";
    m.fillText(t("주행 준비"), mw * 0.18, mh * 0.87);
    m.fillStyle = "#84a6b9";
    m.font = "15px Malgun Gothic";
    m.fillText(t("경제 운전"), mw * 0.8, mh * 0.88);
    m.fillStyle = "#5caea4";
    m.fillRect(mw * 0.66, mh * 0.14, mw * 0.22, 3);
    arrows();
    this.meter.texture.needsUpdate = true;
  }
  syncWheels(state) {
    this.travel.beginFrame();
    const driven=this.travel.sample('player',{...state.position,heading:state.heading},state.time);
    for(const wheel of this.externalCar.userData.wheels||[]){
      wheel.rotation.set(-driven/wheel.position.y,wheel.position.z<0?-(state.steer||0):0,0,'YXZ');
    }
  }
  syncTraffic(cars, time, eye) {
    const trails=this.padTrails;
    if(trails)trails.count=0;
    // Batch each shared body part so dense traffic also works on small screens.
    const matrix = new THREE.Matrix4(),
      rotation = new THREE.Quaternion(),
      scale = new THREE.Vector3(1, 1, 1),
      color = new THREE.Color();
    for (const kind of Object.keys(fleet)) {
      const group=cars.filter(c=>(c.model||c.kind)===kind);
      if(!group.length&&!this.trafficBatches.has(kind))continue;
      let parts = this.trafficBatches.get(kind);
      if (!parts) {
        const template = this.course?.race
          ? makeRaceBody(kind)
          : makeTrafficCar(kind,"#ffffff",!this.course?.country||this.course.country==="JP");
        const [length,width]=fleet[kind];
        if(this.course?.race){
          const [,,height,belt,,roofEnd]=fleet[kind];
          template.add(gridPlates(length),raceAero(kind,width,length,height,belt,length*roofEnd));
        }
        const shade=new THREE.Mesh(new THREE.PlaneGeometry(width*1.46,length*1.19),
          new THREE.MeshBasicMaterial({map:this.contact,transparent:true,depthWrite:false,opacity:.8}));
        shade.rotation.x=-Math.PI/2;shade.position.y=.024;template.add(shade);
        template.updateMatrixWorld(true);
        parts = [];
        template.traverse((part) => {
          if (!part.isMesh) return;
          const brake = template.userData.lamps.includes(part.material),
            material = brake ? new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped:false }) : part.material.clone();
          const mesh = new THREE.InstancedMesh(part.geometry, material, 128);
          const plates=part.name==='race-plates';
          const indicator=part.material===template.userData.indicator;
          if(indicator){
            // Reflect the curved right lens for left turns without moving
            // it off the bumper or reflecting the entire instance matrix.
            mesh.geometry.setAttribute('turnSide',new THREE.InstancedBufferAttribute(new Float32Array(mesh.instanceMatrix.count),1));
            material.side=THREE.DoubleSide;
            material.onBeforeCompile=shader=>{
              shader.vertexShader='attribute float turnSide;\n'+shader.vertexShader.replace(
                '#include <begin_vertex>','#include <begin_vertex>\ntransformed.x *= turnSide;');
            };
          }
          if(this.course?.race && (plates||part.material===template.userData.body)){
            mesh.geometry.setAttribute('klNumber',new THREE.InstancedBufferAttribute(new Float32Array(mesh.instanceMatrix.count),1));
            racePaint(material,true,plates,.545,kind,this.course.race.def?.id==='neon');
          }
          const glazing=part.material===template.userData.glass;
          if(glazing||part.material===template.userData.body)vehicleReflections(material,glazing);
          mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
          mesh.castShadow = part!==shade;
          mesh.receiveShadow = part!==shade;
          mesh.frustumCulled = false;
          this.trafficGroup.add(mesh);
          // A nearby hatchback must not promote a whole queue to full detail.
          // Share the buffers but draw a separate index range for distant cars.
          let farMesh;
          const near=part.geometry.userData.nearCount;
          if(!this.course?.race&&near&&!indicator&&!brake){
            const coarse=new THREE.BufferGeometry();
            for(const [key,attr] of Object.entries(part.geometry.attributes))
              coarse.setAttribute(key,attr);
            coarse.setIndex(part.geometry.index);
            coarse.setDrawRange(near,coarse.index.count-near);
            farMesh=new THREE.InstancedMesh(coarse,material,128);
            farMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
            farMesh.frustumCulled=false;
            this.trafficGroup.add(farMesh);
          }
          parts.push({
            mesh,farMesh,
            local: part.matrixWorld.clone(),
            aero: part.name==="race-aero",
            radius: part.userData.rollingRadius,
            indicator,
            paint: part.material === template.userData.body,
            brake,
          });
        });
        this.trafficBatches.set(kind, parts);
      }
      const detailRange=[18,36,65][this.quality??1];
      const far=group.map(car=>eye&&(car.x-eye.x)**2+(car.y-eye.y)**2>detailRange**2);
      const distant=this.course?.race&&far.every(Boolean);
      const travel=group.map(car=>car.parked?0:this.travel.sample(car.id,car,time));
      const spin=new THREE.Matrix4();
      const poses=group.map(car=>{
        const pose=this.course?.race?.deckPose&&Number.isFinite(car.progress)?this.course.race.deckPose(car.progress,car.lane,car.heading):surfacePose(this.surface?.profile||this.elevation,car,car.heading,car.length*.65,car.width*.85);
        const position=new THREE.Vector3(car.x-this.base.x,pose.height+(car.lift||0)+(car.parked?.14:.12),car.y-this.base.y);
        rotation.setFromEuler(new THREE.Euler(car.airPitch??pose.pitch,-car.heading,this.course?.race?pose.roll:0,"YXZ"));
        return new THREE.Matrix4().compose(position,rotation,scale);
      });
      if(trails)group.forEach((car,i)=>{
        if(!car.padBoost||car.braking||car.oncoming||car.parked||car.speed<2)return;
        const fade=Math.min(1,car.padBoost*4,(sprintBoost.padSeconds-car.padBoost)*8);
        for(const side of [-1,1]){
          spin.makeScale(fade,1,fade*Math.min(2.6,car.speed*.08));
          spin.setPosition(side*car.width*.34,.22,car.length*.5-.14);
          trails.setMatrixAt(trails.count++,matrix.multiplyMatrices(poses[i],spin));
        }
      });
      for (const part of parts) {
        const geo=part.mesh.geometry,near=geo.userData.nearCount;
        if(near)geo.setDrawRange(distant?near:0,distant?geo.index.count-near:near);
        const numbers=geo.getAttribute('klNumber');
        part.mesh.count=0;
        if(part.farMesh)part.farMesh.count=0;
        for (let i = 0; i < group.length; i++) {
          if(part.indicator&&(!group[i].indicator||Math.floor(time*2.8)%2))continue;
          const car=group[i],racer=!car.oncoming&&!car.parked&&Number.isInteger(car.id);
          if(part.aero&&!racer)continue;
          const mesh=part.farMesh&&far[i]?part.farMesh:part.mesh;
          const slot=mesh.count++;
          matrix.multiplyMatrices(poses[i],part.local);
          if(part.radius)matrix.multiply(spin.makeRotationX(-travel[i]/part.radius));
          if(part.indicator)geo.attributes.turnSide.setX(slot,Math.sign(car.indicator));
          mesh.setMatrixAt(slot,matrix);
          if(numbers)numbers.setX(slot,racer?car.id+1:0);
          if (part.paint || part.brake) {
            const tailLight=this.course?.race?"#bf1621":"#521014";
            color.set(part.brake ? (car.braking ? "#ff3b22" : tailLight) : car.color);
            mesh.setColorAt(slot, color);
          }
        }
        if(numbers)numbers.needsUpdate=true;
        if(part.indicator&&part.mesh.count)geo.attributes.turnSide.needsUpdate=true;
        for(const mesh of [part.mesh,part.farMesh]){
          if(!mesh?.count)continue;
          mesh.instanceMatrix.needsUpdate=true;
          if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
        }
      }
    }
    if(trails?.count)trails.instanceMatrix.needsUpdate=true;
    for (const item of this.signalHeads) {
      for (const head of item.heads) {
        const phase=signalPhase(item.signal,head.heading,time),flashing=phase.startsWith('flash'),
          which=flashing?(Math.floor(time*2)%2===0?(phase==='flash-red'?2:1):-1):{green:0,yellow:1,red:2}[phase];
        const turnPhase=signalTurnPhase(item.signal,head.heading,time);
        for(const a of head.turnArrows)a.lamp.material.color.set(a.color===turnPhase?{green:'#55ffc2',yellow:'#ffcb48',red:'#ff493b'}[a.color]:'#17241f');
        const walk=pedestrianGreen({signal:item.signal,heading:head.heading},time);
        for(const lamps of head.pedestrians){
          lamps[0].material.color.set(walk?'#241519':'#ff565b');
          lamps[1].material.color.set(walk?'#72ffb4':'#0e2921');
        }
        head.bulbs.forEach((bulb, i) =>
          bulb.material.color.set(
            i === which ? ["#52ffc4", "#ffcb48", "#ff493b"][i] : ["#164c3a", "#55441d", "#4d2427"][i],
          ),
        );
      }
    }
  }
  updateReverseGuides(state) {
    this.reverseGuidesGroup.clear();
    const dynamic = reverseGuides(
        { ...state.position, heading: state.heading, steer: state.steer },
        this.car,
        4,
      ),
      fixed = reverseGuides({ ...state.position, heading: state.heading, steer: 0 }, this.car, 4);
    const buffers = { blue: [], yellow: [], red: [] };
    const ribbon = (a, b, color, width = 0.03) => {
      const av = this.local(a, 0.09),
        bv = this.local(b, 0.09),
        dx = bv.x - av.x,
        dz = bv.z - av.z,
        len = Math.hypot(dx, dz) || 1,
        nx = ((dz / len) * width) / 2,
        nz = ((-dx / len) * width) / 2;
      const points = [
          [av.x + nx, av.y, av.z + nz],
          [bv.x + nx, bv.y, bv.z + nz],
          [bv.x - nx, bv.y, bv.z - nz],
          [av.x - nx, av.y, av.z - nz],
        ],
        positions = [];
      for (const i of [0, 1, 2, 0, 2, 3]) positions.push(...points[i]);
      buffers[color].push(...positions);
    };
    for (let i = 6; i < fixed.length; i++)
      for (const side of ["left", "right"]) ribbon(fixed[i - 1][side], fixed[i][side], "blue");
    for (let i = 6; i < dynamic.length; i++)
      for (const side of ["left", "right"]) ribbon(dynamic[i - 1][side], dynamic[i][side], "yellow");
    for (const [i, color] of [
      [5, "red"],
      [10, "yellow"],
    ])
      ribbon(dynamic[i].left, dynamic[i].right, color, 0.045);
    ribbon(fixed[5].left, fixed[5].right, "blue", 0.022);
    for (const [color, positions] of Object.entries(buffers)) {
      this.guideMeshes??={};
      let mesh=this.guideMeshes[color];
      if(!mesh){
        mesh=this.guideMeshes[color]=new THREE.Mesh(new THREE.BufferGeometry(),this.guideMaterials[color]);
        mesh.frustumCulled=false;
      }
      const attribute=mesh.geometry.getAttribute("position");
      if(attribute&&attribute.array.length===positions.length){
        attribute.array.set(positions);
        attribute.needsUpdate=true;
      }else{
        mesh.geometry.dispose();
        mesh.geometry.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
      }
      mesh.layers.set(31);
      mesh.renderOrder = 50;
      this.reverseGuidesGroup.add(mesh);
    }
  }
  restoreGraphics(){
    this.renderer.resetState();
    this.renderer.setRenderTarget(null);
    this.renderer.autoClear=true;
    this.interior.visible=true;
    this.reverseGuidesGroup.visible=false;
    this.guidance.hide();
    this.frame=0;
    this.lastNav=-Infinity;
    this.width=this.height=0;
    if(this.menuStage?.studioEnvironment){
      this.menuStage.studioEnvironment.dispose();
      this.menuStage.studioEnvironment=null;
    }
    this.setQuality(0);
  }
  render(state) {
    const lost=this.renderer.getContext().isContextLost();
    if(lost||state.intro||state.rear||state.navZoom)
      for(const m of this.overlayMirrors)if(!m.label.hidden)m.label.hidden=true;
    if(!innerWidth||!innerHeight||lost)return;
    this.ripples.offset.x=(state.time||0)*.00023;

    const w = innerWidth,
      h = innerHeight;
    const studio=state.finishCamera==null&&state.intro&&(state.menuStep===0||(state.menuStep===2&&state.garageView!=='interior'));
    if (this.width !== w || this.height !== h || this.studio!==studio) {
      this.studio=studio;
      this.width = w;
      this.height = h;
      this.renderer.setPixelRatio(renderRatio(studio&&this.quality===1?2:this.quality,w,h,devicePixelRatio));
      this.renderer.setSize(w, h);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.introCamera.aspect = w / h;
      this.introCamera.updateProjectionMatrix();
    }
    if (this.surface) this.setTerrain(state.position);
    if (state.tolls) updateTollObjects(this,state.tolls);
    this.syncWheels(state);
    if(this.cloudSections)for(const part of this.cloudSections){
      const {center,radius}=part.boundingSphere;
      part.visible=Math.hypot(state.position.x-this.base.x-center.x,state.position.y-this.base.y-center.z)<radius+820;
    }
    this.syncTraffic([...(state.traffic||[]),...(this.parkedCars||[])], state.time,state.position);
    this.peopleModels?.update(this.encounters?[...this.encounters.people,...this.encounters.officers,...this.encounters.strollers]:[],this,state.time,state.position);
    if(studio){
      this.menuStage??=new MenuStage(this.scene.environment);
      this.menuStage.render(this.renderer,this.car,state.time,w,h,{title:state.menuStep===0,yaw:state.menuStep===2?state.garageYaw:undefined,room:state.menuStep===2});return;
    }
    if(state.intro&&state.menuStep===2&&state.garageView==='interior')
      state={...state,intro:false,speed:0,gear:1,steer:0,parkingBrake:true};
    if(state.finishCamera!=null){
      const t=state.finishCamera;
      this.interior.visible=false;this.externalCar.visible=true;
      const road=surfacePose(this.elevation,state.position,state.heading,this.car.wheelbase,this.car.width);
      this.externalCar.position.copy(this.local(state.position,.13));
      this.externalCar.rotation.set(road.pitch,-state.heading,this.course?.race?road.roll:0,'YXZ');
      for(const m of this.overlayMirrors||[])m.label.hidden=true;
      const ahead=new THREE.Vector3(Math.sin(state.heading),0,-Math.cos(state.heading));
      const side=new THREE.Vector3(Math.cos(state.heading),0,Math.sin(state.heading));
      // Track the finish from just above roof height. Move toward the
      // centre of the road so the shot stays inside the gantry posts.
      const cam=this.introCamera;
      const u=t/4.2,ease=u*u*(3-2*u);
      const portrait=Math.min(1,cam.aspect);
      const back=7.6+this.car.length*.19-1.4*ease+(1/portrait-1)*2.9;
      const offset=state.finishOffset??0;
      const across=(offset<4.4?1:-1)*portrait*(1.7+3.7*ease);
      const eye=this.local(state.position,0).addScaledVector(side,across).addScaledVector(ahead,-back);
      eye.y=this.elevation({x:eye.x+this.base.x,y:eye.z+this.base.y})+3.65-.95*ease;
      const target=this.local(state.position,1.42-.42*ease).addScaledVector(ahead,1.8-1.4*ease);
      cam.clearViewOffset();
      cam.position.copy(eye);
      cam.lookAt(target);
      this.renderer.setRenderTarget(null);this.renderer.render(this.scene,this.introCamera);return;
    }
    if(state.flip){
      // Rotate around the chassis centre, not the driver or the tyres.
      const {angle,t,lift,offset}=state.flip;
      const up=this.car.height*.5;
      const ahead=new THREE.Vector3(Math.sin(state.heading),0,-Math.cos(state.heading));
      const side=new THREE.Vector3(Math.cos(state.heading),0,Math.sin(state.heading));
      const centre=this.local(state.position,.16+up+lift).addScaledVector(side,offset);
      this.interior.visible=false;
      this.externalCar.visible=true;
      this.externalCar.rotation.set(0,-state.heading,angle,'YXZ');
      this.externalCar.position.copy(centre).add(new THREE.Vector3(0,-up,0).applyQuaternion(this.externalCar.quaternion));
      for(const m of this.overlayMirrors||[])m.label.hidden=true;
      this.introCamera.clearViewOffset();
      this.introCamera.position.copy(this.local(state.position,3.6)).addScaledVector(ahead,-9-t);
      this.introCamera.lookAt(centre);
      this.renderer.setRenderTarget(null);
      this.renderer.render(this.scene,this.introCamera);
      return;
    }
    if (state.intro) {
      this.interior.visible = false;
      this.externalCar.visible = true;
      this.externalCar.position.copy(this.local(state.position));
      this.externalCar.rotation.set(0,-state.heading,0,"YXZ");
      // Keep the menu camera above the road; a free orbit cuts through dense
      // city buildings and leaves a wall behind the course picker.
      const cameraHeading=state.cameraHeading??state.heading,
        center = this.local(state.position, 0.9),
        ahead = new THREE.Vector3(Math.sin(cameraHeading),0,-Math.cos(cameraHeading)),
        eye = center.clone().addScaledVector(ahead,state.preview?-7:-9).add(new THREE.Vector3(0,state.preview?2.1:5,0));
      const roomView=!state.preview&&[1,3].includes(state.menuStep);
      if(roomView){
        const side=new THREE.Vector3(Math.cos(state.heading),0,Math.sin(state.heading));
        const narrow=w<h;
        eye.copy(center).addScaledVector(ahead,narrow?-9.8:-8.7)
          .addScaledVector(side,narrow?.32*Math.sin(state.time*.28):.75+.70*Math.sin(state.time*.28));
        eye.y+=2.3+Math.cos(state.time*.28)*.36;
      }
      this.introCamera.clearViewOffset();
      if(roomView||state.preview)this.introCamera.setViewOffset(w,h,w>h?-w*.15:0,h*(state.preview?.19:.14),w,h);
      this.introCamera.position.copy(eye);
      this.introCamera.lookAt(center.clone().addScaledVector(ahead,roomView?7:state.preview?13:26));
      this.sun.target.position.copy(center);
      this.sun.position.copy(center).addScaledVector(SUN_DIRECTION, 220);
      this.sky.position.copy(center);
      this.renderer.setRenderTarget(null);
      this.renderer.render(this.scene, this.introCamera);
      return;
    }
    this.interior.visible = true;
    this.externalCar.visible = false;
    const sprint=state.raceStatus;
    const pose = sprint?.track?.deckPose?.(sprint.along,sprint.offset,state.heading)??surfacePose(
      this.surface?.profile||this.elevation,
      state.position,
      state.heading,
      this.car.wheelbase,
      this.car.width * 0.85,
    );
    if(!sprint&&this.course){
      // Ease pitch over grade transitions without shifting wheel contact.
      const fx=Math.sin(state.heading),fy=-Math.cos(state.heading);
      const at=d=>this.elevation({x:state.position.x+d*fx,y:state.position.y+d*fy});
      pose.pitch=.35*pose.pitch+.65*Math.atan2(at(5)-at(-5),10);
    }
    this.rig.position.set(
      state.position.x - this.base.x,
      pose.height + 0.125+(state.raceStatus?.lift||0),
      state.position.y - this.base.y,
    );
    if(sprint?.track?.deckPose){
      const next=skyAttitude(this.skyAttitude,pose,sprint,state.dt);
      this.skyAttitude=next;
      pose.pitch=next.pitch;pose.roll=next.roll;
    }
    const pitch=sprint&&state.speed>1?sprint.gas*.009-sprint.brake*.024:0;
    this.rig.rotation.set(pose.pitch+pitch, -state.heading, (sprint?pose.roll:0)+(sprint?.slip||0)*.28+(state.roll||0)+(state.shake||0), "YXZ");
    this.sun.target.position.copy(this.rig.position);
    this.sun.position.copy(this.rig.position).addScaledVector(SUN_DIRECTION, 220);
    this.sky.position.copy(this.rig.position);
    const anchor = this.navigationAnchor,
      layout = this.cockpitLayout,
      view = this.view || viewSettings(),
      portrait = this.camera.aspect < 0.85;
    // Head yaw: Q/E glance at a door mirror, otherwise an optional gentle look
    // into slow turns. Smoothed so the head never snaps.
    const targetYaw = state.navZoom
      ? 0
      : state.look
        ? Math.sign(state.look) * GLANCE
        : view.lookIntoTurn
          ? lookIntoTurn(state.steer || 0, state.speed || 0, steeringLimit(this.car))
          : 0;
    this.headYaw = (this.headYaw ?? 0) + (targetYaw - (this.headYaw ?? 0)) * Math.min(1, (state.dt || 1 / 60) * 9);
    this.camera.rotation.y = this.headYaw;
    const eye = driverEye(this.car, layout, view);
    if (state.navZoom) {
      this.camera.rotation.x = -Math.atan2(eye.y - 0.03 - anchor.y, 0.6);
      this.camera.position.set(anchor.x, eye.y - 0.03, anchor.z + 0.6);
      const navFov = this.car.id === "prius" ? 45 : 55;
      this.camera.fov = (2 * Math.atan(Math.tan((navFov * Math.PI) / 360) / this.camera.aspect) * 180) / Math.PI;
    } else {
      // Eyes rest a few degrees below the horizon, as when driving.
      this.camera.rotation.x = layout.viewPitch - (portrait ? 0.005 : 0);
      // Keep the centre display in the narrower portrait view while reducing
      // unused roof/footwell space. Both mirrors have live portrait insets.
      if (portrait) this.camera.position.set(eye.x - 0.22, eye.y + 0.02, eye.z + 0.1);
      else this.camera.position.copy(eye);
      const boost=state.raceStatus?.boost||0;
      const rush=boost>0?Math.min(1,(sprintBoost.manualSeconds-boost)*5,boost*2.4):0;
      this.camera.fov = verticalFov(view, this.camera.aspect)+rush*13+(sprint?Math.min(5,state.speed*.13):0);
    }
    this.camera.updateProjectionMatrix();
    this.updateDisplays({ ...state, navInfo: state.navInfo, drawNavigation: state.drawNavigation });
    if (state.gear < 0) {
      const f = forward(state.heading),
        eye = this.local(
          {
            x: state.position.x - f.x * this.car.length * 0.48,
            y: state.position.y - f.y * this.car.length * 0.48,
          },
          0.85,
        );
      this.reverseCamera.position.copy(eye);
      this.reverseCamera.lookAt(eye.clone().add(new THREE.Vector3(-f.x * 3.5, -2, -f.y * 3.5)));
      this.updateReverseGuides(state);
      this.reverseGuidesGroup.visible = true;
      this.interior.visible = false;
      this.renderer.setRenderTarget(this.reverseTarget);
      this.renderer.render(this.scene, this.reverseCamera);
      this.interior.visible = true;
      this.reverseGuidesGroup.visible = false;
      this.navigation.material.map = this.reverseTarget.texture;
    } else this.navigation.material.map = this.nav.texture;
    const frame=this.frame++;
    if (frame===0 || this.mirrors.some((_,i)=>mirrorDue(frame,this.mirrorEvery,i,this.mirrors.length))) {
      this.interior.visible = false;
      this.externalCar.position.copy(this.rig.position);
      this.externalCar.rotation.copy(this.rig.rotation);
      this.rig.updateMatrixWorld(true);
      for (const part of this.externalCar.userData.mirrors || []) part.visible = false;
      for (const [index,m] of this.mirrors.entries()) {
        if(!mirrorDue(frame,this.mirrorEvery,index,this.mirrors.length))continue;
        this.externalCar.visible = m.side !== 0;
        const source = this.rig.localToWorld(m.mount.clone()),
          // Adjusted as taught: the car's flank just visible on the inner edge.
          direction = new THREE.Vector3(m.side * 0.3, m.side ? -0.05 : -0.03, 1).applyQuaternion(this.rig.quaternion),
          up = new THREE.Vector3(0, 1, 0).applyQuaternion(this.rig.quaternion);
        m.camera.position.copy(source);
        m.camera.up.copy(up);
        m.camera.lookAt(source.clone().addScaledVector(direction, 30));
        this.renderer.setRenderTarget(m.target);
        // Reuse the sun's shadow map. Only the forward pass refreshes it.
        const shadows=this.renderer.shadowMap,auto=shadows.autoUpdate;
        shadows.autoUpdate=false;
        try {this.renderer.render(this.scene, m.camera)}
        finally {shadows.autoUpdate=auto}
      }
      this.externalCar.visible = false;
      for (const part of this.externalCar.userData.mirrors || []) part.visible = true;
      this.interior.visible = true;
    }
    if (state.rear) {
      this.interior.visible = false;
      const rearCamera = this.mirrors[0]?.camera;
      if (rearCamera) {
        rearCamera.position.copy(this.local(state.position, this.car.eyeHeight));
        rearCamera.lookAt(
          this.local(
            {
              x: state.position.x - Math.sin(state.heading) * 20,
              y: state.position.y + Math.cos(state.heading) * 20,
            },
            this.car.eyeHeight,
          ),
        );
        this.renderer.setRenderTarget(null);
        this.renderer.render(this.scene, rearCamera);
      }
      this.interior.visible = true;
    } else {
      this.renderer.setRenderTarget(null);
      // Only the driver's forward pass receives HUD graphics, never the mirrors.
      if(!this.course?.race && view.arHud && Math.abs(this.headYaw)<.42)
        this.guidance.show(this.course?.route,state,(p,h)=>this.local(p,h),this.camera,this.turnGuides,this.signalHeads);
      this.renderer.render(this.scene, this.camera);
      this.guidance.hide();
      if (!state.navZoom && (portrait || view.mirrorStrip)) this.drawMirrorInsets(w, h, portrait);
      else for(const m of this.overlayMirrors)if(!m.label.hidden)m.label.hidden=true;
    }
  }
}

// Filter only the camera's pitch and bank. Steering yaw and the contact
// position stay synchronous with physics, even on a slow frame.
export function skyAttitude(last,pose,sprint,dt){
  const pitch=sprint.airPitch??pose.pitch;
  const roll=pose.roll*Math.max(0,1-(sprint.lift||0));
  if(!last||Math.abs(sprint.along-last.along)>12)return {pitch,roll,along:sprint.along};
  const step=(from,to,tau,rate)=>{
    const d=(to-from)*(1-Math.exp(-dt/tau));
    return from+Math.sign(d)*Math.min(Math.abs(d),rate*dt);
  };
  return {pitch:step(last.pitch,pitch,.095,.8),roll:step(last.roll,roll,.12,.55),along:sprint.along};
}
