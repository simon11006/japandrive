import * as THREE from "./vendor/three.module.js";
import { makeCarModel, disposeCarModel } from "./car-model.mjs";

// Original twilight waterfront. Draw once at the canvas aspect and keep
// the vehicle, highlights and contact shadow in the live 3D scene.
function waterfront(aspect){
  const canvas=document.createElement("canvas");
  const w=canvas.width=Math.min(2048,Math.round(1200*aspect)),h=canvas.height=1200;
  const c=canvas.getContext("2d");
  let seed=113;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const gradient=(y0,y1,colors)=>{
    const g=c.createLinearGradient(0,y0,0,y1);
    colors.forEach(([at,color])=>g.addColorStop(at,color));
    c.fillStyle=g;c.fillRect(0,y0,w,y1-y0);
  };
  const horizon=aspect<1?485:550;
  gradient(0,horizon,[[0,"#18395c"],[.35,"#557dae"],[.67,"#ef998b"],[.96,"#ffbe7b"],[1,"#ffe28e"]]);
  const sunX=w*(aspect<1?.77:.735),sunY=horizon*.68;
  const glow=c.createRadialGradient(sunX,sunY,15,sunX,sunY,380);
  glow.addColorStop(0,"#ffce78");glow.addColorStop(.55,"#ff9b664b");glow.addColorStop(1,"#ffac6500");
  c.fillStyle=glow;c.fillRect(0,0,w,horizon);
  c.fillStyle="#ffefb0";c.beginPath();c.arc(sunX,sunY,68,0,Math.PI*2);c.fill();
  for(let i=0;i<65;i++){
    const x=rand()*w,y=rand()*horizon*.81;
    c.fillStyle=i%3?"#ffdfbf23":"#3045701f";c.beginPath();
    c.ellipse(x,y,25+rand()*215,1+rand()*4,-.041,0,Math.PI*2);c.fill();
  }
  for(let j=0;j<3;j++){
    c.fillStyle=["#ac6c77","#735e77","#474965"][j];c.beginPath();
    for(let x=0;x<=w+6;x+=5)c.lineTo(x,horizon-33+10*j-16*Math.sin(x/94+j*2)-6*Math.cos(x/24+j)-rand()*3);
    c.lineTo(w,horizon);c.lineTo(0,horizon);c.fill();
  }
  const seaEnd=horizon+144;
  gradient(horizon,seaEnd,[[0,"#dc8c7c"],[.38,"#785e78"],[1,"#293655"]]);
  for(let i=0;i<1900;i++){
    const x=rand()*w;
    c.fillStyle=Math.abs(x-sunX)<rand()*122?"#ffce8670":"#eee1e122";
    c.fillRect(x,horizon+rand()*144,4+rand()*39,rand()*2);
  }
  for(let x=0;x<w;){
    const width=12+rand()*47,height=22+(Math.abs(x-sunX)<165?.25:1)*rand()**2*178;
    c.fillStyle=rand()>.5?"#243348":"#384059";c.fillRect(x,horizon-height,width,height);
    for(let y=0;y<height-11;y+=10)for(let k=4;k<width-4;k+=8){
      c.fillStyle=rand()>.82?"#ffcf91":"#c3cce230";c.fillRect(x+k,horizon-height+y+6,4,3);
    }
    x+=width+rand()*7;
  }
  const base=horizon+24;
  c.strokeStyle="#202c41";c.lineWidth=8;
  c.beginPath();c.moveTo(0,base);c.lineTo(w,base);c.stroke();
  for(let x=0;x<w;x+=117)c.fillRect(x,base,11,89);
  const span=Math.min(w*.47,740);
  for(const x of [sunX-span/2,sunX+span/2]){
    c.fillStyle="#1c2a41";c.fillRect(x-6,base-280,13,365);
    c.fillStyle="#ff6a56";c.fillRect(x-3,base-285,6,6);
    for(let i=-8;i<=8;i++){
      c.lineWidth=1.55;c.beginPath();c.moveTo(x,base-263+Math.abs(i)*4);c.lineTo(x+span*i/17,base);c.stroke();
    }
  }
  gradient(seaEnd,h,[[0,"#555469"],[.12,"#333a4e"],[.65,"#151f32"],[1,"#0c1626"]]);
  for(let i=0;i<48000;i++){
    c.fillStyle=i%2?"#eef5ff12":"#090d181e";
    c.fillRect(rand()*w,seaEnd+rand()*530,rand()*6,rand()*2);
  }
  for(let x=0;x<w;x+=81){c.fillStyle="#182337";c.fillRect(x,seaEnd-66,6,66);}
  for(const y of [seaEnd-66,seaEnd-41]){
    c.fillStyle="#192232";c.fillRect(0,y,w,9);c.fillStyle="#c48677";c.fillRect(0,y,w,2);
  }
  c.fillStyle="#eef6fc40";c.beginPath();c.moveTo(w,880);c.lineTo(0,1120);c.lineTo(0,1140);c.lineTo(w,894);c.fill();
  const tex=new THREE.CanvasTexture(canvas);
  tex.colorSpace=THREE.SRGBColorSpace;
  return tex;
}

