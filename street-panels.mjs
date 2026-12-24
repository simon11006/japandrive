import {Color} from './vendor/three.module.js';

// Street fittings use the painted bumper as their surface. A station gives
// lateral position (0 = centre, 1 = fender), lower and upper heights in metres.
// Keep these in the trim batch so a new face doesn't cost extra draw calls.
export const black='#0c1219',charcoal='#29333e',slate='#506071',silver='#a4b2be';
export const bright='#e1ebf0',ice='#edfaff',reflector='#8298ab',amber='#e49a41';
const mix=(a,b,t)=>a+(b-a)*t;

// Bake the reflector gradient into the same vertices as the lens.
function gradient(...hex){
  const colors=hex.map(c=>new Color(c));
  return (_,v)=>{
    const t=v*(colors.length-1),i=Math.min(colors.length-2,Math.floor(t));
    return colors[i].clone().lerp(colors[i+1],t-i);
  };
}
export const garnet='#6d0816',ruby='#e52e39';
const finish=new Map([
  [silver,gradient('#536370','#e8f3fb','#788996')],
  [reflector,gradient('#cadce9','#8194ab','#344657')],
  [slate,gradient('#1f2931','#728190','#384552')],
  [bright,gradient('#a5bbcb','#f4fcff','#94a8b8')],
  [charcoal,gradient('#1a222c','#374453','#141920')],
  [black,gradient('#212a33','#070a0e','#080c10')],
  [garnet,gradient('#3c0616','#941024','#530714')],
  [ruby,gradient('#9d0d1a','#f34343','#8c0916')],
  [amber,gradient('#b36b22','#ffd486','#8c521e')]
]);

export function panels({cap,trim,signals,top,racing},end,side){
  const point=(q,h,depth)=>cap(end,side*q,(h-.19)/(top-.19),depth);
  function surface(batch,color,depth,...stations){
    for(let i=1;i<stations.length;i++){
      const [a,b,c]=stations[i-1], [x,y,z]=stations[i];
      const cols=Math.ceil((x-a)/(x>.87?.062:.105));
      const shade=finish.get(color);
      const rows=Math.max(shade?2:1,Math.ceil(Math.max(c-b,z-y)/.105));
      batch.patch(cols,rows,(u,v)=>{
        const bevel=shade?.004*4*v*(1-v):0;
        return point(mix(a,x,u),mix(mix(b,y,u),mix(c,z,u),v),depth+bevel);
      },side!==end,shade||color);
    }
  }
  const panel=(color,...shape)=>surface(trim,color,...shape);
  const bar=(color,d,a,b,y,h,slope=0)=>panel(color,d,[a,y-h/2,y+h/2],[b,y+slope-h/2,y+slope+h/2]);
  // Overlay a live flasher on exactly the same lens. The renderer mirrors
  // the lit instance for a left turn, so build that geometry just once.
  function indicator(a,b,y,h,slope=0){
    if(racing)return bar(ice,.031,a,b,y,h,slope);
    bar(amber,.031,a,b,y,h,slope);
    if(side>0)surface(signals,null,.04,[a,y-h/2,y+h/2],[b,y+slope-h/2,y+slope+h/2]);
  }
  function oval(color,d,q,h,rx,ry,tilt=0){
    trim.patch(16,4,(u,v)=>{
      const angle=Math.PI*u;
      const x=-Math.cos(angle),y=Math.sin(angle)*(2*v-1);
      return point(q+rx*x,h+ry*y+tilt*x,d+.008*(1-x*x-y*y));
    },side!==end,finish.get(color)||color);
  }
  return {point,surface,panel,bar,oval,indicator};
}
