import {nearestOnSegment,roadWidth} from "./simulation.mjs";

// Lookup of separately mapped footways. A crossing or transverse path must
// never be interpreted as a pavement continuing along the other street.
export function sidewalkIndex(features){
  const cells=new Map(),size=20;
  for(const f of features){
    if(f.tags.footway!=="sidewalk")continue;
    for(let i=1;i<f.points.length;i++){
      const a=f.points[i-1],b=f.points[i],dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);
      if(!length)continue;
      const segment={a,b,dx:dx/length,dy:dy/length,width:parseFloat(f.tags.width)};
      for(let x=Math.floor((Math.min(a.x,b.x)-5)/size);x<=Math.floor((Math.max(a.x,b.x)+5)/size);x++)
        for(let y=Math.floor((Math.min(a.y,b.y)-5)/size);y<=Math.floor((Math.max(a.y,b.y)+5)/size);y++){
          const key=x+":"+y;
          if(!cells.has(key))cells.set(key,[]);
          cells.get(key).push(segment);
        }
    }
  }
  return (edge,nx,ny)=>{
    const nearby=cells.get(Math.floor(edge.x/size)+":"+Math.floor(edge.y/size))||[];
    let best=Infinity,width=0;
    for(const s of nearby){
      if(Math.abs(nx*s.dx+ny*s.dy)>.46)continue;
      const {distance,point}=nearestOnSegment(edge,s.a,s.b);
      const outward=(point.x-edge.x)*nx+(point.y-edge.y)*ny;
      if(distance>4.5||distance>=best||outward<-.45)continue;
      best=distance;
      width=outward+(s.width||1.8)/2;
    }
    return width?Math.min(4.4,Math.max(1.35,width)):0;
  };
}

// Positive offset is the left side of the way in map coordinates.
export function sidewalkWidth(tags,side,mapped,urban,regional){
  const kind=tags.highway||"";
  if(kind.startsWith("motorway")||tags.foot==="no")return 0;
  const key=side>0?"left":"right";
  const value=tags["sidewalk:"+key]??tags["sidewalk:both"]??tags.sidewalk;
  if(["no","none","false",side>0?"right":"left"].includes(value))return 0;
  const specified=parseFloat(tags["sidewalk:"+key+":width"]??tags["sidewalk:both:width"]??tags["sidewalk:width"]);
  if(specified>0)return Math.min(5,specified);
  if(mapped)return mapped;
  const main=["primary","secondary","tertiary"].includes(kind);
  if(value || ((urban||regional) && (roadWidth(tags)>=5||main||tags.oneway==="yes") &&
     !["service","living_street","track","trunk","trunk_link"].includes(kind))){
    return urban && main?3.1:urban?2.35:1.75;
  }
  return 0;
}
