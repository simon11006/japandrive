import {sidewalkIndex,sidewalkWidth} from './sidewalks.mjs';
import * as THREE from './vendor/three.module.js';
import {storefront,bladeSign} from './storefront.mjs';
import {planarUV} from './graphics.mjs';
import {roadWidth,nearestOnSegment,distance,insidePolygon,headingBetween} from './simulation.mjs';
import {ribbonSections} from './road-surface.mjs';
import {pointInRing} from './map-data.mjs';
import {roadsideSpace} from './junctions.mjs';
import {CITY_STYLES,buildingHeight} from './city-style.mjs';
import {facadeTexture} from './graphics.mjs';
import {REGIONAL_SCENERY,regionalBuilding} from './regional-scenery.mjs';
import {regionalFacade} from './regional-facades.mjs';
const material=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.85,...extra});
const hash=id=>{let n=2166136261;for(const c of String(id))n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0;};
let leafTexture;
function foliageTexture(){
 if(leafTexture)return leafTexture;
 const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d');
 ctx.fillStyle='#537341';ctx.fillRect(0,0,256,256);
 let seed=48271;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<4200;i++){const x=random()*256,y=random()*256,r=1+random()*3;
  ctx.fillStyle=['#183d2b','#3d6837','#789853','#acc572','#567c43'][i%5];ctx.beginPath();ctx.ellipse(x,y,r,r*.5,random()*Math.PI,0,Math.PI*2);ctx.fill();
 }
 leafTexture=new THREE.CanvasTexture(c);leafTexture.colorSpace=THREE.SRGBColorSpace;leafTexture.wrapS=leafTexture.wrapT=THREE.RepeatWrapping;leafTexture.repeat.set(2,1);return leafTexture;
}
// Static repeated details share geometry and are submitted in instanced batches.
class Details {
 constructor(group,local){this.group=group;this.local=local;this.batches=new Map();this.object=new THREE.Object3D();}
 add(shape,color,point,size,rotation=0){
  const key=shape+color;let b=this.batches.get(key);
  if(!b){let geo=shape==='rock'?new THREE.DodecahedronGeometry(1,0):shape==='disc'?new THREE.CylinderGeometry(1,1,1,24):shape==='tree'||shape==='flower'?new THREE.SphereGeometry(1,12,8):shape==='cone'?new THREE.ConeGeometry(1,1,22,4):shape==='pole'?new THREE.CylinderGeometry(.35,.5,1,8):new THREE.BoxGeometry(1,1,1);
   if(shape==='cone'){
    const pos=geo.attributes.position;
    for(let j=0;j<pos.count;j++){
     const x=pos.getX(j),y=pos.getY(j),z=pos.getZ(j);
     const a=Math.atan2(z,x),scale=.87+.14*Math.sin(9*a+y*11)+.13*Math.cos(7*a-y*15);
     pos.setXYZ(j,x*scale,y+.105*Math.sin(8*a)*(0.5-y),z*scale);
    }
    geo.computeVertexNormals();
   }
   if(shape==='tree'){const p=geo.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),noise=1+.12*Math.sin(x*19+z*9)*Math.cos(y*17);p.setXYZ(i,x*noise,y*noise,z*noise);}geo.computeVertexNormals();}
   b={geo,mat:material(shape==='tree'?({'#365d3c':'#88ac91','#477544':'#abc49a','#517c42':'#d0d49a'}[color]||'#aec39f'):color,shape==='tree'||shape==='cone'?{map:foliageTexture()}:{}),matrices:[]};this.batches.set(key,b);}
  this.object.position.copy(this.local(point,point.h||0));this.object.rotation.set(0,rotation,0);this.object.scale.set(...size);this.object.updateMatrix();b.matrices.push(this.object.matrix.clone());
 }
 finish(){for(const b of this.batches.values()){const m=new THREE.InstancedMesh(b.geo,b.mat,b.matrices.length);b.matrices.forEach((v,i)=>m.setMatrixAt(i,v));m.castShadow=true;m.receiveShadow=true;this.group.add(m);}}
}
function label(text,bg='#365f60',fg='#fff7da'){
 const c=document.createElement('canvas');c.width=512;c.height=96;const ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,512,96);ctx.fillStyle=fg;ctx.font='bold 48px sans-serif';ctx.textAlign='center';ctx.fillText(text,256,64,480);
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;return new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide});
}
function meshFrom(positions,mat,uv){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));if(uv)g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();const m=new THREE.Mesh(g,mat);m.castShadow=true;m.receiveShadow=true;return m;}
function nearestRoad(p,roads){let hit={distance:Infinity};for(const r of roads)for(let i=1;i<r.points.length;i++){const q=nearestOnSegment(p,r.points[i-1],r.points[i]);if(q.distance<hit.distance)hit={...q,road:r,heading:headingBetween(r.points[i-1],r.points[i])};}return hit;}

