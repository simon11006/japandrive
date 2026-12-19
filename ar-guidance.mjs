import * as T from "./vendor/three.module.js";

import {roadWidth,nearestOnSegment} from './simulation.mjs';

// Resolve once per route segment rather than scanning the road network
// on each frame. Midpoints avoid the ambiguous nodes at ramp joins.
export function laneOffsetFor(roads){
  const cache=new WeakMap();
  return (a,b)=>{
    if(cache.has(a))return cache.get(a);
    const p={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
    let tags,best=8;
    for(const r of roads)for(let i=1;i<r.points.length;i++){
      const u=r.points[i-1],v=r.points[i];
      const hit=nearestOnSegment(p,u,v);
      if(hit.distance>=best)continue;
      const aligned=Math.abs((v.x-u.x)*(b.x-a.x)+(v.y-u.y)*(b.y-a.y));
      const score=hit.distance+2*(1-aligned/(Math.hypot(v.x-u.x,v.y-u.y)*Math.hypot(b.x-a.x,b.y-a.y)||1));
      if(score<best){tags=r.tags;best=score}
    }
    const lanes=parseInt(tags?.lanes,10);
    const width=roadWidth(tags);
    const single=lanes===1||width<5.3||(!lanes&&['1','yes','true','-1'].includes(tags?.oneway));
    const offset=!tags?1.45:single?0:width/2-width/(2*(lanes||2));
    cache.set(a,offset);
    return offset;
  };
}

// Route points are road centres in local east/south metres. Advance by
// distance, never by vertex count (map geometry has uneven spacing).
export function windshieldPath(route,state,offsetFor){
  const {position:p,heading,navInfo:nav}=state;
  if(!route?.length || !nav || nav.parking || state.gear<0 || state.look ||
    state.navZoom || state.rear || state.intro || !p) return [];
  const points=[];
  let along=0,started=false;
  const spacing=[7,11,16,23,32].map(d=>d*(1+Math.min(1,(state.speed||0)/25)));
  for(let i=nav.routeIndex;i>=0&&i+1<route.length&&points.length<spacing.length;i++){
    const a=route[i],b=route[i+1],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
    if(len<.001)continue;
    const u=dx/len,v=dy/len;
    if(!started){
      const d=Math.max(0,Math.min(len,(p.x-a.x)*u+(p.y-a.y)*v));
      if(Math.hypot(p.x-a.x-u*d,p.y-a.y-v*d)>7 || u*Math.sin(heading)-v*Math.cos(heading)<-.25)return [];
      along=-d;
      started=true;
    }
    while(spacing[points.length]<=along+len){
      const d=spacing[points.length]-along,offset=offsetFor?.(a,b)??1.45;
      points.push({ahead:spacing[points.length],x:a.x+u*d+v*offset,y:a.y+v*d-u*offset,heading:Math.atan2(u,-v)});
    }
    along+=len;
  }
  return points;
}

export function turnHint(nav){
  const m=nav?.maneuver,dir=m?.modifier||"";
  if(nav?.parking||m?.type==="arrive"||!(nav?.toTurn>=0&&nav.toTurn<=100))return "";
  const icon=dir==="uturn"?"↶":dir.includes("left")?"↰":dir.includes("right")?"↱":"";
  return icon && nav.toTurn<=8 && m.type==="turn" ? icon : icon?icon+"  "+Math.round(nav.toTurn)+" m":"";
}

// Anchor the optical cue to the next mapped junction. Keep the glyph above
// the road horizon, between mirror insets, even in a narrow portrait view.
export function hudPlacement(ndc,aspect,distance,lights=[]){
  if(!ndc || ndc.z>1 || ndc.z< -1 || Math.abs(ndc.x)>1.3)return null;
  const size=Math.min(aspect*.31,.113+.028*(1-Math.min(100,distance)/100));
  const limit=Math.max(0,(aspect<1.05?.16:.33)-size/(2*aspect));
  const x=T.MathUtils.clamp(ndc.x/2,-limit,limit);
  const y=T.MathUtils.clamp(ndc.y/2+.095,.067,aspect<1.05?.12:.16);
  // The signal always takes precedence. Try a small side-step before
  // suppressing the floating glyph (the road ribbon remains visible).
  for(const shift of [0,-.11,.11,-.18,.18]){
    const target=x+shift/aspect;
    if(Math.abs(target)>limit)continue;
    if(lights.every(p=>Math.abs(p.x/2-target)*aspect>size*.32+.034 ||
      Math.abs(p.y/2-y)>size*.48+.035))return {x:target,y,size};
  }
  return null;
}

// A single translucent arrow ribbon follows the same sampled turn as the
// intersection markings. Height comes from the road at each edge.
export function turnRibbon(path,local){
  const vertices=[];
  let previous;
  for(let i=0;i<path.length;i++){
    const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)];
    const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1;
    const width=i===path.length-1?0:i>=path.length-4?.82*(path.length-1-i)/3:.23;
    const edge=[-width,width].map(w=>local({x:path[i].x+dy*w/len,y:path[i].y-dx*w/len},
      .28).toArray());
    if(previous)for(const v of [previous[0],previous[1],edge[0],edge[0],previous[1],edge[1]])vertices.push(...v);
    previous=edge;
  }
  return vertices;
}

