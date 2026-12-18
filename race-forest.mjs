import * as T from './vendor/three.module.js';

// Grow reusable cutout textures once, with separate sunlit tips and shaded boughs.
const maps=new Map();
function foliageMap(kind){
  if(typeof document==='undefined')return null;
  if(!maps.has(kind)){
    const c=document.createElement('canvas');
    c.width=512;c.height=kind==='frond'?256:1024;
    const ctx=c.getContext('2d');
    let seed=593+kind.length;
    const rand=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296);
    function line(x,y,u,v,w,color){
      ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
    }
    if(kind==='frond'){
      line(0,128,510,128,6,'#93a44b');
      for(const side of [-1,1])for(let i=0;i<100;i++){
        const x=i*4.85,r=(.73+rand()*.27)*Math.sin(Math.PI*(.09+.91*x/500));
        line(x,128,x+85*r+14,128+side*124*r,3+rand()*5,rand()<.5?'#4e863c':'#91b547');
      }
    }else{
      const bush=kind==='brush';
      for(let i=0;i<100;i++){
        const t=1-i/101,side=i%2?1:-1;
        const y=bush?975:22+820*t;
        const reach=side*(bush?235:12+226*t**.73)*(.42+.58*rand());
        const drop=bush?-810*rand():(rand()*.6-.12)*Math.abs(reach)+18;
        const x0=256+Math.sin(i*.23)*4;
        line(x0,y,x0+reach,y+drop,4,'#473d2a');
        const light=rand()*14+(1-t)*12;
        for(let j=0;j<30;j++){
          const f=j/30,x=x0+reach*f,v=y+drop*f;
          const length=(12+rand()*48)*(1-f*.66)*(bush?1:.25+t);
          const dx=side*length*rand(),dy=length*(.65-rand()*2);
          const hue=kind==='spruce'?154:bush?86:124;
          for(let k=0;k<12;k++){
            const q=k/12,l=light+10+f*9+rand()*8;
            line(x+dx*q,v+dy*q,x+dx*q+side*(4+rand()*14),v+dy*q+rand()*22-15,2+rand()*6,
              'hsl('+hue+', '+(bush?34:25)+'%, '+l+'%)');
          }
        }
      }
    }
    maps.set(kind,c);
  }
  const texture=new T.CanvasTexture(maps.get(kind));
  texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=2;
  return texture;
}
function crown(kind){
  const geo=new T.BufferGeometry(),xyz=[],uv=[],indices=[];
  // Offset the boughs around the trunk, so the bark disappears into the canopy.
  for(let i=0;i<3;i++){
    const a=i*Math.PI*2/3,x=Math.cos(a)*.5,z=Math.sin(a)*.5,n=i*4;
    const offset=kind==='brush'?0:.26;
    xyz.push(-x-z*offset,0,-z+x*offset,x-z*offset,0,z+x*offset,x,1,z,-x,1,-z);
    uv.push(0,0,1,0,1,1,0,1);
    indices.push(n,n+1,n+2,n,n+2,n+3);
  }
  geo.setIndex(indices);geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  return geo;
}
function frond(){
  const g=new T.PlaneGeometry(1,1,8,2),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const t=p.getX(i)+.5,z=p.getY(i);
    p.setXYZ(i,t,1.15*t-1.65*t*t-.32*Math.abs(z),z);
  }
  g.computeVertexNormals();return g;
}
function ridge(){
  const g=new T.SphereGeometry(1,42,24),p=g.attributes.position,colors=[];
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const noise=Math.sin(x*8+z*4)*.12+Math.sin(z*16-x*5)*.07+Math.cos(z*35+x*14)*.035;
    p.setY(i,y*(.8+noise));
    const c=new T.Color('#526e5a').lerp(new T.Color('#a8b5b4'),Math.max(0,y*.8+noise));
    colors.push(c.r,c.g,c.b);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();return g;
}
export function sceneryAsset(type){
  if(type==='hill')return [ridge(),new T.MeshStandardMaterial({vertexColors:true,roughness:1})];
  if(type==='bark')return [new T.CylinderGeometry(.29,.55,1,7),new T.MeshStandardMaterial()];
  if(['fir','spruce','brush','frond'].includes(type)){
    const geo=type==='frond'?frond():crown(type);
    return [geo,new T.MeshBasicMaterial({map:foliageMap(type),side:T.DoubleSide,alphaTest:.36,alphaToCoverage:true})];
  }
}
