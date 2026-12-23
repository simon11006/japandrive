import {fitStreetRear,rearProfile} from './street-rear.mjs';
import {fitStreetFront} from './street-front.mjs';
import {makeVehicleBody} from './vehicle-body.mjs';
export {fleet} from './traffic-fleet.mjs';

const graphite='#36414b',rubber='#12191f',chrome='#c0c9cf';
const mix=(a,b,t)=>a+(b-a)*t;

export function makeTrafficCar(kind='sedan',color='#ffffff',japan=true){
  return makeVehicleBody(kind,{color,streetRear:rearProfile[kind],streetTrim:parts=>streetEquipment(parts,japan)});
}

// The grille, covers and flashers follow the same bumper surface as the
// paint. Only the clear portion lights amber when a driver signals.
function streetEquipment({kind,cap,trim,brakes,signals,screen,pane,edgeWidth,
  W,L,limit,shoulder,fastback,tall,pickup,truck,height,length,axle,arch},japan){
  const utility=pickup||truck;
  const rails=kind==='wagon'||kind==='suv';
  fitStreetFront({kind,cap,trim,signals,top:shoulder(-limit),W});
  const top=shoulder(limit);
  fitStreetRear({kind,cap,trim,signals,brakes,top,screen,W});
  for(const s of [-1,1]){
    // An inset hood seam and a gently rising lower door crease.
    if(!truck)trim.patch(1,12,(u,v)=>{
      const z=mix(-limit,-length*(tall?.35:kind==='coupe'?.291:.31),v);
      const q=.702+.125*v+.008*u;
      return [s*q*edgeWidth(z,shoulder(z)),shoulder(z)+.044*(1-q*q)+.005,z];
    },s>0,graphite);
    // Ordinary sills, chrome window surround and optional roof rails.
    const sill=axle-arch-.048;
    trim.patch(9,1,(u,v)=>{
      const z=mix(-sill,sill,u),y=.226+.043*v;
      return [s*(edgeWidth(z,y)+.006),y,z];
    },s>0,rails||utility?rubber:graphite);
    trim.patch(14,1,(u,v)=>pane(s,u,.012+.019*v,.012),s>0,chrome);
    if(rails){
      const end=kind==='wagon'?.315:.263;
      const a=-length*.098,b=length*end;
      for(const z of [a,b])trim.box(rubber,s*(W-.318),height-.012,z,.058,.069,.166);
      trim.box(graphite,s*(W-.318),height+.022,(a+b)/2,.044,.031,b-a+.125);
    }
  }
  if(!fastback&&!utility){
    // The blade is mapped onto the glass, including its curvature.
    trim.patch(8,1,(u,v)=>screen(1,-.55+u*.72,.115+.032*v+.033*u,.013),false,rubber);
    trim.patch(5,1,(u,v)=>screen(1,-.24+u*.32,.068+.048*v+.061*u,.016),false,graphite);
  }
  if(pickup){
    for(const s of [-1,1])trim.box(graphite,s*(W-.044),.29,.049,.103,.061,1.998);
  }
  const {plate}=rearProfile[kind];
  const mount=cap(1,0,(plate-.19)/(top-.19));
  fitPlates(trim,L,japan,kind,mount);
}

// Stylised, non-identifying registration marks. A Japanese kei car has
// yellow plates on both ends, independent of the interface language.
function fitPlates(trim,L,japan,kind,mount){
  const plate=japan&&kind==='kei'?'#f6c731':'#edf0e9';
  const ink=japan?'#234b40':'#232d42';
  const height=japan?.166:.142;
  const marks={coupe:'8612',hatch:'3891',sedan:'7032',suv:'1285',van:'5278',
    wagon:'4317',pickup:'6592',kei:'3174',truck:'2856'}[kind];
  const segments=[63,6,91,79,102,109,125,7,127,111];
  for(const end of [-1,1]){
    const y=end<0?.482:mount[1],base=end<0?L:mount[2];
    const pad=(color,x,dy,z,w,h,d)=>trim.box(color,end*x,y+dy,end*(base+z),w,h,d);
    pad(rubber,0,0,.006,.37,height+.029,.043);
    pad(plate,0,0,.03,.337,height,.01);
    trim.closeUp(()=>{
      if(japan)for(let j=0;j<5;j++)pad(ink,(j-2)*.026,.051,.036,.018,.012,.003);
      for(const s of [-1,1]){
        pad(graphite,s*.132,.044,.036,.009,.009,.004);
      }
      const mid=japan?-.015:0;
      for(let i=0;i<4;i++){
        const x=[-.086,-.038,.038,.086][i],mask=segments[marks[i]];
        const bar=(bit,dx,dy,w,h)=>{if(mask&bit)pad(ink,x+dx,mid+dy,.036,w,h,.003)};
        bar(1,0,.032,.032,.009);
        bar(2,.013,.016,.009,.032);
        bar(4,.013,-.016,.009,.032);
        bar(8,0,-.032,.032,.009);
        bar(16,-.013,-.016,.009,.032);
        bar(32,-.013,.016,.009,.032);
        bar(64,0,0,.032,.009);
      }
      pad(ink,0,mid,.036,.019,.008,.003);
    });
  }
}
