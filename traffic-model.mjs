import {makeVehicleBody} from './vehicle-body.mjs';
export {fleet} from './traffic-fleet.mjs';

const graphite='#36414b',rubber='#12191f',chrome='#c0c9cf';
const mix=(a,b,t)=>a+(b-a)*t;

export function makeTrafficCar(kind='sedan',color='#ffffff',japan=true){
  return makeVehicleBody(kind,{color,streetTrim:parts=>streetEquipment(parts,japan)});
}

// The grille, covers and flashers follow the same bumper surface as the
// paint. Only the clear portion lights amber when a driver signals.
function streetEquipment({kind,cap,trim,brakes,signals,strip,screen,pane,edgeWidth,
  W,L,limit,shoulder,fastback,tall,pickup,truck,height,length,axle,arch},japan){
  const utility=pickup||truck;
  const rails=kind==='wagon'||kind==='suv';
  const upright=tall||pickup;
  const fy=shoulder(-limit)-(tall?.205:.16);
  const ry=shoulder(limit)-(truck?.403:upright?.21:.156);
  const inward=truck?.46:upright?.661:kind==='wagon'?.365:fastback?.41:.503;
  const rise=truck?0:upright?-.028:kind==='hatch'?-.043:.033;
  const grille=tall||utility?.531:fastback?.341:.408;
  for(const s of [-1,1]){
    // Red lamp housing, a separate inset reversing lens, and light guides.
    const tallLamp=upright&&!truck;
    const lampH=tallLamp?.326:truck?.187:.163;
    strip(trim,rubber,1,s,inward,.968,ry,ry+rise,lampH,.012);
    strip(trim,'#961928',1,s,inward+.011,.953,ry,ry+rise,lampH-.014,.017);
    strip(brakes,null,1,s,inward+.027,.936,ry+.036,ry+rise+.036,.051,.023);
    if(tallLamp){
      strip(brakes,null,1,s,.7,.934,ry+.10,ry+rise+.09,.044,.023);
      strip(brakes,null,1,s,.705,.937,ry-.092,ry+rise-.079,.042,.023);
    }else{
      strip(trim,'#d1cfc3',1,s,inward+.029,inward+.158,ry-.031,ry+rise*.28-.031,.033,.024);
    }
    const flashStart=tallLamp?.722:.707;
    const flashY=ry-(tallLamp?.022:.032);
    strip(trim,'#d7c8af',1,s,flashStart,.934,flashY+rise*.65,flashY+rise,.041,.024);
    // Hood seam, dark radiator surround, bright horizontal grille blades.
    strip(trim,rubber,-1,s,0,grille,fy-.047,fy-.029,upright?.229:.137,.01);
    const blades=upright?4:2;
    for(let n=0;n<blades;n++){
      const y=fy+.005-n*.041;
      strip(trim,n===0?chrome:graphite,-1,s,0,grille-.008,y,y+.016,.014,.016);
    }
    const tip=fy+(upright?.022:fastback?.074:.051);
    strip(trim,rubber,-1,s,grille,.961,fy,tip,upright?.188:.146,.014);
    strip(trim,'#8796a3',-1,s,grille+.016,.94,fy,tip,upright?.146:.111,.018);
    strip(trim,'#eff7ff',-1,s,grille+.039,.915,fy+.032,tip+.037,.027,.026,.007);
    for(let i=0;i<2;i++){
      const q=grille+.043+i*.126;
      strip(trim,'#dae8f1',-1,s,q,q+.091,fy-.02,fy-.01,.051,.024);
    }
    strip(trim,'#e4bd7c',-1,s,.814,.931,tip-.034,tip-.028,.036,.026);
    if(s>0){
      strip(signals,null,1,s,flashStart,.934,flashY+rise*.65,flashY+rise,.047,.029);
      strip(signals,null,-1,s,.81,.936,tip-.034,tip-.028,.044,.031);
    }
    // Shallow moulded valances instead of a race splitter and diffuser.
    strip(trim,rubber,-1,s,0,.544,.363,.355,.122,.014);
    strip(trim,graphite,-1,s,0,.53,.359,.352,.014,.019);
    strip(trim,graphite,-1,s,.645,.88,.358,.379,.092,.012);
    strip(trim,chrome,-1,s,.68,.847,.363,.38,.022,.018);
    strip(trim,utility?graphite:rubber,1,s,0,.963,.257,.279,utility?.116:.082,.008);
    strip(trim,'#bc2430',1,s,.651,.852,.346,.357,.032,.016);
    if(!utility){
      const seam=tall?.604:.656;
      strip(trim,graphite,1,s,0,seam,.376,.395,.009,.014,-.008);
      trim.patch(1,9,(u,v)=>{
        const y=mix(.395,ry-lampH*.47,v);
        return cap(1,s*(seam+.011*u+.02*v),(y-.19)/(shoulder(limit)-.19),.012);
      },s<0,graphite);
      strip(trim,chrome,1,s,0,inward-.01,ry+.006,ry+.011,.021,.016);
    }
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
    trim.box(rubber,0,1.242,L-.048,.271,.052,.036);
    for(const s of [-1,1])trim.box(graphite,s*(W-.044),.29,.049,.103,.061,1.998);
  }
  fitPlates(trim,L,japan,kind);
}

// Stylised, non-identifying registration marks. A Japanese kei car has
// yellow plates on both ends, independent of the interface language.
function fitPlates(trim,L,japan,kind){
  const plate=japan&&kind==='kei'?'#f6c731':'#edf0e9';
  const ink=japan?'#234b40':'#232d42';
  const height=japan?.166:.142;
  const marks={coupe:'8612',hatch:'3891',sedan:'7032',suv:'1285',van:'5278',
    wagon:'4317',pickup:'6592',kei:'3174',truck:'2856'}[kind];
  const segments=[63,6,91,79,102,109,125,7,127,111];
  for(const end of [-1,1]){
    const y=end<0?.482:.541;
    const pad=(color,x,dy,z,w,h,d)=>trim.box(color,end*x,y+dy,end*(L+z),w,h,d);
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
