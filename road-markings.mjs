import {turnPose,distance,forward,headingBetween,nearestOnSegment,roadWidth} from './simulation.mjs';

export function stripPolygon(a,b,width) {
  const length=distance(a,b);if(length<1e-6)return [];
  const x=(b.y-a.y)/length*width/2,y=-(b.x-a.x)/length*width/2;
  return [{x:a.x-x,y:a.y-y},{x:a.x+x,y:a.y+y},{x:b.x+x,y:b.y+y},{x:b.x-x,y:b.y-y}];
}
export function approachMarkings(approach, crossingStyle='zebra') {
  const f=forward(approach.heading),r={x:Math.cos(approach.heading),y:Math.sin(approach.heading)};
  const point=(side,ahead)=>({x:approach.stop.x+r.x*side+f.x*ahead,y:approach.stop.y+r.y*side+f.y*ahead});
  const left=-approach.width/2+.2,right=approach.oneway?approach.width/2-.2:-.12;
  const stop=stripPolygon(point(left,0),point(right,0),.6),backing=stripPolygon(point(left,0),point(right,0),.86);
  const crossing=[];
  if(crossingStyle==='parallel'){
    for(const ahead of [1.6,4.5])crossing.push(stripPolygon(point(-approach.width/2+.2,ahead),point(approach.width/2-.2,ahead),.18));
  }else for(let x=-approach.width/2+.4;x<approach.width/2-.35;x+=.95)
    crossing.push([point(x,1.6),point(Math.min(x+.5,approach.width/2-.2),1.6),point(Math.min(x+.5,approach.width/2-.2),4.5),point(x,4.5)]);
  return {stop,backing,crossing};
}
export function sampleRoute(route,along) {
  for(let i=1;i<route.length;i++){
    const a=route[i-1],b=route[i],len=distance(a,b);if(len<.01)continue;
    if(along<=len){const t=Math.max(0,along/len);return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,heading:headingBetween(a,b)};}
    along-=len;
  }
  return {...route.at(-1),heading:headingBetween(route.at(-2),route.at(-1))};
}
export function maneuverGuides(route,steps,roads) {
  if(route.length<2)return [];
  const inLane=(p,left=false)=>{
    let near={distance:Infinity};for(const road of roads)for(let i=1;i<road.points.length;i++){
      const hit=nearestOnSegment(p,road.points[i-1],road.points[i]);if(hit.distance<near.distance)near={...hit,road};
    }
    const oneway=['yes','1','-1'].includes(near.road?.tags.oneway);
    const offset=left&&near.road&&leftLanes(near.road.tags,Math.cos(p.heading-headingBetween(near.road.points[0],near.road.points.at(-1)))<0).length?roadWidth(near.road.tags)*(.5-.5/Number(near.road.tags.lanes)):oneway||Number(near.road?.tags.lanes)===1||roadWidth(near.road?.tags)<5.3?0:Math.min(1.65,roadWidth(near.road?.tags)*.23);
    return {...p,x:p.x-Math.cos(p.heading)*offset,y:p.y-Math.sin(p.heading)*offset};
  };
  return steps.filter(s=>s.maneuver.type!=='depart'&&s.maneuver.modifier&&s.maneuver.modifier!=='straight'&&s.atDistance>10).map(s=>{
    const modifier=s.maneuver.modifier,turn=modifier.includes('left')?-1:1;
    const position=inLane(sampleRoute(route,s.atDistance-14),turn<0);
    const entry=inLane(sampleRoute(route,s.atDistance-8),turn<0),exit=inLane(sampleRoute(route,s.atDistance+9));
    const center=sampleRoute(route,s.atDistance),path=[];
    for(let i=0;i<=24;i++){
      const t=i/24,u=1-t;
      if(!modifier.includes("uturn")){path.push(turnPose(entry,exit,t));continue;}
      path.push({x:u*u*entry.x+2*u*t*center.x+t*t*exit.x,y:u*u*entry.y+2*u*t*center.y+t*t*exit.y});
    }
    return {position,modifier,turn,path,point:s.point??center};
  });
}

