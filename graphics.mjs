import * as THREE from "./vendor/three.module.js";

// Procedural environment for the drive: a subtropical sky with sun and
// horizon haze, and tiling surface textures. No image files are needed.

export const SUN_DIRECTION = new THREE.Vector3(-0.45, 0.72, -0.53).normalize();
export const HAZE = new THREE.Color("#c9dbdc");

export function makeSky() {
  const geometry = new THREE.SphereGeometry(4000, 32, 16);
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      sun: { value: SUN_DIRECTION.clone() },
      zenith: { value: new THREE.Color("#3f86c6") },
      horizon: { value: new THREE.Color("#cfe2e6") },
      ground: { value: new THREE.Color("#9fb5b0") },
    },
    vertexShader: `varying vec3 vDir;
      void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position.z = gl_Position.w; }`,
    fragmentShader: `uniform vec3 sun; uniform vec3 zenith; uniform vec3 horizon; uniform vec3 ground; varying vec3 vDir;
      float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z); }
      float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
      void main(){
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 col = h > 0.0 ? mix(horizon, zenith, pow(clamp(h,0.0,1.0), 0.55)) : mix(horizon, ground, clamp(-h*6.0,0.0,1.0));
        // Fair-weather cumulus: soft noise band above the horizon.
        if (h > 0.02) {
          vec2 uv = d.xz / (h + 0.25) * 2.2;
          float n = noise(uv) * 0.55 + noise(uv * 2.3) * 0.3 + noise(uv * 5.1) * 0.12 + noise(uv * 12.7) * 0.055 + noise(uv * 30.1) * 0.025;
          float c = smoothstep(0.58, 0.82, n) * smoothstep(0.02, 0.18, h) * (1.0 - smoothstep(0.55, 0.9, h));
          col = mix(col, vec3(0.97, 0.98, 0.99), c * 0.85);
        }
        float s = max(dot(d, normalize(sun)), 0.0);
        col += vec3(1.0, 0.93, 0.78) * (pow(s, 900.0) * 6.0 + pow(s, 12.0) * 0.22);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const sky = new THREE.Mesh(geometry, material);
  sky.frustumCulled = false;
  sky.renderOrder = -1000;
  return sky;
}

function canvas(size, paint) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  paint(c.getContext("2d"), size);
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}
function speckle(c, size, count, colors, seed = 1, w = 1, h = 1) {
  let s = seed;
  for (let i = 0; i < count; i++) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const x = (s >>> 12) % size;
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const y = (s >>> 12) % size;
    c.fillStyle = colors[i % colors.length];
    c.fillRect(x, y, w, h);
  }
}

// Worn asphalt: aggregate speckle and faint tyre-polished bands.
export function asphaltTexture(paint=false) {
  return canvas(512, (c, n) => {
    if(paint){
      c.fillStyle='#f9f8ee';c.fillRect(0,0,n,n);
      speckle(c,n,8700,['#c2c1b6','#b8bab9','#e2e0d2'],23,2,2);return;
    }
    c.fillStyle = "#54595e";
    c.fillRect(0, 0, n, n);
    speckle(c, n, 60000, ["#5a5e5f", "#7a7e7e", "#4d5152", "#868a89"], 7, 1, 1);
    speckle(c, n, 900, ["#3f4344", "#9a9c98"], 9, 2, 2);
    for(let i=0;i<41;i++){
      const x=(i*197)%n,y=(i*79)%n;
      const g=c.createRadialGradient(x,y,0,x,y,66);
      g.addColorStop(0,i%2?'#15192021':'#bac0ba14');g.addColorStop(1,'#55555500');
      c.fillStyle=g;c.fillRect(x-66,y-66,132,132);
    }
  });
}
export function grassTexture() {
  return canvas(512, (c, n) => {
    c.fillStyle = "#7e9a63";
    c.fillRect(0, 0, n, n);
    speckle(c, n, 50000, ["#6c8a53", "#8faa6d", "#5d7a47", "#9db37a", "#7d8f5c"], 3, 2, 3);
    speckle(c, n, 1500, ["#a59a78", "#8b8061"], 5, 4, 3);
  });
}
export function concreteTexture() {
  return canvas(256, (c, n) => {
    c.fillStyle = "#b9b8ad";
    c.fillRect(0, 0, n, n);
    for(let i=0;i<n;i+=64){c.fillStyle="#46515065";c.fillRect(i,0,1,n);c.fillRect(0,i,n,1);}
    speckle(c, n, 12000, ["#a9a89e", "#c8c7bc", "#9d9c92"], 11, 1, 1);
  });
}

// Facade tile: one 3.6 m bay by one 3.1 m storey, matching the building
// heights inferred from mapped storeys. Texture repeat is per metre.
export function facadeTexture(wall = "#e6e2d4",style='standard',variant=0) {
  // Vary glazing, reflected buildings and blinds across a block of bays.
  const texture=canvas(512,(c,size)=>{
    const n=size/4,office=style==="office";
    c.fillStyle=wall;c.fillRect(0,0,size,size);
    speckle(c,size,12000,["#00000009","#ffffff10"],13,2,2);
    for(let row=0;row<4;row++)for(let bay=0;bay<4;bay++){
      const seed=(row*41+bay*23+variant*19+row*bay*17)%97;
      c.save();c.translate(bay*n,row*n);
      c.fillStyle="#00000018";c.fillRect(0,n*.91,n,3);
      c.fillStyle="#ffffff52";c.fillRect(0,n*.91+3,n,1);
      const x=office?4:18,y=office?10:24,w=n-2*x,h=office?97:69;
      c.fillStyle="#364452";c.fillRect(x-2,y-2,w+4,h+4);
      const g=c.createLinearGradient(0,y,0,y+h);
      g.addColorStop(0,["#7896a4","#91a4a9","#637b91","#969e98","#61727a","#70969e"][variant%6]);
      g.addColorStop(1,seed%5===0?"#53676e":"#253849");
      c.fillStyle=g;c.fillRect(x,y,w,h);
      for(let k=0;k<4;k++){
        const rise=h*(.21+.18*Math.sin((bay*4+k)*.66+variant)+.04*(k%2));
        c.fillStyle="#14253852";c.fillRect(x+k*w/4,y+h-rise,w/4,rise);
      }
      if(seed%4===1){
        c.fillStyle="#e0dec87a";
        for(let d=0;d<h*(.26+seed/160);d+=4)c.fillRect(x,y+d,w,3);
      }else if(seed%7===2){
        c.fillStyle="#fff6d684";c.fillRect(x+w*.12,y+h*.16,w*.28,2);
      }
      c.fillStyle="#c1c8c8";c.fillRect(x+w*.5,y,2,h);
      if(office){c.fillStyle="#344552";c.fillRect(x,y+h*.74,w,2);}
      c.fillStyle="#00000035";c.fillRect(x-3,y+h+2,w+6,3);
      c.fillStyle="#ffffff99";c.fillRect(x-3,y+h+1,w+6,1);
      c.restore();
    }
  });
  texture.repeat.set(1 / 14.4, 1 / 12.4);
  return texture;
}

// Okinawa's reinforced-concrete buildings are mostly white, cream and pale
// grey with flat roofs and rooftop water tanks.
export const WALL_COLORS = ["#ece8da", "#e2dccb", "#d9d8d0", "#efe9e0", "#d6cfbd", "#e8e4dc"];

// Planar world-space UVs for horizontal surfaces (metres / scale).
export function planarUV(geometry, scale = 4) {
  const p = geometry.attributes.position,
    uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    uv[i * 2] = p.getX(i) / scale;
    uv[i * 2 + 1] = p.getZ(i) / scale;
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return geometry;
}
