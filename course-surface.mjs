// Build a cut/fill road corridor over DEM terrain. Car, road, parking and
// scenery all use this same height field; there is no independent car offset.
import {nearestOnSegment,distance} from './simulation.mjs';
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};

// The E58 approach is a condensed town laid over steep, unrelated terrain.
// Give the whole street grid one bench, then grade along the entry axis.
// Its footprint includes the 25 m terrain triangles beside both curbs.
function entryProfile(terrain,roads){
 const streets=roads.filter(r=>r.id?.toString().startsWith('town-0-'));
 const ramp=roads.find(r=>r.id==='practice-entry')?.points;
 const merge=roads.find(r=>r.id==='practice-acceleration')?.points;
 if(!streets.length||!ramp?.[1]||!merge?.length)return null;
 const start=ramp[0],gate=ramp[1],end=merge.at(-1);
 const length=distance(start,gate);
 if(!length)return null;
 const ux=(gate.x-start.x)/length,uy=(gate.y-start.y)/length;
 const station=p=>(p.x-start.x)*ux+(p.y-start.y)*uy;
 const finish=station(end),descent=finish-70;
 if(descent<=length+55)return null;
 const blocks=streets.flatMap(r=>r.points);
 const city=blocks.map(p=>terrain(p)).sort((a,b)=>a-b)[Math.floor(blocks.length/2)];
 const join=terrain(end);
 const booth=Math.min(join+(descent-length-55)*.032,city+4,terrain(gate));
 const base=Math.min(city,booth);
 const segments=[...streets.map(r=>r.points),ramp,merge].flatMap(points=>
   points.slice(1).map((b,i)=>[points[i],b]));
 // Keep the blend clear of the destination streets across the valley.
 const core=52,outer=94,points=blocks.concat(ramp,merge);
 const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
 const x0=Math.min(...xs)-outer,x1=Math.max(...xs)+outer;
 const y0=Math.min(...ys)-outer,y1=Math.max(...ys)+outer;
 return (p,original)=>{
   if(p.x<x0||p.x>x1||p.y<y0||p.y>y1)return original;
   const s=station(p);
   if(s>=finish)return original;
   let d=outer;
   for(const [a,b] of segments)d=Math.min(d,nearestOnSegment(p,a,b).distance);
   if(d>=outer)return original;
   const h=base+(booth-base)*smooth((s+210)/200)
     +(join-booth)*smooth((s-length-55)/(descent-length-55));
   const weight=(1-smooth((d-core)/(outer-core)))*(1-smooth((s-descent)/(finish-descent)));
   return original+(h-original)*weight;
 };
}
export function courseElevation(terrain,roads,tolls=[],parking){
 // The overseas DEM has already been smoothed over a continuous grid. A
 // second, per-way filter would create artificial ramps between OSM ways.
 if(terrain.data?.near){
  const pads=tolls.map(g=>({...g,height:terrain(g),inner:42,outer:120}));
  if(parking)pads.push({...parking.center,height:terrain(parking.center),inner:18,outer:110});
  return p=>{let h=terrain(p);for(const pad of pads){const blend=1-smooth((distance(p,pad)-pad.inner)/(pad.outer-pad.inner));h=h*(1-blend)+pad.height*blend;}return h;};
 }
 const segments=[],grid=new Map(),cell=100,key=(x,y)=>`${x}:${y}`,vertices=new Map();
 const vertex=(p,h)=>{const k=p.x.toFixed(2)+':'+p.y.toFixed(2);if(!vertices.has(k))vertices.set(k,{total:0,count:0});const v=vertices.get(k);v.total+=h;v.count++;return v;};
 for(const r of roads){
  const points=r.points,heights=points.map(p=>terrain(p));
  // Short undulations in a DEM are not an engineered road profile.
  const smoothed=points.map((p,i)=>{let sum=0,total=0;for(let j=Math.max(0,i-8);j<=Math.min(points.length-1,i+8);j++){const d=distance(p,points[j]);if(d>65)continue;const w=1-d/70;sum+=heights[j]*w;total+=w;}return sum/total;});
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],radius=r.tags.highway?.startsWith('motorway')?52:32;
   const s={a,b,va:vertex(a,smoothed[i-1]),vb:vertex(b,smoothed[i]),radius};segments.push(s);
   for(let x=Math.floor((Math.min(a.x,b.x)-radius)/cell);x<=Math.floor((Math.max(a.x,b.x)+radius)/cell);x++)for(let y=Math.floor((Math.min(a.y,b.y)-radius)/cell);y<=Math.floor((Math.max(a.y,b.y)+radius)/cell);y++){
    const k=key(x,y);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(s);
   }
  }
 }
 for(const s of segments){s.ha=s.va.total/s.va.count;s.hb=s.vb.total/s.vb.count;}
 const pads=tolls.map(g=>({x:g.x,y:g.y,height:terrain(g),inner:42,outer:95}));
 const entry=entryProfile(terrain,roads);
 if(parking)pads.push({...parking.center,height:terrain(parking.center),inner:18,outer:48});
 return p=>{
  let height=terrain(p),weight=0,total=0,blend=0;
  // Blend overlapping road corridors continuously. Picking only the nearest
  // independently smoothed way made a vertical step at split OSM junctions.
  for(const s of grid.get(key(Math.floor(p.x/cell),Math.floor(p.y/cell)))||[]){
   const hit=nearestOnSegment(p,s.a,s.b),d=hit.distance;if(d>=s.radius)continue;
   const w=(1-smooth(d/s.radius))**2/(4+d*d);
   total+=(s.ha+(s.hb-s.ha)*hit.t)*w;weight+=w;
   blend=Math.max(blend,1-smooth((d-s.radius*.6)/(s.radius*.4)));
  }
  if(weight>0)height=height*(1-blend)+total/weight*blend;
  for(const pad of pads){const blend=1-smooth((distance(p,pad)-pad.inner)/(pad.outer-pad.inner));height=height*(1-blend)+pad.height*blend;}
  return entry?entry(p,height):height;
 };
}