// Map geometry is in way order. Left-hand traffic travels forward in the
// positive-offset lanes. Avoid drawing a second divider over the centre.
export function laneLayout(tags,country="JP"){
  const width=roadWidth(tags);
  const oneWay=["yes","1","-1","true"].includes(tags.oneway)||
    (tags.oneway!=="no"&&(tags.junction==="roundabout"||tags.highway==="motorway"));
  const lanes=Math.min(10,Math.max(1,parseInt(tags.lanes,10)||2));
  const forward=parseInt(tags["lanes:forward"],10);
  const backward=parseInt(tags["lanes:backward"],10);
  const split=backward|| (forward ? lanes-forward : Math.floor(lanes/2));
  const marked=tags.lane_markings!=="no"&&tags.highway!=="service";
  const divided=marked&&!oneWay&&width>=5.3&&lanes>=2&&split>0&&split<lanes;
  const offset=i=>width*(i/lanes-.5);
  const separators=[];
  if(marked&&(lanes>2||oneWay&&tags.lanes)){
    for(let i=1;i<lanes;i++)if(!divided||i!==split)separators.push(offset(i));
  }
  const restricted=tags.overtaking==="no"||tags["overtaking:both"]==="no";
  const yellow=restricted&&(country==="JP"||country==="NZ");
  const double=country==="AU"&&(restricted||lanes>2);
  const solid=restricted||lanes>2||width>=12;
  return {separators,center:divided?{offset:offset(split),yellow,double,solid}:null};
}

// Preserve marking phase through dense map vertices.
export function dashSpans(start,length,period,paint){
  const spans=[];
  for(let i=-(start%period);i<length;i+=period){
    if(i+paint>0)spans.push([Math.max(0,i),Math.min(i+paint,length)]);
  }
  return spans;
}

// Read lane indications in travel order. A shared left/through lane isn't exclusive.
export function leftLanes(tags,reverse=false){
 const n=Number(tags.lanes);
 if(!(n>=2)||tags.lane_markings==='no'||tags.highway==='service')return [];
 const one=['yes','1','true','-1'].includes(tags.oneway);
 if(one&&reverse!==(tags.oneway==='-1'))return [];
 const raw=tags[reverse?'turn:lanes:backward':'turn:lanes:forward']??(one?tags['turn:lanes']:null);
 if(!raw)return [];
 const fields=raw.split('|');
 if(fields.length<2||fields.length>n||fields.every(f=>f==='left'))return [];
 return fields.flatMap((f,i)=>f==='left'?[i]:[]);
}
export function leftLanePaint(roads){
 const arrows=[],lines=[];
 for(const {points,tags} of roads)for(const reverse of [false,true]){
   const lanes=leftLanes(tags,reverse);
   if(!lanes.length||points.length<2)continue;
   const path=reverse?points:[...points].reverse();
   const length=path.slice(1).reduce((d,p,i)=>d+distance(path[i],p),0);
   const width=roadWidth(tags),lane=width/Number(tags.lanes);
   if(length<11||lane<2.3)continue;
   const point=(s,index)=>{
     const p=sampleRoute(path,s),heading=p.heading+Math.PI,offset=lane*index-width/2;
     return {x:p.x+Math.cos(heading)*offset,y:p.y+Math.sin(heading)*offset,heading};
   };
   for(const i of lanes){
     for(const s of [Math.min(16,length-3),33])if(s<length-2)
       arrows.push({position:point(s,i+.5),turn:-1,modifier:'left'});
     if(lanes.includes(i+1))continue;
     for(let s=8;s<Math.min(28,length)-.1;s++){
       lines.push(stripPolygon(point(s,i+1),point(Math.min(length,s+1),i+1),.14));
     }
   }
 }
 return {arrows,lines};
}