export function buildCourseBuildings(renderer,features,theme,roads,nodes=[],style='okinawa'){
 const group=renderer.buildingGroup,base=renderer.base,local=(p,h=0)=>renderer.local(p,h),details=new Details(group,local);
 const walls=renderer.facades.map(()=>({p:[],uv:[]})),roof=[],pitchedRoof=[],regionalWalls=new Map(),regionalRoofs=new Map();let signCount=0;
 const buildings=features.filter(f=>f.tags.building);
 const urban=['city','urban'].includes(theme);
 const profile=CITY_STYLES[style]||CITY_STYLES.okinawa;
 const facades=profile.colors.map((color,i)=>material('#ffffff',{map:facadeTexture(color,profile.glass&&i%3!==1?'office':'standard',i)}));
 const routeRoads=roads.filter(r=>r.tags.highway!=='service');
 for(const f of buildings){
  const seed=hash(f.id),level=Number(f.tags['building:levels']);
  const h=buildingHeight(f,style,seed,urban);
  const ground=Math.min(...f.points.map(p=>renderer.elevation(p))),top=ground+h;
  const look=regionalBuilding(f,style,seed,h),key=look&&look.kind+look.color;
  if(look&&!regionalWalls.has(key))regionalWalls.set(key,{p:[],uv:[],mat:material('#ffffff',{map:regionalFacade(look.kind,look.color),roughness:look.kind==='glass'?.3:.88,metalness:look.kind==='glass'?.2:0,side:THREE.DoubleSide})});
  const bucket=look?regionalWalls.get(key):walls[seed%walls.length],pts=f.points;
  for(let i=1;i<pts.length;i++){
   const a=pts[i-1],b=pts[i],len=distance(a,b);if(len<.1)continue;
   const vertices=[[a.x,Math.min(ground-1,renderer.elevation(a)-.3),a.y],[b.x,Math.min(ground-1,renderer.elevation(b)-.3),b.y],[b.x,top,b.y],[a.x,top,a.y]];
   const uv=[[0,0],[len,0],[len,h+1],[0,h+1]];
   for(const k of [0,2,1,0,3,2]){const v=vertices[k];bucket.p.push(v[0]-base.x,v[1],v[2]-base.y);bucket.uv.push(...uv[k]);}
  }
  const shape=pts.slice(0,-1).map(p=>new THREE.Vector2(p.x,p.y));
  const roofBucket=look?(regionalRoofs.get(look.roofColor)||[]):roof;if(look)regionalRoofs.set(look.roofColor,roofBucket);
  for(const tri of THREE.ShapeUtils.triangulateShape(shape,[]))for(const i of tri.reverse())roofBucket.push(shape[i].x-base.x,top,shape[i].y-base.y);
  // Roof parapets, water tanks and air conditioners give the concrete skyline depth.
  for(let i=1;i<pts.length;i++){
   const a=pts[i-1],b=pts[i],len=distance(a,b);if(len>2&&(!look||look.roof==='flat'))details.add('box',look?.cornice?'#d7c9ae':'#a4aaa4',{x:(a.x+b.x)/2,y:(a.y+b.y)/2,h:top-renderer.elevation({x:(a.x+b.x)/2,y:(a.y+b.y)/2})+.16},[.18,.32,len],-headingBetween(a,b));
  }
  if(seed%3===0){if(style==='okinawa')details.add('pole','#ced5d0',{...f.center,h:top-renderer.elevation(f.center)+.8},[1.35,1.5,1.35]);details.add('box','#a9b3b1',{x:f.center.x+2,y:f.center.y,h:top-renderer.elevation({x:f.center.x+2,y:f.center.y})+.4},[1.2,.8,.8]);}
  if((look?look.roof==='gabled':style==='kyoto'||profile.pitched)&&h<16&&pts.length===5){
    const a=pts[0],b=pts[1],c=pts[2],d=pts[3],u={x:(a.x+d.x)/2,y:(a.y+d.y)/2},v={x:(b.x+c.x)/2,y:(b.y+c.y)/2};
    const roofVertices=[],rise=Math.min(2.4,distance(a,d)*.28);for(const tri of [[a,b,v],[a,v,u],[d,u,v],[d,v,c],[a,u,d],[b,c,v]])for(const p of tri)roofVertices.push(p.x-base.x,top+(p===u||p===v?rise:.12),p.y-base.y);
    (look?roofBucket:pitchedRoof).push(...roofVertices);
  }
  // Decorate only frontages near a street; actual map outlines keep alleys open.
  if(!look&&!urban&&seed%5)continue;
  if(renderer.course?.route&&!renderer.course.route.some((p,i,a)=>i&&nearestOnSegment(f.center,a[i-1],p).distance<110))continue;
  const near=nearestRoad(f.center,routeRoads);if(near.distance>85)continue;
  let front=null;
  for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2},d=distance(mid,near.point);if(!front||d<front.d)front={a,b,mid,d};}
  const len=distance(front.a,front.b);if(len<4)continue;
  // Attach glazing parallel to the actual wall, including oblique streets.
  const toward={x:(front.b.y-front.a.y)/len,y:(front.a.x-front.b.x)/len},norm=1;
  if((near.point.x-front.mid.x)*toward.x+(near.point.y-front.mid.y)*toward.y<0){toward.x*=-1;toward.y*=-1;}
  const p={x:front.mid.x+toward.x/norm*.2,y:front.mid.y+toward.y/norm*.2};
  const rotation=Math.atan2(toward.x,toward.y),width=Math.min(len*.88,urban?14:9);
  if(look?.residential){
   if(look.veranda){const gh=ground-renderer.elevation(p);details.add('box',look.roofColor,{...p,h:gh+2.6},[width,.13,1.25],rotation);for(const side of [-1,1])details.add('box','#d9d9c7',{x:p.x+Math.cos(rotation)*width*.47*side,y:p.y-Math.sin(rotation)*width*.47*side,h:gh+1.3},[.11,2.6,.11],rotation);if(h>5){details.add('box','#d3ccba',{...p,h:gh+3.1},[width,.15,.9],rotation);for(let j=-width/2;j<=width/2;j+=.25)details.add('box','#5d685e',{x:p.x+Math.cos(rotation)*j+toward.x/norm*.55,y:p.y-Math.sin(rotation)*j+toward.y/norm*.55,h:gh+3.6},[.045,.9,.045],rotation);}}
   details.add('box',look.color,{...p,h:ground-renderer.elevation(p)+.35},[Math.min(width,3),.18,.65],rotation);continue;
  }
  const atShop=(dx,dz)=>({x:p.x+Math.cos(rotation)*dx+toward.x*dz,y:p.y-Math.sin(rotation)*dx+toward.y*dz});
  const floor=renderer.elevation(p);
  const display=new THREE.Mesh(new THREE.PlaneGeometry(width,2.43),storefront(seed));
  display.position.copy(local(p,1.53));display.position.x+=toward.x*.093;display.position.z+=toward.y*.093;
  display.rotation.y=rotation;group.add(display);
  if(urban&&len>6&&h>7&&!REGIONAL_SCENERY[style]&&seed%3!==0){
   const side=seed%2?1:-1,anchor=atShop(side*(width/2-.45),.52);
   const color=['#aa3928','#175d79','#32634a','#a12c40'][seed%4];
   const plate=new THREE.Mesh(new THREE.BoxGeometry(.19,3.25,1.02),material(color));
   plate.position.copy(local(p,5.38));plate.position.x+=anchor.x-p.x;plate.position.z+=anchor.y-p.y;plate.rotation.y=rotation;group.add(plate);
   const face=bladeSign(profile.shops[seed%6],color);
   for(const dir of [-1,1]){
    const panel=new THREE.Mesh(new THREE.PlaneGeometry(1,3.2),face);
    panel.position.copy(plate.position);panel.position.x+=dir*.101*Math.cos(rotation);panel.position.z-=dir*.101*Math.sin(rotation);
    panel.rotation.y=rotation+dir*Math.PI/2;group.add(panel);
   }
  }
  for(const side of [-1,1]){
   const q=atShop(side*(width/2-.38),.54);
   if(urban&&near.distance>5&&nearestRoad(q,routeRoads).distance>roadWidth(near.road.tags)/2+.55){
    details.add('pole','#55575a',{...q,h:.47},[.56,.6,.56]);
    details.add('tree','#668c48',{...q,h:.91},[.44,.41,.44]);
   }
  }
  details.add('box','#263f45',{...p,h:1.55},[width,2.4,.12],rotation);
  for(let d=-width/2;d<=width/2;d+=1.5)details.add('box','#c9cdc8',{x:p.x+Math.cos(rotation)*d,y:p.y-Math.sin(rotation)*d,h:1.55},[.07,2.45,.17],rotation);
  details.add('box',['#748f81','#c78663','#536f79','#c5b491'][seed%4],{...p,h:3},[width+.2,.2,1.05],rotation);
  // Nearby named POIs are used when mapped; otherwise use generic shop types.
  const poi=nodes.find(n=>n.tags?.name&&(n.tags.shop||n.tags.amenity)&&distance(n,f.center)<18);
  const name=poi?.tags.name||f.tags.name||profile.shops[seed%6];
  if(signCount++>240)continue;
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(Math.min(width,7),.7),label(name,['#355c61','#7e3e2e','#324b78','#e4dcc6'][seed%4],seed%4===3?'#284744':'#fff6da'));
  sign.position.copy(local({x:p.x+toward.x/norm*.58,y:p.y+toward.y/norm*.58},floor-renderer.elevation(atShop(0,.58))+3.5));sign.rotation.y=rotation;group.add(sign);
  if(h>6&&(f.tags.building==='apartments'||style==='okinawa'))for(let level=1;level<Math.min(5,Math.floor(h/3.1));level++){
   details.add('box','#b9bab3',{...p,h:ground-renderer.elevation(p)+level*3.1+.45},[width,.12,.75],rotation);
   details.add('box','#c6ccc7',{...p,h:ground-renderer.elevation(p)+level*3.1+1.1},[width,.08,.82],rotation);
  }
 }
 walls.forEach((b,i)=>{if(b.p.length){const m=facades[i];m.side=THREE.DoubleSide;group.add(meshFrom(b.p,m,b.uv));}});
 for(const b of regionalWalls.values())group.add(meshFrom(b.p,b.mat,b.uv));
 for(const [color,positions]of regionalRoofs)if(positions.length)group.add(meshFrom(positions,material(color,{side:THREE.DoubleSide})));
 if(roof.length)group.add(meshFrom(roof,material('#c4c6bc')));
 if(pitchedRoof.length)group.add(meshFrom(pitchedRoof,material('#51514c',{side:THREE.DoubleSide})));
 // Parking is visible asphalt; it must not disappear into an aerial photograph.
 const parking=[];for(const f of features.filter(f=>f.tags.amenity==='parking'))for(const p of renderer.surface.drape(f.points,.135))parking.push(p.x-base.x,p.height,p.y-base.y);
 if(parking.length){const pavement=meshFrom(parking,material('#e3e2dd',{map:renderer.textures.asphalt}));planarUV(pavement.geometry,4);group.add(pavement);}
 details.finish();
}