function drawTurn(c,modifier,distance){
  c.clearRect(0,0,384,384);
  c.save();
  c.translate(192,0);
  c.shadowColor="#042939";c.shadowBlur=11;
  c.lineJoin=c.lineCap="round";
  const u=modifier==="uturn";
  if(modifier.includes("left"))c.scale(-1,1);
  c.beginPath();
  if(u){
    c.moveTo(-62,182);c.lineTo(-62,91);c.bezierCurveTo(-62,9,62,9,62,91);
    c.lineTo(62,158);c.moveTo(19,116);c.lineTo(62,158);c.lineTo(105,116);
  }else{
    c.moveTo(-58,179);c.lineTo(-58,142);c.quadraticCurveTo(-58,83,4,83);
    c.lineTo(89,83);c.moveTo(43,37);c.lineTo(89,83);c.lineTo(43,129);
  }
  for(const [width,color] of [[46,"#063248cc"],[35,"#19dcea"],[19,"#edffff"]]){
    c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  c.restore();
  c.save();
  c.textAlign="center";c.font="bold 74px Arial, sans-serif";
  c.lineWidth=12;c.strokeStyle="#082939db";c.lineJoin="round";
  c.fillStyle="#f2ffff";c.shadowColor="#00384d";c.shadowBlur=9;
  c.strokeText(distance,192,273);c.fillText(distance,192,273);
  c.restore();
}

export class WindshieldGuide {
  constructor(scene,camera){
    this.group=new T.Group();
    scene.add(this.group);
    const shape=new T.Shape();
    shape.moveTo(-.72,-.54);
    for(const p of [[0,.26],[.72,-.54],[.72,.03],[0,1.02],[-.72,.03]])shape.lineTo(...p);
    const geometry=new T.ShapeGeometry(shape);
    geometry.rotateX(-Math.PI/2);
    this.arrows=Array.from({length:5},(_,i)=>{
      const arrow=new T.Mesh(geometry,new T.MeshBasicMaterial({color:0x36efff,transparent:true,
        opacity:.74-i*.07,depthWrite:false,side:T.DoubleSide,toneMapped:false}));
      // Lift the tip into view at the driver's shallow sight angle.
      const pivot=new T.Group();
      arrow.rotation.x=.065;
      pivot.add(arrow);this.group.add(pivot);
      return pivot;
    });
    this.ribbon=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({
      color:0x28e8ff,side:T.DoubleSide,transparent:true,opacity:.68,depthWrite:false,toneMapped:false}));
    this.group.add(this.ribbon);
    const canvas=document.createElement("canvas");
    canvas.width=canvas.height=384;
    this.ctx=canvas.getContext("2d");
    const map=new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace;
    this.label=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
      map,transparent:true,depthTest:false,depthWrite:false,toneMapped:false}));
    this.label.renderOrder=1000;
    camera.add(this.label);
    this.hide();
  }
  hide(){this.group.visible=this.label.visible=false;}
  show(route,state,local,camera,guides,signals=[]){
    this.hide();
    const path=windshieldPath(route,state,this.offsetFor);
    if(!path.length)return;
    const nav=state.navInfo,text=turnHint(nav);
    const guide=text && nav.turnPoint && nav.toTurn<=55 &&
      guides?.find(g=>g.point && Math.hypot(g.point.x-nav.turnPoint.x,g.point.y-nav.turnPoint.y)<.5);
    this.group.visible=true;
    this.ribbon.visible=!!guide;
    if(guide && this.current!==guide){
      this.current=guide;
      this.ribbon.geometry.dispose();
      this.ribbon.geometry=new T.BufferGeometry();
      this.ribbon.geometry.setAttribute("position",new T.Float32BufferAttribute(turnRibbon(guide.path,local),3));
    }
    camera.updateWorldMatrix(true,false);
    let previous;
    this.arrows.forEach((arrow,i)=>{
      const p=path[i];
      arrow.visible=!!p&&(!text||p.ahead<nav.toTurn-(guide?12:4));
      if(!arrow.visible)return;
      arrow.position.copy(local(p,.31));
      // Cull crowded chevrons near the horizon.
      const q=arrow.position.clone().project(camera);
      if(q.z>1||q.z< -1||previous&&Math.abs(previous.y-q.y)<.052){
        arrow.visible=false;
        return;
      }
      previous=q;
      arrow.rotation.y=-p.heading;
    });
    if(!text||!nav.turnPoint)return;
    const anchor=local(nav.turnPoint,.52).project(camera);
    const lights=[];
    for(const {heads} of signals)for(const {position} of heads){
      const projected=position.clone().project(camera);
      if(projected.z>=-1 && projected.z<=1 && Math.abs(projected.x)<1)lights.push(projected);
    }
    const placement=hudPlacement(anchor,camera.aspect,nav.toTurn,lights);
    if(!placement)return;
    if(text!==this.last){
      drawTurn(this.ctx,nav.maneuver.modifier,text.slice(1).trim());
      this.label.material.map.needsUpdate=true;
      this.last=text;
    }
    const h=2*Math.tan(camera.fov*Math.PI/360);
    this.label.position.set(placement.x*h*camera.aspect,placement.y*h,-1);
    this.label.scale.setScalar(placement.size*h);
    this.label.visible=true;
  }
}
