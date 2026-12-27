import {decorateSky} from './sky-loop.mjs';
import {sceneryAsset} from './race-forest.mjs';
import * as T from './vendor/three.module.js';
import {trackPose,shoulder} from './race.mjs';

// Keep the road, the mirrors and the reverse camera in the same 3D world.
export function decorateRace(view,world){
  if(world.def.lap)return decorateSky(view,world);
  const {route,def,bends,pads,fork,pinch}=world;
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
  const at=(s,x)=>trackPose(route,s,x+def.width/4),edge=def.width/2;
  view.scene.fog.color.set(night?'#172246':sea?'#bae4ec':'#c1d2df');
  view.scene.fog.density=night?.003:sea?.0013:.0021;
  if(night){
    view.sky.visible=false;view.scene.background.set('#101738');
    view.sun.intensity=.45;view.scene.environmentIntensity=.17;
  }
  if(sea){
    const coast=[],bank=[];
    for(let s=-1000;s<def.metres+1000;s+=10){
      const bankRow=d=>{
        const left=at(d,-edge-.6-Math.max(0,shoulder(world,d)));
        const water=at(d,-edge-2-Math.max(0,shoulder(world,d)));
        const inland=at(d,edge+2),land=at(d,edge+50);
        return [water,left,inland,land];
      };
      const row=bankRow(s),next=bankRow(s+10),a=row[0],b=next[0];
      const level=(ps,i)=>i===0?[ps[i].x-view.base.x,-.08,ps[i].y-view.base.y]:view.local(ps[i],-.045).toArray();
      for(let i=0;i<3;i++){
        const l=level(row,i),r=level(row,i+1),u=level(next,i),v=level(next,i+1);
        bank.push(...l,...r,...u,...r,...v,...u);
      }
      const shore=p=>[p.x-view.base.x,.025,p.y-view.base.y];
      const far=p=>[-6500,.025,p.y-view.base.y];
      coast.push(...shore(a),...far(a),...shore(b),...shore(b),...far(a),...far(b));
    }
    const bankMesh=new T.BufferGeometry();
    bankMesh.setAttribute('position',new T.Float32BufferAttribute(bank,3));
    bankMesh.computeVertexNormals();
    group.add(new T.Mesh(bankMesh,new T.MeshStandardMaterial({color:'#78965d',side:T.DoubleSide})));
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(coast,3));geo.computeVertexNormals();
    group.add(new T.Mesh(geo,new T.MeshStandardMaterial({color:'#0b9bb6',roughness:.23,side:T.DoubleSide,bumpMap:view.ripples,bumpScale:.075})));
  }
  // The inner fork is a shorter racing line with a striped, traversable gore.
  const curb=s=>edge+shoulder(world,s);
  const lane=[];
  for(let s=fork.start;s<fork.end;s+=2){
    const row=d=>[at(d,-edge+.65),at(d,-curb(d)-.45)].map(p=>view.local(p,.172).toArray());
    const [a,b]=row(s),[c,d]=row(s+2);
    lane.push(...a,...b,...c,...b,...d,...c);
    if(shoulder(world,s)>3.5){
      place('glow',at(s,-edge),.236,.58,.034,1.55,'#ffbc45',0);
      place('glow',at(s,-curb(s)+.36),.236,.15,.034,2.2,'#40f8cd');
    }
  }
  const bypass=new T.BufferGeometry();
  bypass.setAttribute('position',new T.Float32BufferAttribute(lane,3));
  const asphalt=new T.Mesh(bypass,new T.MeshBasicMaterial({color:'#454d58',side:T.DoubleSide}));
  asphalt.name='inside-fork';group.add(asphalt);
  for(let s=-50;s<def.metres+180;s+=10){
    for(const side of [-1,1]){
      const wall=d=>at(d,side*((side<0?curb(d):edge)+.55));
      const a=wall(s),b=wall(s+10),p=wall(s+5);
      p.heading=Math.atan2(b.x-a.x,a.y-b.y);
      if(side<0&&Math.abs(s-pinch)<60)place('glow',p,1.28,.35,.72,.35,'#ff8426');
      p.grade=Math.atan2(view.elevation(b)-view.elevation(a),10);
      place('box',p,.52,.24,.77,11,night?'#334166':'#bbc5c6');
      place('glow',p,.94,.26,.09,10.8,night?(side<0?'#69e5ff':'#ff59a1'):s%20?'#f45329':'#f7f9ec');
      if(night){
        if(s%30===0){
          const tower=at(s,side*(25+Math.max(0,shoulder(world,s))+random()*8)),height=32+random()*100;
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
        for(let k=0;k<(sea?1:6);k++){
          const tree=at(s+random()*10,side*(edge+(side<0?Math.max(0,shoulder(world,s+5)):0)+4+random()*(sea?8:46)));
          tree.heading=random()*Math.PI;
          const h=sea?6+random()*6:6+random()*13;
          const trunk=sea?h:h*.86;
          place('bark',tree,trunk/2-.2,.38,trunk+.4,.38,sea?'#987c59':'#624839');
          if(sea){
            for(let i=0;i<12;i++){
              const r=2.4+random()*1.9;
              place('frond',{...tree,heading:tree.heading+i*2.4},h-.15,r,r*.86,1.3,
                i%2?'#add39d':'#ffffff',i/14-.29);
            }
          }else{
            const species=random()<.4?'spruce':'fir';
            const width=h*(.32+random()*.23);
            place(species,tree,0,width,h,width,random()<.45?'#cad9cb':'#fff6d9');
          }
        }
        for(let k=0;k<6;k++){
          const p=at(s+random()*10,side*(edge+(side<0?Math.max(0,shoulder(world,s+5)):0)+1.9+random()*9));
          p.heading=random()*Math.PI;
          const w=1.5+random()*2.4;
          place('brush',p,-.16,w,.7+random()*1.9,w,random()<.5?'#afbba9':'#f7ebbf');
        }
        if(s%80===0)place('hill',{...at(s,0),x:clearX[side<0?0:1]+side*(185+random()*100)},0,165,65+random()*145,185,sea?'#c5e6bb':'#d4e5eb');
      }
    }
  }
  for(let s=250;s<def.metres-100;s+=250){
    for(const side of [-1,1])place('box',at(s,((side<0?curb(s):edge)+.5)*side),4,.35,8,.35,'#405266');
    place('glow',at(s,0),8,def.width+1,.35,.4,def.accent);
  }
  // Landmark structures break up the skyline and mark the faster sections.
  if(night)for(const start of [805,def.metres-1015])for(let s=start;s<=start+210;s+=10){
    place('box',at(s,0),8.65,def.width+4,.6,10.4,'#1a2148');
    place('glow',at(s,0),8.27,def.width+2,.14,.8,s%20?'#fd48bd':'#83eaff');
    for(const side of [-1,1])place('box',at(s,side*(edge+1)),4,1,8,10.3,'#253156');
  }
  if(sea)for(const start of [1100,def.metres-1400])for(let s=start;s<=start+300;s+=100){
    place('box',at(s,0),25,21,1,2,'#db513b');
    for(const side of [-1,1]){
      place('box',at(s,side*(edge+2)),13,1.6,28,2,'#db513b');
      for(const sign of [-1,1])for(let j=12;j<=42;j+=10){
        const a=at(s,side*(edge+2)),b=at(s+sign*j,side*(edge+.55));
        place('box',b,.53,.46,1.06,.74,'#737e84');
        // Attach the cable to the actual tower and parapet even in a bend.
        const top=view.local(a,25),foot=view.local(b,.8),span=foot.clone().sub(top);
        dummy.position.lerpVectors(top,foot,.5);
        dummy.scale.set(.14,.14,span.length());
        dummy.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),span.normalize());
        dummy.updateMatrix();
        batches.get('box').push([dummy.matrix.clone(),'#f9e6c3']);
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
      place('glow',trackPose(route,s-.12*k,pad.lane+side*.19*k),.242,.24,.042,.47,'#24ffe1');
    }
  }
  for(const side of [-1,1])place('box',at(def.metres,side*(edge+.6)),4,.55,8,.6,'#152440');
  for(let i=0;i<22;i++)for(let j=0;j<3;j++)
    place('glow',at(def.metres,(i-10.5)*(def.width+1.6)/22),7+j*.56,(def.width+1.6)/22,.56,.5,(i+j)%2?'#0c1330':'#ffffff');
  for(const s of [15,def.metres]){
    for(let i=0;i<(s===15?14:28);i++)for(let j=0;j<2;j++)
      place('glow',trackPose(route,s+j*.7,(i-6.5)*def.width/28),.235,def.width/28,.04,.7,(i+j)%2?'#0d1622':'#ffffff');
  }
  for(const [type,entries] of batches){
    const [geo,mat]=sceneryAsset(type)??[
      type==='sail'?new T.ConeGeometry(1,1,8):new T.BoxGeometry(),
      type==='glow'?new T.MeshBasicMaterial({toneMapped:false}):new T.MeshStandardMaterial()
    ];
    // Cull foliage in short stretches, including in the mirror passes.
    const size=['fir','spruce','brush','frond','bark'].includes(type)?160:entries.length;
    for(let start=0;start<entries.length;start+=size){
      const mesh=new T.InstancedMesh(geo,mat,Math.min(size,entries.length-start));
      for(let i=0;i<mesh.count;i++){
        const [matrix,color]=entries[start+i];
        mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new T.Color(color));
      }
      mesh.castShadow=['fir','spruce','frond','bark'].includes(type);
      mesh.name=type;group.add(mesh);
    }
  }
}