// The garage uses the drivable car, with a small, locally generated studio IBL.
// Broad white panels make clearcoat/glass legible without shipping a remote HDRI.
export class MenuStage {
  constructor(environment) {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color("#0a101b");
    this.scene.fog = new THREE.Fog("#0a101b", 18, 38);
    this.scene.environment = environment;
    this.scene.environmentIntensity = 0.65;
    this.camera = new THREE.PerspectiveCamera(36, 1, 0.1, 60);
    this.scene.add(new THREE.HemisphereLight("#e5eeff", "#27303d", 0.35));
    for (const [x, y, z, color, intensity, shadows] of [
      [-4, 7, -5, "#fff5e8", 2.1, true],
      [5, 4, -2, "#dceaff", 0.85, false],
      [1, 6, 6, "#ffffff", 1.4, false],
    ]) {
      const light = new THREE.DirectionalLight(color, intensity);
      light.position.set(x, y, z);
      light.castShadow = shadows;
      if (shadows) {
        Object.assign(light.shadow.camera, {
          left: -5,
          right: 5,
          top: 5,
          bottom: -5,
          near: 0.5,
          far: 20,
        });
        light.shadow.mapSize.set(2048, 2048);
        light.shadow.normalBias = 0.006;
        light.shadow.bias = -0.0002;
        light.shadow.radius = 3;
      }
      this.scene.add(light);
    }
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(100, 100),
      new THREE.MeshStandardMaterial({
        color: "#101824",
        roughness: 0.48,
        metalness: 0.2,
      }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.05;
    floor.receiveShadow = true;
    this.scene.add(floor);
    const podium = new THREE.Mesh(
      new THREE.CylinderGeometry(4.4, 4.6, 0.08, 96),
      new THREE.MeshStandardMaterial({
        color: "#202b38",
        roughness: 0.38,
        metalness: 0.3,
      }),
    );
    podium.position.y = -0.03;
    podium.receiveShadow = true;
    this.scene.add(podium);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(4.39, 4.41, 128),
      new THREE.MeshBasicMaterial({
        color: "#b5e269",
        transparent: true,
        opacity: 0.5,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.012;
    this.scene.add(ring);
    this.platform=[ring,floor,podium];
    this.garageBackdrop=this.scene.background;
    this.rim=new THREE.DirectionalLight(0xff9667,2.3);
    this.rim.position.set(-3,2,6);
    this.scene.add(this.rim);
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const ctx = c.getContext("2d"),
      gradient = ctx.createRadialGradient(64, 64, 12, 64, 64, 64);
    gradient.addColorStop(0, "#000b");
    gradient.addColorStop(1, "#0000");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 128);
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(4, 7),
      new THREE.MeshBasicMaterial({
        map: new THREE.CanvasTexture(c),
        transparent: true,
        depthWrite: false,
      }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.014;
    this.scene.add(shadow);
    this.contactTexture=shadow.material.map;
  }
  prepareEnvironment(renderer) {
    if (this.studioEnvironment) return;
    const room = new THREE.Scene();
    room.background = new THREE.Color("#5a616d");
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(24, 16, 24),
      new THREE.MeshBasicMaterial({ color: "#252d39", side: THREE.BackSide }),
    );
    room.add(wall);
    for (const [x, y, z, w, h, strength] of [
      [-5, 4, -3, 3, 7, 4],
      [6, 2.5, 5, 9, 0.45, 4],
      [5, 5, 0, 1, 5, 2],
      [0, 7, 0, 5, 9, 3],
      [0, 3, -7, 7, 2, 2],
      [0, 4, 7, 4, 3, 3],
    ]) {
      const panel = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(strength, strength, strength),
          side: THREE.DoubleSide,
          toneMapped: false,
        }),
      );
      panel.position.set(x, y, z);
      panel.lookAt(0, 0.6, 0);
      room.add(panel);
    }
    const generator = new THREE.PMREMGenerator(renderer);
    this.studioEnvironment = generator.fromScene(room, 0.04, 0.1, 40);
    generator.dispose();
    room.traverse((o) => {
      o.geometry?.dispose();
      o.material?.dispose();
    });
    this.scene.environment = this.studioEnvironment.texture;
  }
  render(renderer, car, time, width, height, view = {}) {
    this.prepareEnvironment(renderer);
    if (this.carId !== car.id||this.finish!==car.finish||this.racing!==!!car.racing) {
      this.racing=!!car.racing;
      this.finish=car.finish;
      if (this.model) {
        this.scene.remove(this.model);
        disposeCarModel(this.model);
      }
      this.carId = car.id;
      this.model = makeCarModel(car.id,car.finish,car.racing);
      this.model.position.y = 0.01;
      this.scene.add(this.model);
      for(const wheel of this.model.userData.wheels){
        const patch=new THREE.Mesh(new THREE.PlaneGeometry(.40,.56),new THREE.MeshBasicMaterial({map:this.contactTexture.clone(),transparent:true,opacity:.95,depthWrite:false}));
        patch.rotation.x=-Math.PI/2;patch.position.set(wheel.position.x,.001,wheel.position.z);patch.name='tyre-contact-shadow';this.model.add(patch);
      }
    }
    const aspect=width/height,portrait=aspect<1;
    const title=!!view.title;
    this.rim.visible=title;
    for(const mesh of this.platform)mesh.visible=!title;
    if(title&&(!this.waterfront||Math.abs(this.waterfrontAspect-aspect)>.06)){
      this.waterfront?.dispose();
      this.waterfront=waterfront(aspect);
      this.waterfrontAspect=aspect;
    }
    this.scene.background=title?this.waterfront:this.garageBackdrop;
    this.camera.clearViewOffset();
    this.camera.aspect=aspect;
    this.model.rotation.y=view.yaw??-.12+Math.sin(time*.25)*.18;
    if(title){
      const radius=Math.max(5.65,(portrait?7.9:14.2)/aspect)+.15*Math.sin(time*.39);
      this.camera.position.set(radius*.66,1.47+radius*.075,-radius*.75);
      this.camera.lookAt(0,.84,0);
      this.camera.setViewOffset(width,height,portrait?0:-width*.188,-height*(portrait?.01:.026),width,height);
    }else if(view.room){
      const radius=Math.max(7.8,(portrait?8.5:15.2)/aspect);
      this.camera.position.set(radius*.66,radius*.22,-radius*.75);
      this.camera.lookAt(0,.8,0);
      this.camera.setViewOffset(width,height,portrait?0:-width*.14,height*(portrait?.015:.062),width,height);
    }else{
      const radius=view.centered?Math.max(5.65,9.1/aspect):portrait?8/aspect:9.4;
      this.camera.position.set(radius*.66,radius*.25,-radius*.75);
      this.camera.lookAt(view.centered||portrait?0:1.5,view.centered?.85:portrait?1.52:height<500?.4:.58,view.centered||portrait?0:1.3);
    }
    this.camera.updateProjectionMatrix();
    renderer.setRenderTarget(null);
    renderer.render(this.scene, this.camera);
  }
}