export function buildCourseEnvironment(renderer,{theme,style='okinawa',roads,features,nodes,route,coast,tolls}){
 const group=renderer.environmentGroup,local=(p,h=0)=>renderer.local(p,h),details=new Details(group,local),base=renderer.base;
 const urban=['city','urban'].includes(theme),mountain=theme==='mountain'||theme==='expressway';
 const offRoad=roadsideSpace(roads),occupied=features.filter(f=>f.tags.building||f.tags.amenity==='parking');
 const clear=p=>offRoad(p,.85)&&!renderer.waterAt?.(p)&&!occupied.some(f=>insidePolygon(p,f.points));
 renderer.roadsideProps=[];
 const profile=CITY_STYLES[style]||CITY_STYLES.okinawa;
 for(const beach of renderer.course?.landscape?.beaches||[]){const positions=renderer.surface.drape(beach,.12).flatMap(p=>[p.x-base.x,p.height,p.y-base.y]);if(positions.length)group.add(meshFrom(positions,material(style==='queenstown'?'#aca996':'#dac8a3')));}
 for(const f of features.filter(f=>f.tags.leisure==='park'||f.tags.natural==='water')){
   const positions=renderer.surface.drape(f.points,.10).flatMap(p=>[p.x-base.x,p.height,p.y-base.y]);
   if(positions.length)group.add(meshFrom(positions,material(f.tags.natural==='water'?'#4e8187':'#7e9563')));
 }
 const polygons={walk:[],mark:[],curb:[],riser:[],joint:[]};
 const mappedWalk=sidewalkIndex(features);
 // Retain the actual strips accepted by the curb/road intersection checks.
 const footpaths=[];
 const obstacles=renderer.pedestrianObstacles=[...(renderer.signalObstacles||[])];
 const closeToDrive=p=>route.some((b,i)=>i&&nearestOnSegment(p,route[i-1],b).distance<48);
 const facades=features.filter(f=>f.tags.building).map(f=>{
   const xs=f.points.map(p=>p.x),ys=f.points.map(p=>p.y);
   return {points:f.points,x0:Math.min(...xs),x1:Math.max(...xs),y0:Math.min(...ys),y1:Math.max(...ys)};
 });
 const accessible=p=>!facades.some(b=>p.x>=b.x0&&p.x<=b.x1&&p.y>=b.y0&&p.y<=b.y1&&insidePolygon(p,b.points));

 const add=(kind,polygon,lift)=>{for(const p of renderer.surface.drape(polygon,lift))polygons[kind].push(p.x-base.x,p.height,p.y-base.y);};
 const nearRoute=p=>{for(let i=1;i<route.length;i++)if(nearestOnSegment(p,route[i-1],route[i]).distance<180)return true;return false;};
 // Sidewalks, guardrails, drains, streetlights and utility lines frame the road.
 const clips=[];
 for(const {j,at,a,b,radius,v,tangent} of renderer.curbArcs||[]){
   if(!nearRoute(j)||!(urban||REGIONAL_SCENERY[style]||a.tags.sidewalk||b.tags.sidewalk))continue;
   const widths=[a,b].map(r=>sidewalkWidth(r.tags,1,0,urban,!!REGIONAL_SCENERY[style]));
   if(!widths.some(Boolean))continue;
   const widthAt=k=>Math.min(radius-.015,((widths[0]||1.2)*(12-k)+(widths[1]||1.2)*k)/12);
   if(renderer.waterAt?.(at(6,.5)))continue;
   for(const end of [0,12]){
     const p=at(end);
     clips.push({p,dx:(p.x-v.x)/tangent,dy:(p.y-v.y)/tangent,tangent});
   }
   for(let k=0;k<12;k++){
     const band=(d,e)=>[at(k,d),at(k+1,d),at(k+1,e),at(k,e)];
     add('walk',[at(k,.16),at(k+1,.16),at(k+1,widthAt(k+1)),at(k,widthAt(k))],.259);
     add('curb',band(.008,.194),.272);
     add('joint',band(.196,.232),.263);
     const vertex=(n,h)=>local(at(n,.008),h).toArray();
     polygons.riser.push(...vertex(k,.09),...vertex(k+1,.09),...vertex(k,.272),
       ...vertex(k+1,.09),...vertex(k+1,.272),...vertex(k,.272));
   }
 }
 const cables=[];
 for(const road of roads){
  if(!road.points.some(nearRoute))continue;
  const w=roadWidth(road.tags),highway=road.tags.highway.startsWith('motorway'),walk=!highway&&(urban||REGIONAL_SCENERY[style]||!!road.tags.sidewalk);
  const tails=new Map();
  if(!highway)for(let i=1;i<road.points.length;i++){
    const a=road.points[i-1],b=road.points[i],len=distance(a,b),steps=Math.ceil(len/2.6);
    if(len<.01)continue;
    if(walk&&len>24&&hash(road.id+':'+i)%3===0){
      const p={x:a.x+(b.x-a.x)*.42,y:a.y+(b.y-a.y)*.42};
      details.add('disc','#252e32',{...p,h:.13},[.36,.015,.36]);
      details.add('disc','#525756',{...p,h:.142},[.305,.009,.305]);
      for(let k=-3;k<=3;k++)details.add('box','#30383a',{x:p.x+k*.066,y:p.y,h:.15},[.016,.007,.43-Math.abs(k)*.035]);
    }
    const cuts=clips.filter(c=>nearestOnSegment(c.p,a,b).distance<w/2+7);
    for(let j=0;j<steps;j++)for(const side of [-1,1]){
      let aa={x:a.x+(b.x-a.x)*j/steps,y:a.y+(b.y-a.y)*j/steps},bb={x:a.x+(b.x-a.x)*(j+1)/steps,y:a.y+(b.y-a.y)*(j+1)/steps};
      const nx=side*(b.y-a.y)/len,ny=-side*(b.x-a.x)/len;
      const at=(t,d)=>({x:aa.x+(bb.x-aa.x)*t+nx*(w/2+d),y:aa.y+(bb.y-aa.y)*t+ny*(w/2+d)});
      const width=sidewalkWidth(road.tags,side,mappedWalk(at(.5,0),nx,ny),urban,!!REGIONAL_SCENERY[style]);
      if(!width)continue;
      let skip=false;
      for(const {p,dx,dy,tangent} of cuts){
        const start=at(0,0),end=at(1,0);
        const across=q=>Math.abs((q.x-p.x)*dy-(q.y-p.y)*dx);
        if(across(start)>.15||across(end)>.15)continue;
        const project=q=>(q.x-p.x)*dx+(q.y-p.y)*dy;
        const s=project(start),e=project(end);
        if(Math.min(s,e)>=0||Math.max(s,e)<-tangent-.2)continue;
        if(Math.max(s,e)<.01){skip=true;break;}
        const cut=at(s/(s-e),-w/2);
        if(s<0)aa=cut;else bb=cut;
      }
      if(skip)continue;
      const mid=at(.5,1);
      // Check both ends as well as the middle so a curb cannot span a side road.
      if([.04,.5,.96].every(t=>offRoad(at(t,.14),.035)&&offRoad(at(t,width*.85),.035))
         && !renderer.waterAt?.(mid)){
       const strip=(d1,d2)=>ribbonSections([aa,bb],d2-d1,side*(w/2+(d1+d2)/2))[0];
       if(theme!=='expressway'&&width>=.95&&closeToDrive(mid)){
         const offset=Math.min(.88,width*.54);
         const start=at(0,offset),end=at(1,offset);
         // Signed bounds in the normal direction of the path.
         const bounds=[side*(.42-offset),side*(width-.32-offset)];
         end.low=Math.min(...bounds);end.high=Math.max(...bounds);
         if([start,at(.5,offset),end].every(p=>accessible(p)&&offRoad(p,.35))){
           let path=tails.get(side);
           if(!path||distance(path.at(-1),start)>.46){
             path=[start];
             tails.set(side,path);
             footpaths.push(path);
           }
           path.push(end);
         }
       }
       add('walk',strip(.16,width),.259);
       add('curb',strip(.008,.194),.272);
       add('joint',strip(.196,.232),.263);
       const gap=Math.min(.12,.028*steps/len);
       add('joint',[at(0,.01),at(gap,.01),at(gap,width),at(0,width)],.276);
       const v=(t,h)=>local(at(t,.008),h).toArray();
       polygons.riser.push(...v(0,.09),...v(1,.09),...v(0,.272),...v(1,.09),...v(1,.272),...v(0,.272));
       if(j%8===2){
        const drain={x:mid.x-Math.cos(headingBetween(a,b))*side*1.35,y:mid.y-Math.sin(headingBetween(a,b))*side*1.35};
        const yaw=-headingBetween(a,b);
        details.add('box','#363e41',{...drain,h:.133},[.32,.018,.63],yaw);
        for(let k=-3;k<=3;k++)details.add('box','#81888a',{x:drain.x+Math.sin(yaw)*k*.078,y:drain.y+Math.cos(yaw)*k*.078,h:.146},[.28,.012,.025],yaw);
       }
      }
    }
  }
  if(road.tags.highway==='service')continue;
  let remainder=0,previousPole=null;
  for(let i=1;i<road.points.length;i++){
   const a=road.points[i-1],b=road.points[i],len=distance(a,b),h=headingBetween(a,b),r={x:Math.cos(h),y:Math.sin(h)};
   if(!len)continue;
   for(let d=remainder;d<len;d+=walk?32:42){
    const p={x:a.x+(b.x-a.x)*d/len,y:a.y+(b.y-a.y)*d/len},side=1,at={x:p.x+r.x*(w/2+(walk?1.6:1.1))*side,y:p.y+r.y*(w/2+(walk?1.6:1.1))*side};
    if(!nearRoute(at)||!clear(at))continue;
    if(urban||road.tags.lit==='yes'){
     renderer.roadsideProps.push({kind:'lamp',...at});obstacles.push({...at,radius:.105});
     details.add('pole','#6b7779',{...at,h:4.1},[.15,8.2,.15]);details.add('box','#737e80',{x:at.x-r.x*.6,y:at.y-r.y*.6,h:8.1},[1.4,.09,.12],-h);details.add('box','#e3e7d6',{x:at.x-r.x*1.15,y:at.y-r.y*1.15,h:8},[.7,.12,.26],-h);
    }
    if(!highway&&!profile.undergroundPower&&(urban||theme==='village')){
     const pole={x:at.x+r.x*.6,y:at.y+r.y*.6};if(!clear(pole)){previousPole=null;continue;}renderer.roadsideProps.push({kind:'utility',...pole});obstacles.push({...pole,radius:.155});details.add('pole','#a1a69f',{...pole,h:4.9},[.26,9.8,.26]);details.add('box','#525c59',{...pole,h:8.8},[1.7,.13,.18],-h);
     if(previousPole)for(const off of [-.55,.55]){const av=local({x:previousPole.x+r.x*off,y:previousPole.y+r.y*off},8.8),bv=local({x:pole.x+r.x*off,y:pole.y+r.y*off},8.8);cables.push(...av.toArray(),(av.x+bv.x)/2,(av.y+bv.y)/2-.55,(av.z+bv.z)/2,(av.x+bv.x)/2,(av.y+bv.y)/2-.55,(av.z+bv.z)/2,...bv.toArray());}previousPole=pole;
    }
   }const spacing=walk?32:42;remainder=((remainder-len)%spacing+spacing)%spacing;
   if((mountain||theme==='coast')&&!REGIONAL_SCENERY[style]&&!road.id.toString().startsWith("town-")){
    for(const side of [-1,1]){const offset=w/2+.65,aa={x:a.x+r.x*offset*side,y:a.y+r.y*offset*side},bb={x:b.x+r.x*offset*side,y:b.y+r.y*offset*side};
     for(let d=0;d<len;d+=4){const p={x:aa.x+(bb.x-aa.x)*d/len,y:aa.y+(bb.y-aa.y)*d/len};if(offRoad(p,.45))details.add('pole','#d1d7d1',{...p,h:.55},[.10,1.1,.10]);}
     const mid={x:(aa.x+bb.x)/2,y:(aa.y+bb.y)/2};
     for(let d=0;d<len;d+=3){const end=Math.min(len,d+3),p={x:aa.x+(bb.x-aa.x)*(d+end)/2/len,y:aa.y+(bb.y-aa.y)*(d+end)/2/len};if(offRoad(p,.45)&&offRoad({x:aa.x+(bb.x-aa.x)*d/len,y:aa.y+(bb.y-aa.y)*d/len},.45))details.add('box','#d6ddd5',{...p,h:.85},[.12,.28,end-d],-h);}
     // Retaining walls occur on the rising side of a hill, not both sides indiscriminately.
     if(mountain&&renderer.elevation({x:mid.x+r.x*side*10,y:mid.y+r.y*side*10})>renderer.elevation(mid)+3)details.add('box','#808b7a',{...mid,h:1.2},[.45,2.4,len],-h);
    }
   }
  }
 }
 // Crossings follow mapped crossing nodes, and are perpendicular to the road.
 const seen=[];for(const n of nodes.filter(n=>n.tags?.highway==='crossing')){
  if(renderer.encounters?.crossings.some(c=>distance(c,n)<6))continue;
  if(renderer.signals.some(s=>s.approaches?.some(a=>distance(n,{x:a.stop.x+Math.sin(a.heading)*3,y:a.stop.y-Math.cos(a.heading)*3})<6)))continue;
  if(!nearRoute(n)||seen.some(p=>distance(n,p)<7))continue;const hit=nearestRoad(n,roads);if(hit.distance>10||hit.road.tags.highway==='motorway')continue;seen.push(n);
  const h=hit.heading,r={x:Math.cos(h),y:Math.sin(h)},f={x:Math.sin(h),y:-Math.cos(h)},w=roadWidth(hit.road.tags);
  for(let x=-w/2+.6;x<w/2-.4;x+=.85){const p=hit.point;add('mark',[[x,-1.8],[x+.43,-1.8],[x+.43,1.8],[x,1.8]].map(([a,b])=>({x:p.x+r.x*a+f.x*b,y:p.y+r.y*a+f.y*b})),.19);}
  for(const side of [-1,1]){const p={x:hit.point.x+r.x*(w/2+1)*side,y:hit.point.y+r.y*(w/2+1)*side};details.add('box','#9eaa9e',{...p,h:.26},[1,.035,.65],-h);}
 }
 for(const [kind,color]of [['walk',renderer.course?.country==='AU'?'#c0bcb2':'#d4d1ca'],['curb','#d3d1c6'],['riser','#626866'],['joint','#797d78'],['mark','#eeebd9']])if(polygons[kind].length){
   const m=meshFrom(polygons[kind],material(color,kind==='walk'?{map:renderer.textures.concrete,side:THREE.DoubleSide}:{side:THREE.DoubleSide}));
   if(kind==='walk')planarUV(m.geometry,2.8);group.add(m);
 }
 if(cables.length){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(cables,3));group.add(new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:'#34413e'})));}
 // Mapped tree positions and forest polygons; supplementary trees stay off
 // roads and buildings, and are a representative vegetation treatment.
 const forests=features.filter(f=>f.tags.natural==='wood'||f.tags.landuse==='forest'||f.tags.landuse==='orchard');
 const building=features.filter(f=>f.tags.building||f.tags.amenity==='parking'),coastRing=coast?.map(p=>[p.x,p.y]);
 // Build irregular rock shelves only on rising ground, clear of buildings and traffic.
 if(mountain||theme==='coast'){
  for(let i=1;i<route.length;i++){
   const a=route[i-1],b=route[i],len=distance(a,b),yaw=headingBetween(a,b);
   for(let d=0;d<len;d+=5)for(const side of [-1,1]){
    const edge={x:a.x+(b.x-a.x)*d/len,y:a.y+(b.y-a.y)*d/len};
    const offset=t=>({x:edge.x+Math.cos(yaw)*t*side,y:edge.y+Math.sin(yaw)*t*side});
    const seed=hash(i+':'+side+':'+d),p=offset(11+seed%6);
    if(!clear(p)||!offRoad(p,4)||coastRing&&!pointInRing([p.x,p.y],coastRing))continue;
    const rise=renderer.elevation(offset(22))-renderer.elevation(edge);
    if(rise>2.5){
     details.add('rock',['#847f72','#78796a','#686d60'][seed%3],{...p,h:-.3},[2.3,Math.min(3.2,rise*.52),3.3],-yaw);
     details.add('tree','#4c744b',{...p,h:Math.min(3.2,rise*.52)-.33},[1.8,.74,2.27],-yaw);
    }else if(seed%3===0)details.add('tree','#547341',{...p,h:.56},[1.62,.93,1.14],-yaw);
   }
  }
 }
 const treePoints=nodes.filter(n=>n.tags?.natural==='tree').map(n=>({...n,seed:hash(n.id)}));
 if(mountain||theme==='coast'||theme==='village'){
  const xs=route.map(p=>p.x),ys=route.map(p=>p.y),step=mountain?14:33;
  for(let x=Math.min(...xs)-210;x<Math.max(...xs)+210;x+=step)for(let y=Math.min(...ys)-210;y<Math.max(...ys)+210;y+=step){
   const seed=hash(`${x.toFixed(1)}:${y.toFixed(1)}`),p={x:x+seed%13,y:y+(seed>>>5)%13};
   if(coastRing&&!pointInRing([p.x,p.y],coastRing))continue;
   if(!mountain&&!forests.some(f=>insidePolygon(p,f.points))&&seed%(theme==='coast'?2:5))continue;
   if(building.some(f=>distance(p,f.center)<30&&insidePolygon(p,f.points)))continue;
   const hit=nearestRoad(p,roads);if(hit.distance<roadWidth(hit.road?.tags)/2+5)continue;treePoints.push({...p,seed});
  }
 }
 if(urban&&profile.trees)for(const road of roads.filter(r=>!r.tags.highway?.includes('link')&&r.tags.highway!=='service')){
  for(let i=1;i<road.points.length;i++){const a=road.points[i-1],b=road.points[i],len=distance(a,b),h=headingBetween(a,b);if(len<32)continue;
   for(let d=16;d<len;d+=38){const p={x:a.x+(b.x-a.x)*d/len+Math.cos(h)*(roadWidth(road.tags)/2+1.3),y:a.y+(b.y-a.y)*d/len+Math.sin(h)*(roadWidth(road.tags)/2+1.3)};if(nearRoute(p)&&!building.some(f=>insidePolygon(p,f.points)))treePoints.push({...p,seed:hash(d+road.id)});}
  }
 }
 for(const p of treePoints){if(!clear(p))continue;const s=p.seed??hash(p.id),species=REGIONAL_SCENERY[style]?.tree;
  obstacles.push({x:p.x,y:p.y,radius:species?.22:.18});
  if(species){addRegionalTree(details,p,species,s);continue;}
  if(theme==='coast'&&s%3===0){
   const top=5+s%4;
   details.add('pole','#80674f',{...p,h:top/2},[.34,top,.34]);
   for(let j=0;j<10;j++){const a=j*2.4;details.add('tree','#477544',{x:p.x+Math.cos(a)*1.04,y:p.y+Math.sin(a)*1.04,h:top-.22+j%3*.23},[1.48,.23,.43],-a);}
   continue;
  }
  const height=4.6+s%30/10;details.add('pole','#75654d',{...p,h:height*.42},[.26,height*.84,.26]);
  for(let i=0;i<(mountain?4:7);i++){
   const angle=i*2.4+s%20/10,r=i===0?0:.64+((s+i*7)%11)*.063,k=mountain?1.7:1;
   const size=(.93+((s+3*i)%7)*.077)*k;
   details.add('tree',['#365d3c','#477544','#517c42'][(s+i)%3],
     {x:p.x+Math.cos(angle)*r,y:p.y+Math.sin(angle)*r,h:height-1.36+(i===0?1.62:((s+i*5)%7)*.19)},
     [size,size*(i===0?1.18:.86),size*.91],angle);
  }
  if(mountain&&s%2===0)details.add('tree','#477544',{x:p.x+2.1,y:p.y-1.4,h:1},[2.6,1.3,2.3]);
 }
 details.finish();
 buildTolls(renderer,tolls||[]);
 return footpaths;
}
function addRegionalTree(details,p,species,s){
 const height=(species==='norfolk'?13:species==='eucalyptus'?10:species==='alpine'?10:7)+(s%30)/10;
 details.add('pole',species==='eucalyptus'?'#bdbaa3':'#756f58',{...p,h:height*.45},[.42,height*.9,.42]);
 if(species==='norfolk'||species==='alpine'){
  for(let i=0;i<6;i++){const t=i/6,r=(species==='norfolk'?3.2:2.4)*(1-t*.83);details.add('cone',species==='norfolk'?'#9ec1af':'#99aea2',{...p,h:height*(.36+t*.6)},[r,height*.275,r],i*1.94+s%8);}
 }else{for(let i=0;i<7;i++){const angle=i*2.4+s%5,wide=species==='pohutukawa'?2.8:species==='eucalyptus'?2.1:1.9,x=p.x+Math.cos(angle)*wide*.65,y=p.y+Math.sin(angle)*wide*.65,h=height-1+(i%3)*.5;details.add('tree','#789367',{x,y,h},[wide,species==='pohutukawa'?1.45:2,wide*.85]);if(species==='pohutukawa'&&s%3===0&&i%2===0)details.add('flower','#a64d3f',{x,y,h:h+.75},[wide*.55,.28,wide*.45]);}}
}
function buildTolls(renderer,tolls){
 renderer.tollObjects=[];
 for(const g of tolls){
  const root=new THREE.Group();root.position.copy(renderer.local(g));root.rotation.y=-g.heading;
  const box=(size,pos,color)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(...size),material(color));m.position.set(...pos);m.castShadow=true;m.receiveShadow=true;root.add(m);return m;};
  box([12,.4,7],[0,5.4,0],'#d1d4c5');box([.4,5.4,.4],[-5.5,2.7,0],'#929c91');box([.4,5.4,.4],[5.5,2.7,0],'#929c91');box([1.3,2.4,2.6],[2.8,1.2,0],'#737e73');box([1.36,1.1,1.6],[2.8,1.7,0],'#24424b');
  for(const x of [-3.2,3.2])box([.5,.22,14],[x,.11,0],'#b4b8ad');
  const heading=new THREE.Mesh(new THREE.PlaneGeometry(5,.9),label(g.mode==='general'?'一般  /  通行券':'ETC  /  20 km/h',g.mode==='general'?'#1a784c':'#563e89'));heading.position.set(0,4.7,3.6);root.add(heading);
  const pivot=new THREE.Group();pivot.position.set(2.6,1.2,2.0);const bar=new THREE.Mesh(new THREE.BoxGeometry(5.4,.12,.12),material('#f1e8cf'));bar.position.x=-2.7;pivot.add(bar);for(let i=0;i<5;i++){const stripe=new THREE.Mesh(new THREE.BoxGeometry(.35,.13,.13),material('#df7159'));stripe.position.x=-.7-i;pivot.add(stripe);}root.add(pivot);
  const light=new THREE.Mesh(new THREE.CircleGeometry(.16,16),new THREE.MeshBasicMaterial({color:'#ed624e'}));light.position.set(-2.5,2.2,2.4);root.add(light);
  renderer.environmentGroup.add(root);renderer.tollObjects.push({gate:g,pivot,light});
 }
}
export function updateTollObjects(renderer,gates){for(const o of renderer.tollObjects||[]){const g=gates.find(g=>g.id===o.gate.id);if(!g)continue;o.pivot.rotation.z=-Math.max(g.opening||0,g.npcOpening||0)*Math.PI/2;o.light.material.color.set(g.state==='closed'&&g.npcOpening<.86?'#ed624e':'#67ffae');}}
