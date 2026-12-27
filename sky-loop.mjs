import * as T from './vendor/three.module.js';
import {trackPose,shoulder} from './race.mjs';

// One physical ribbon for both laps. All markings share the deck's cross sections.
export function decorateSky(view,world){
  const group=view.environmentGroup,{route,height,def}=world;
  view.sky.visible=false;
  view.scene.background.set('#87dcff');
  view.scene.fog.color.set('#f9e7ff');view.scene.fog.density=.003;
  const vertices=[],colors=[],ink=new T.Color(),dummy=new T.Object3D(),batches=new Map();
  const point=(s,x,h=0)=>{
    const p=trackPose(route,s,x);
    return [p.x-view.base.x,height(s)+h,p.y-view.base.y];
  };
  function quad(a,b,c,d,color){
    vertices.push(...a,...b,...c,...a,...c,...d);
    ink.set(color);
    for(let i=0;i<6;i++)colors.push(ink.r,ink.g,ink.b);
  }
  const white='#fff9fc',pink='#ff458c',gold='#ffbd32',mint='#28ffeb',navy='#39366c';
  for(let s=0;s<def.lap;s+=2){
    const a=-4.4-shoulder(world,s),b=-4.4-shoulder(world,s+2);
    function band(x,y,color,h=.09,u=x,v=y){
      quad(point(s,x,h),point(s,y,h),point(s+2,v,h),point(s+2,u,h),color);
    }
    band(a,13.2,'#545984',.055,b,13.2);
    for(const x of [0,4.4,8.8])if(s%12<6)band(x-.08,x+.08,white);
    for(const side of [-1,1]){
      const l=side<0?a:13.2,r=side<0?b:13.2;
      band(l,l-side*.46,s%8<4?pink:white,.095,r,r-side*.46);
      for(const [y,z,c] of [[-1,.72,navy],[.72,.93,s%20<10?mint:pink],[.93,1.05,white]])
        quad(point(s,l,y),point(s,l,z),point(s+2,r,z),point(s+2,r,y),c);
    }
    // Four starting boxes across each row, aligned with the actual grid.
    if(s<=48&&s%12<6)for(const x of def.lanes){
      for(const sign of [-1,1])band(x+sign*1.41,x+sign*1.52,white,.1);
      if(s%12===2)quad(point(s,x-1.52,.11),point(s,x+1.52,.11),point(s+.18,x+1.52,.11),point(s+.18,x-1.52,.11),white);
    }
    if(s<2||s===3598)for(let i=0;i<16;i++)band(-4.4+i*1.1,-3.3+i*1.1,(i+!!s)%2?white:navy,.11);
    for(const pad of world.pads){
      if(s<pad.s-9||s>pad.s+1)continue;
      const x=pad.lane;
      band(x-1.72,x+1.72,'#0d889d',.105);
      if(s%4===0)for(const sign of [-1,1])
        quad(point(s,x+sign*1.6,.13),point(s+1,x+sign*1.6,.13),point(s+2,x,.13),point(s+1,x,.13),mint);
    }
    if(world.jumps.some(j=>s<j&&s>=j-22))for(let i=0;i<4;i++)
      band(i*4.4-4.1,i*4.4-.3,s%6===0?gold:'#d65386',.11);
  }
  const geo=new T.BufferGeometry();
  for(const [key,arr] of [['position',vertices],['color',colors]])geo.setAttribute(key,new T.Float32BufferAttribute(arr,3));
  group.add(new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true})));

  const orb=new T.SphereGeometry(1,12,8),box=new T.BoxGeometry(),cone=new T.ConeGeometry(1,1,8),
    hoop=new T.TorusGeometry(1,.045,6,48,Math.PI);
  function add(shape,s,x,y,w,h,d,c,rz=0){
    dummy.position.set(...point(s,x,y));dummy.rotation.set(0,-trackPose(route,s).heading,rz,'YXZ');
    dummy.scale.set(w,h,d);dummy.updateMatrix();
    // Clouds, trees and balloons dominate the vertex budget. Cull in
    // sections beyond the fog, including in the three rear views.
    const section=shape===orb?Math.floor(s/300):-1;
    const key=shape.uuid+':'+section;
    if(!batches.has(key))batches.set(key,{shape,section,items:[]});
    batches.get(key).items.push([dummy.matrix.clone(),c]);
  }
  for(let i=0;i<60;i++){
    const s=i*60,side=i%2?1:-1,x=4.4+side*(52+26*Math.sin(i*7)**2);
    const color=[pink,'#717aff','#36dccd',gold,'#be83ff'][i%5];
    for(let j=0;j<6;j++)add(orb,s+j*11,-side*(64+40*Math.sin(i)), -36+6*Math.cos(i+j),29,16+j,27,j%2?'#ffeffc':'#fffaff');
    add(cone,s,x,-22,23,34,23,'#9389ce',Math.PI);
    add(orb,s,x,-5,23,4,23,'#6de5b5');
    const h=12+(i*23%40);
    add(box,s,x,h/2-3,14,h,14,white);
    for(let j=1;j<h-3;j+=5)add(box,s,x,j,14.2,2,14.2,'#74b6e2');
    add(cone,s,x,h+6,13,20,13,color);
    add(orb,s,x,h+16,1.6,1.6,1.6,gold);
    for(const k of [-1,1]){
      add(box,s+13*k,x-side*9,1,1.2,11,1.2,navy);
      for(let j=-1;j<=1;j++)add(orb,s+13*k+j*3,x-side*9,7-j*j*2,4,4,4,j?'#ff8fc0':'#ffc6db');
    }
    if(i%3===0){
      add(orb,s,-x,37,7,9,7,color);
      add(orb,s,-x,37,7.2,3,7.2,white);
      add(box,s,-x,27,3,3,3,navy);
    }
    for(const sign of [-1,1]){
      const z=4.4+sign*18;
      add(box,s,z,2,.35,7,.35,navy);
      add(box,s,z,4,1.8,3,.35,color);
    }
  }
  for(const s of [0,...world.jumps.slice(0,3)]){
    for(let i=0;i<3;i++)add(hoop,s,4.4,0,10+i,11+i,10,[pink,gold,mint][i]);
    if(!s)for(let i=-6;i<=6;i++)for(let j=0;j<2;j++)add(box,s,4.4+i,9+j,1,1,.6,(i+j)%2?navy:white);
  }
  view.cloudSections=[];
  const toon=new T.MeshToonMaterial();
  for(const {shape,section,items} of batches.values()){
    const mesh=new T.InstancedMesh(shape,toon,items.length);
    items.forEach(([matrix,c],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,ink.set(c))});
    if(section>=0){
      mesh.computeBoundingSphere();
      view.cloudSections.push(mesh);
    }
    group.add(mesh);
  }
}
