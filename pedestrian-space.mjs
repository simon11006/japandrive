import {distance,nearestOnSegment} from "./simulation.mjs";

// World-space disc reservations, in metres. Use small cells instead of
// comparing every person with every roadside object on every frame.
export class FootSpace {
  cells=new Map();
  insert(p,r){
    const x=Math.floor(p.x/2),y=Math.floor(p.y/2),k=x+":"+y;
    if(!this.cells.has(k))this.cells.set(k,[]);
    this.cells.get(k).push({p,r});
  }
  clear(a,b=a,r=.31,ignore=null){
    const x=Math.floor(a.x/2),y=Math.floor(a.y/2);
    const span=1+Math.floor(distance(a,b)/2);
    for(let i=x-span;i<=x+span;i++)for(let j=y-span;j<=y+span;j++){
      const cell=this.cells.get(i+":"+j);
      if(!cell)continue;
      for(const o of cell){
        if(o.p===ignore)continue;
        const gap=r+o.r;
        if((a===b?distance(a,o.p):nearestOnSegment(o.p,a,b).distance)<gap)return false;
      }
    }
    return true;
  }
}

// Sample around trunks and poles within the usable width of each strip.
// If the gap is too narrow, split the path rather than bridging the obstacle.
export function sidewalkDetours(lines,space,accessible){
  const result=[];
  for(const line of lines){
    let run=[],shift=0;
    for(let i=1;i<line.length;i++){
      const a=line[i-1],b=line[i],len=distance(a,b);
      if(len<.01)continue;
      const count=Math.ceil(len/.55),nx=(b.y-a.y)/len,ny=(a.x-b.x)/len;
      for(let j=i===1?0:1;j<=count;j++){
        const t=j/count,x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;
        const last=run.at(-1);
        const options=[0,.18,-.18,.36,-.36,.54,-.54,.72,-.72,.9,-.9,1.08,-1.08];
        const low=b.low??-.45,high=b.high??.45;
        let best=null,cost=Infinity;
        for(const d of options){
          const price=Math.abs(d)+Math.abs(d-shift)*1.6;
          if(price>=cost||d<low||d>high)continue;
          const p={x:x+d*nx,y:y+d*ny};
          if(!space.clear(last||p,p,.34)||(d!==0&&!accessible(p)))continue;
          const ahead={x:p.x+(b.x-a.x)/len*.85,y:p.y+(b.y-a.y)/len*.85};
          best={...p,shift:d};cost=price+(space.clear(p,ahead,.34)?0:2);
          if(cost===0)break;
        }
        if(!best){
          if(run.length>1)result.push(run);
          run=[];shift=0;
        }else{
          shift=best.shift;
          run.push(best);
        }
      }
    }
    if(run.length>1)result.push(run);
  }
  return result;
}
