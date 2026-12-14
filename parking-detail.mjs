import {insidePolygon,vehicleCorners,nearestOnSegment,roadWidth} from './simulation.mjs';
import {fleet} from './traffic-model.mjs';

export function parkingNeighbours(goal,roads,features,route=[],waterAt){
 const spaces=[],buildings=features.filter(f=>f.tags.building);
 const lot=features.find(f=>f.tags.amenity==='parking'&&insidePolygon(goal.center,f.points))?.points||goal.lotPoints;
 if(!lot)return spaces;
 const clear=p=>insidePolygon(p,lot)&&!waterAt?.(p)&&!buildings.some(f=>insidePolygon(p,f.points))
  &&!roads.some(r=>r.points.some((b,i)=>i&&nearestOnSegment(p,r.points[i-1],b).distance<roadWidth(r.tags)/2+.35))
  &&!route.some((b,i)=>i&&nearestOnSegment(p,route[i-1],b).distance<2.2);
 // For irregular lots, also consider a second row behind the goal.
 for(const row of [0,1])for(const side of [-1,1])for(let i=1;i<=5;i++){
  const offset=side*(goal.width/2+1.55+(i-1)*2.85),heading=goal.heading;
  const center={x:goal.center.x+Math.cos(heading)*offset+Math.sin(heading)*row*6.3,y:goal.center.y+Math.sin(heading)*offset-Math.cos(heading)*row*6.3};
  const points=vehicleCorners({...center,heading},{width:2.75,length:5.5});
  if(![center,...points,...points.map((p,k)=>({x:(p.x+points[(k+1)%4].x)/2,y:(p.y+points[(k+1)%4].y)/2}))].every(clear))continue;
  const model=['sedan','kei','suv','van'][spaces.length%4],[length,width]=fleet[model];
  const car=(i===4||i===1&&spaces.length>1)?null:{...center,model,heading:heading+(side>0?Math.PI:0),width,length,speed:0,parked:true,color:['#e8e8e5','#80949d','#283747','#a03838'][spaces.length%4]};
  spaces.push({points,center,heading,target:false,car});
  if(spaces.length>=10)return spaces;
 }
 return spaces;
}
