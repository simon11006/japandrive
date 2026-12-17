import * as T from './vendor/three.module.js';
import {trackPose} from './race.mjs';

// Keep the road, the mirrors and the reverse camera in the same 3D world.
export function decorateRace(view,{route,def,bends,pads}){
  const extent=route.map(p=>p.x);
  // No hill can reach the road even across hairpins or after rotation.
  const clearX=[Math.min(...extent)-def.width/2-45,Math.max(...extent)+def.width/2+45];
  const group=view.environmentGroup,night=def.id==='neon',sea=def.id==='blue';
  const batches=new Map(),dummy=new T.Object3D();
  const place=(type,p,height,w,h,l,tint,tilt=0)=>{
    if(!batches.has(type))batches.set(type,[]);
    dummy.position.copy(view.local(p,height));
    const slope=type==='box'||type==='glow'?p.grade||0:0;
    dummy.rotation.set(slope,-p.heading,tilt,'YXZ');
    dummy.scale.set(w,h,l);dummy.updateMatrix();
    batches.get(type).push([dummy.matrix.clone(),tint]);
  };
  let seed=147;
  const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const at=(s,x)=>trackPose(route,s,x),edge=def.width/2;
  view.scene.fog.color.set(night?'#172246':sea?'#bae4ec':'#aecab9');
  view.scene.fog.density=night?.003:sea?.0013:.0025;
  if(night){
    view.sky.visible=false;view.scene.background.set('#101738');
    view.sun.intensity=.45;view.scene.environmentIntensity=.17;
  }
  if(sea){
    const coast=[];
    for(let s=-1000;s<def.metres+1000;s+=10){
      const a=at(s,-edge-2),b=at(s+10,-edge-2);
      const shore=p=>[p.x-view.base.x,.025,p.y-view.base.y];
      const far=p=>[-6500,.025,p.y-view.base.y];
      coast.push(...shore(a),...far(a),...shore(b),...shore(b),...far(a),...far(b));
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(coast,3));geo.computeVertexNormals();
    group.add(new T.Mesh(geo,new T.MeshStandardMaterial({color:'#0b9bb6',roughness:.23,side:T.DoubleSide,bumpMap:view.ripples,bumpScale:.075})));
  }
  for(let s=-50;s<def.metres-24;s+=10){
    for(const side of [-1,1]){
      const p=at(s+5,(edge+.55)*side);
      const a=at(s,(edge+.55)*side),b=at(s+10,(edge+.55)*side);
      p.grade=Math.atan2(view.elevation(b)-view.elevation(a),10);
      place('box',p,.52,.24,.77,11,night?'#334166':'#bbc5c6');
      place('glow',p,.94,.26,.09,10.8,night?(side<0?'#69e5ff':'#ff59a1'):s%20?'#f45329':'#f7f9ec');
      if(night){
        if(s%30===0){
          const tower=at(s,side*(25+random()*8)),height=32+random()*100;
          place('box',tower,height/2,20,height,23,'#253556');
          for(let j=3;j<height;j+=4){
            place('glow',at(s,side*(Math.abs((tower.x-at(s,0).x)/Math.cos(tower.heading))-10.1)),j,.16,.84,19,random()<.28?'#ffd192':random()<.4?'#69a7dd':'#334e7c');
          }
          place('glow',tower,height,20.4,.45,23.3,s%60?'#fa62aa':'#4de6ff');
        }
        if(s%40===0){
          place('box',p,4,.13,8,.13,'#60687e');
          place('glow',at(s+5,side*(edge-1)),8,3.5,.17,.36,'#fafff8');
        }
      }else if(sea&&side<0){
        if(s%180===0){
          const boat={...at(s,0),x:clearX[0]-random()*90};
          place('box',boat,.6,4,1.2,13,'#fcf3db');place('sail',boat,6,3,11,1,'#fffaf3');
        }
      }else{
        const palm=sea;
        for(let k=0;k<(palm?1:5);k++){
          const tree=at(s+random()*9,side*(edge+4+random()*(palm?7:35))),h=6+random()*8;
          place('box',tree,h*.4,.38,h*.8,.38,'#6c4e39');
          if(palm){
            for(let i=0;i<6;i++)place('leaf',{...tree,heading:i*Math.PI/3},h*.8,5,.55,1,'#39863b',i%2?.4:-.4);
          }else{
            place('pine',tree,h*.62,2.6,h,2.6,random()>.5?'#244d35':'#42754b');
            place('pine',tree,h*.93,1.9,h*.74,1.9,'#326745');
          }
        }
        if(s%80===0)place('hill',{...at(s,0),x:clearX[side<0?0:1]+side*(185+random()*100)},0,130,50+random()*145,185,sea?'#59905a':'#355941');
      }
    }
  }
  for(let s=250;s<def.metres-100;s+=250){
    for(const side of [-1,1])place('box',at(s,(edge+.5)*side),4,.35,8,.35,'#405266');
    place('glow',at(s,0),8,def.width+1,.35,.4,def.accent);
  }
  // Landmark structures break up the skyline and mark the faster sections.
  if(night)for(let s=805;s<=1015;s+=10){
    place('box',at(s,0),8.65,18,.6,10.4,'#1a2148');
    place('glow',at(s,0),8.27,16,.14,.8,s%20?'#fd48bd':'#83eaff');
    for(const side of [-1,1])place('box',at(s,side*(edge+1)),4,1,8,10.3,'#253156');
  }
  if(sea)for(let s=1100;s<=1400;s+=100){
    place('box',at(s,0),25,21,1,2,'#db513b');
    for(const side of [-1,1]){
      place('box',at(s,side*(edge+2)),13,1.6,28,2,'#db513b');
      for(const sign of [-1,1])for(let j=12;j<=42;j+=10){
        const a=at(s,side*(edge+2)),b=at(s+sign*j,side*(edge+2));
        place('box',{...at(s+sign*j/2,side*(edge+2)),grade:Math.atan2(-sign*22,j)},13,.14,.14,Math.hypot(22,Math.hypot(a.x-b.x,a.y-b.y)),'#f9e6c3');
      }
    }
  }
  for(const b of bends){
    for(let s=b.start+8;s<b.end;s+=32){
      const x=-b.side*(edge+.32);
      place('box',at(s,x),1.8,2,.98,.12,'#192335');
      for(const sign of [-1,1])place('glow',at(s-.1,x),1.8+sign*.19,1,.16,.13,'#ffb637',-sign*b.side*.45);
    }
  }
  for(const pad of pads)for(let j=-2;j<=2;j++){
    const s=pad.s+j*1.7;
    for(const side of [-1,1])for(let k=0;k<9;k++){
      place('glow',at(s-.12*k,pad.lane+side*.19*k),.242,.24,.042,.47,'#24ffe1');
    }
  }
  for(const side of [-1,1])place('box',at(def.metres,side*(edge+.6)),4,.55,8,.6,'#152440');
  for(let i=0;i<22;i++)for(let j=0;j<3;j++)
    place('glow',at(def.metres,(i-10.5)*(def.width+1.6)/22),7+j*.56,(def.width+1.6)/22,.56,.5,(i+j)%2?'#0c1330':'#ffffff');
  for(const s of [15,def.metres]){
    for(let i=0;i<18;i++)for(let j=0;j<2;j++)
      place('glow',at(s+j*.7,(i-8.5)*.65),.235,.65,.04,.7,(i+j)%2?'#0d1622':'#ffffff');
  }
  for(const [type,entries] of batches){
    const geo=type==='pine'||type==='sail'?new T.ConeGeometry(1,1,8):type==='hill'||type==='leaf'?new T.SphereGeometry(1,10,6):new T.BoxGeometry();
    const mat=type==='glow'?new T.MeshBasicMaterial({toneMapped:false}):new T.MeshStandardMaterial();
    const mesh=new T.InstancedMesh(geo,mat,entries.length);
    entries.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(c))});
    mesh.name=type;group.add(mesh);
  }
}
