import {roadsideSpace} from './junctions.mjs';
import {sampleRoute} from './road-markings.mjs';
import {nearestOnSegment,headingBetween,roadWidth,distance} from './simulation.mjs';
import {mappedSpeedLimit} from './driving-rules.mjs';

// Road text is a property of the map. Never pass it through the UI translator.
export function planSigns(course,roads){
 const {route,country}=course;
 if(course.race||!route?.length)return [];
 const clear=roadsideSpace(roads),out=[];
 const total=route.slice(1).reduce((d,p,i)=>d+distance(p,route[i]),0);
 const match=p=>{
   let best=Infinity,road,h;
   for(const r of roads)for(let i=1;i<r.points.length;i++){
     const a=r.points[i-1],b=r.points[i],d=nearestOnSegment(p,a,b).distance;
     if(d>=best)continue;
     const heading=headingBetween(a,b),score=d+2*(1-Math.abs(Math.cos(heading-p.heading)));
     if(score<best){best=score;road=r;h=heading}
   }
   return {road,h};
 };
 const place=(s,p,road,data)=>{
   for(const extra of [1,1.5,2.2,3]){
     const offset=roadWidth(road.tags)/2+extra;
     const q={x:p.x-Math.cos(p.heading)*offset,y:p.y-Math.sin(p.heading)*offset};
     if(!clear(q,.75)||out.some(o=>distance(o,q)<16))continue;
     out.push({...q,heading:p.heading,at:s,...data});return true;
   }
   return false;
 };
 let prior,last=-500,lastPanel=-140;
 for(let s=18;s<total-5;s+=10){
   const p=sampleRoute(route,s),{road,h}=match(p);
   if(!road)continue;
   const limit=mappedSpeedLimit(road.tags,p.heading,h,country);
   if(limit.value&&(limit.value!==prior||s-last>300)&&s-last>25){
     if(place(s,p,road,{kind:'speed',limit:limit.value,training:limit.training})){
       prior=limit.value;last=s;
     }
     continue;
   }
   const next=course.maneuvers?.find(m=>m.atDistance>s+23&&m.atDistance<s+68&&m.maneuver.type!=='continue'&&m.maneuver.type!=='depart');
   if(!next&&s-lastPanel<210||s-lastPanel<85)continue;
   const after=next?match(sampleRoute(route,Math.min(total,next.atDistance+14))).road:road;
   const jp=country==='JP',dest=next?.maneuver.type==='arrive';
   const freeway=road.tags.highway.startsWith('motorway');
   const name=after?.tags.name||'';
   const native=jp?/[ぁ-ヿ一-鿿]/.test(name):/[A-Za-z]/.test(name);
   const text=dest?(jp?'駐車場':'Parking'):next?.maneuver.type==='off ramp'?'出口':
    next?.maneuver.type==='merge'?'本線 合流':native?name:jp?'市街地':'Town centre';
   const mod=next?.maneuver.modifier||'';
   const arrow=mod.includes('left')?'←':mod.includes('right')?'→':'↑';
   if(place(s,p,road,{kind:'guide',text,arrow,green:freeway||!jp}))lastPanel=s;
 }
 return out;
}
