import { CanvasTexture, BufferGeometry, Float32BufferAttribute, Mesh, MeshBasicMaterial } from './vendor/three.module.js';

// One shared, padded number sheet. The grid keeps the same number after overtaking.
let atlas;
function numbers(){
  if(atlas)return atlas;
  const canvas=document.createElement('canvas');
  canvas.width=5*192;
  canvas.height=4*112;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='black';
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle='white';
  ctx.font='italic 900 108px Arial, sans-serif';
  ctx.textAlign='center';
  for(let i=0;i<20;i++)
    ctx.fillText(String(i+1).padStart(2,'0'),i%5*192+94,Math.floor(i/5)*112+95);
  atlas=new CanvasTexture(canvas);
  return atlas;
}

// Combine both bumper plates in one draw. Reverse X at the front so
// each number reads left-to-right when viewed from outside the car.
export function gridPlates(length){
  const geo=new BufferGeometry(),positions=[],uv=[];
  for(const side of [-1,1]){
    const z=side*(length/2+(side>0?.039:.069));
    const y=side>0?.50:.48;
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
      positions.push(side*(u-.5)*.60,y+(v-.5)*.35,z);
      uv.push(u,v);
    }
  }
  geo.setAttribute('position',new Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new Float32BufferAttribute(uv,2));
  const pair=new Mesh(geo,new MeshBasicMaterial({toneMapped:false}));
  pair.name='race-plates';
  return pair;
}

// Project into body space so the graphics follow the curves without floating
// geometry or extra draws. Number zero is reserved for ordinary road traffic.
export function racePaint(material,grid=false,plate=false){
  material.customProgramCacheKey=()=>(grid?'kl-grid':'kl-player')+(plate?'-plate':'');
  material.onBeforeCompile=shader=>{
    shader.uniforms.klDigits={value:numbers()};
    const vary='varying vec3 klBody; varying float klId;\n';
    shader.vertexShader=vary+(grid?'attribute float klNumber;\n':'')+
      shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        klBody=${plate?'vec3(uv,0.0)':'position'};
        klId=${grid?'klNumber':'20.0'};
      `);
    if(plate){
      shader.fragmentShader=vary+'uniform sampler2D klDigits;\n'+
        shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
          if(klId<0.5)discard;
          vec2 tile=vec2(mod(klId-1.0,5.0),3.0-floor((klId-1.0)/5.0));
          float digit=texture2D(klDigits,(tile+klBody.xy)/vec2(5.0,4.0)).r;
          diffuseColor.rgb=mix(vec3(.004,.009,.018),vec3(1.0,.99,.84),digit);
        `);
      return;
    }
    shader.fragmentShader=vary+`
      uniform sampler2D klDigits;
      float klBand(float d,float width){
        float edge=max(fwidth(d)*0.55,0.001);
        return 1.0-smoothstep(width-edge,width+edge,abs(d));
      }
    `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 p=klBody;
      float id=floor(klId+0.5);
      vec3 ink=vec3(0.009,0.017,0.038);
      vec3 white=vec3(0.97);
      vec3 accent=vec3(0.83,1.0,0.045);
      if(id>0.5 && p.y>0.18){
        vec3 paint=diffuseColor.rgb;
        paint=mix(paint,ink,klBand(p.x+0.095,0.157));
        paint=mix(paint,white,klBand(p.x+0.21,0.025));
        paint=mix(paint,accent,klBand(p.x-0.112,0.024));
        if(abs(p.x)>0.54 && p.y<1.0){
          float slash=p.y-0.31-0.44*max(0.0,p.z-0.12);
          paint=mix(paint,ink,klBand(slash,0.122));
          paint=mix(paint,white,klBand(slash-0.115,0.025));
          paint=mix(paint,accent,klBand(slash-0.18,0.014));
          vec2 uv=vec2(-sign(p.x)*(p.z+0.29)/0.71,(p.y-0.61)/0.41)+0.5;
          if(all(greaterThan(uv,vec2(0.0))) && all(lessThan(uv,vec2(1.0)))){
            vec2 tile=vec2(mod(id-1.0,5.0),3.0-floor((id-1.0)/5.0));
            float digit=texture2D(klDigits,(tile+uv)/vec2(5.0,4.0)).r;
            paint=mix(ink,white,digit);
          }
        }
        diffuseColor.rgb=paint;
      }
    `);
  };
}
