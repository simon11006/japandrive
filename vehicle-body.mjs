import {streetSide,sideDoors,sideWindows,streetWheel} from './street-side.mjs';
import * as T from './vendor/three.module.js';
import {fleet} from './traffic-fleet.mjs';

const mix=(a,b,t)=>a+(b-a)*t;
const unit=t=>Math.max(0,Math.min(1,t));
const pi=Math.PI;

// Indexed patches share vertices along each surface. Bake the small trim
// pieces into the same buffers, keeping one instanced draw per finish.
class Panels {
  xyz=[]; rgb=[]; indices=[]; distant=[];
  constructor(road=false){this.road=road}
  // Keep fine details in the near draw range only.
  closeUp(draw){
    const count=this.distant.length;
    draw();
    this.distant.length=count;
  }
  patch(cols,rows,point,reverse=false,finish,farStep,farRows){
    const start=this.xyz.length/3;
    const color=typeof finish==='string'?new T.Color(finish):finish;
    for(let row=0;row<=rows;row++)for(let col=0;col<=cols;col++){
      const u=col/cols,v=row/rows;
      this.xyz.push(...point(u,v));
      if(color){
        const c=typeof color==='function'?color(u,v):color;
        this.rgb.push(c.r,c.g,c.b);
      }
    }
    // Both distances share vertices and normals. No mesh allocation or
    // additional draw when a car approaches.
    const connect=(indices,dx,dy)=>{
      for(let y=0;y<rows;y+=dy)for(let x=0;x<cols;){
        const step=Math.min(typeof dx==='function'?dx(x):dx,cols-x);
        const a=start+y*(cols+1)+x, b=a+step;
        x+=step;
        const c=a+(cols+1)*Math.min(dy,rows-y), d=c+(b-a);
        if(reverse)indices.push(a,c,b,b,c,d);
        else indices.push(a,b,c,b,d,c);
      }
    };
    connect(this.indices,1,1);
    const dx=this.road&&cols>=12?3:cols>=8?2:1;
    const dy=this.road&&rows>=9?3:rows>=4?2:1;
    connect(this.distant,farStep??dx,farRows??dy);
  }
  solid(shape,color){
    const start=this.xyz.length/3;
    const c=new T.Color(color);
    this.xyz.push(...shape.attributes.position.array);
    for(let j=0;j<shape.attributes.position.count;j++)this.rgb.push(c.r,c.g,c.b);
    for(const i of shape.index.array){
      this.indices.push(start+i);
      this.distant.push(start+i);
    }
    shape.dispose();
  }
  box(color,x,y,z,w,h,d,tilt=0){
    this.solid(new T.BoxGeometry(w,h,d).rotateX(tilt).translate(x,y,z),color);
  }
  mesh(material){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3));
    if(this.rgb.length)g.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3));
    g.setIndex(this.indices);
    g.computeVertexNormals();
    g.userData.nearCount=this.indices.length;
    g.setIndex(this.indices.concat(this.distant));
    g.setDrawRange(0,this.indices.length);
    return new T.Mesh(g,material);
  }
}

const dark='#101621',seal='#070b12',metal='#a5b2c1',graphite='#343d4a';
const profiles={
  // tyre radius, axle spacing as a length fraction, glass rake in plan, waist rise
  coupe:[.331,.604,.147,.104],sedan:[.325,.614,.141,.089],
  hatch:[.306,.625,.13,.072],wagon:[.332,.612,.116,.067],
  suv:[.35,.62,.117,.066],kei:[.282,.642,.079,.04],
  van:[.351,.64,.095,.05],pickup:[.368,.636,.105,.053],
  truck:[.356,.63,.084,.025]
};

// Street nose: shoulder setback, bumper ridge height, ridge projection
// (metres). The fade at each boundary keeps the bonnet and fenders sealed.
const streetNoses={
  coupe:[.094,.45,.027],hatch:[.073,.535,.025],wagon:[.026,.49,.02],
  pickup:[-.042,.48,.046],sedan:[.059,.485,.019],van:[-.024,.32,.019],
  kei:[.035,.37,.036],suv:[-.023,.362,.038],truck:[-.057,.466,.049]
};

export function makeRaceBody(kind){
  return makeVehicleBody(kind);
}

// Shared shell for the track and the road. Road fittings replace the race
// bumpers, lights, trim and wheel package without duplicating the skin.
export function makeVehicleBody(kind,{color='#ffffff',streetTrim,streetRear}={}){
  const road=!!streetTrim,layout=road?streetSide(kind):null;
  const [length,width,height,belt,nose,roofEnd,tail]=fleet[kind];
  const [radius,track,rake,rise]=profiles[kind];
  const pickup=kind==='pickup',truck=kind==='truck',fastback=kind==='sedan'||kind==='coupe';
  const tall=kind==='van'||kind==='kei'||truck;
  const body=new Panels(road),trim=new Panels(road),glass=new Panels(road),brakes=new Panels(road),signals=new Panels();
  const L=length/2,W=width/2,axle=track*L,arch=radius+.022;
  const shoulder=z=>belt+rise*(z/length+.5)
    -(tall?.06:.113)*Math.max(0,-z/L)**3+.022*Math.exp(-(((Math.abs(z)-axle)/.38)**2));
  const depth=.245,limit=L-depth;
  const front=truck?-.429:tall?-.35:kind==='coupe'?-.291:-.31;
  // The crown of each wheel opening follows the tyre instead of painting
  // an arch on a solid slab. Sample densely at the lips and along the shoulder.
  const stations=[-limit];
  // Only decimate within an arch. Dropping either end of the arch
  // cuts diagonally across the sill when the low-detail mesh is drawn.
  const sideSteps=new Map();
  for(const a of [-axle,axle]){
    if(road)for(let i=0;i<16;i+=4)sideSteps.set(stations.length+1+i,4);
    stations.push(a-arch-.045);
    for(let i=0;i<=16;i++)stations.push(a-arch*Math.cos(pi*i/16));
    stations.push(a+arch+.045);
    if(a<0)stations.push(-.52,0,.52);
  }
  stations.push(limit);
  stations.sort((a,b)=>a-b);
  const edgeWidth=(z,y)=>{
    const t=unit((y-.19)/(shoulder(z)-.19));
    const fold=road?.016*layout.fold(t,z/length)*unit((limit-Math.abs(z))/.36):0;
    const haunch=Math.exp(-(((Math.abs(z)-axle)/.48)**2));
    return W+fold-.076*(1-t)**4-.087*t**9-.044*(1-haunch)*Math.sin(pi*t)**2
      -.054*(Math.abs(z)/L)**6+.015*haunch;
  };
  const endDepth=(t,q)=>L-.056*(2*t-1)**2-(depth-.056*(2*t-1)**2)*
    (.23*q*q+.77*(1-Math.sqrt(Math.max(0,1-q*q))));
  function cap(d,q,t,offset=0){
    const z=d*limit;
    const y=mix(.19,shoulder(z),t)+.044*(1-q*q)*t**6;
    let reach=endDepth(t,q);
    if(road&&d<0){
      const [setback,ridge,projection]=streetNoses[kind];
      const fade=4*t*(1-t)*(1-q*q);
      const crest=Math.exp(-(((y-ridge)/.106)**2));
      // Preserve the front licence plate mount at the centre of the nose.
      reach+=fade*(projection*crest*Math.min(1,6*q*q)-4*q*q*setback);
    }
    if(streetRear&&d>0){
      // Press the number plate well and bumper shoulder into the same skin
      // used by the lenses. Fade out before meeting the deck and side panels.
      const {plate,sill,flare,drop}=streetRear;
      const fade=4*t*(1-t)*(1-q*q);
      const ledge=Math.exp(-(((y-sill)/.105)**2));
      const well=Math.exp(-((q/.34)**4+((y-plate)/.15)**4));
      reach+=fade*(flare*ledge-.031*well-drop*q*q*4*t);
    }
    return [q*edgeWidth(z,mix(.19,shoulder(z),t)),y,d*(reach+offset)];
  }
  for(const s of [-1,1]){
    body.patch(stations.length-1,12,(u,v)=>{
      const z=stations[Math.round(u*(stations.length-1))];
      const dz=Math.abs(Math.abs(z)-axle);
      const floor=dz>arch+.00001?.19:radius+Math.sqrt(Math.max(0,arch*arch-dz*dz));
      const y=mix(floor,shoulder(z),1-(1-v)**1.58);
      return [s*edgeWidth(z,y),y,z];
    },s>0,undefined,road?x=>sideSteps.get(x)??1:undefined);
    for(const a of [-axle,axle]){
      const lip=(u,v)=>{
        const angle=pi*u,r=arch+v*.035;
        const z=a+r*Math.cos(angle),y=radius+r*Math.sin(angle);
        return [s*(edgeWidth(z,y)+.004+.008*Math.sin(pi*v)),y,z];
      };
      if(road&&(pickup||kind==='suv'||truck))trim.patch(20,3,lip,s<0,graphite);
      else body.patch(20,3,lip,s<0);
      trim.patch(20,1,(u,v)=>{
        const [x,y,z]=lip(u,0);
        return [x-s*.19*v,y-.012*v,z];
      },s>0,dark);
      // Calipers stay with the chassis, between the brake disc and spokes.
      trim.closeUp(()=>trim.box(road?graphite:'#de4021',s*(W-.023),radius+.016,a-Math.sign(a)*radius*.465,.011,radius*.466,radius*.152));
    }
    if(road){
      sideDoors({kind,layout,trim,s,axle,arch,edgeWidth,shoulder,length,front,tail,limit});
      continue;
    }
    // Fine shut lines and recessed handles, on the same skin as the doors.
    const doors=truck?[-1.1]:kind==='coupe'?[.40]:pickup?[-.49,.31]:[.02,axle-arch-.095];
    for(const z of doors){
      trim.patch(1,9,(u,v)=>{
        const d=z+.038+u*.009-.051*Math.sin(v*pi);
        const y=mix(.274,shoulder(d)-.04,v);
        return [s*(edgeWidth(d,y)+.004),y,d];
      },s>0,graphite);
      const y=shoulder(z)-.105;
      trim.box(dark,s*(edgeWidth(z-.08,y)+.003),y,z-.08,.019,.029,.147);
    }
  }
  // Rounded bumper returns, deck and bonnet share a common perimeter.
  const across=u=>Math.sin((u-.5)*pi);
  for(const d of [-1,1]){
    body.patch(24,12,(u,t)=>cap(d,across(u),t),d<0);
    body.patch(24,2,(u,t)=>{
      const q=across(u),z=d*limit;
      return [q*edgeWidth(z,shoulder(z)),shoulder(z)+.044*(1-q*q),mix(limit,endDepth(1,q),t)*d];
    },d>0);
  }
  body.patch(24,14,(u,v)=>{
    const q=across(u),z=mix(-limit,limit,v);
    const bed=road&&pickup?unit((z-length*tail)/.35)*.078*(1-q*q):0;
    return [q*edgeWidth(z,shoulder(z)),shoulder(z)+.044*(1-q*q)-bed,z];
  },true);
  trim.box(seal,0,.198,0,width-.33,.022,length-.38);

  // Compound-curved glass. The windscreen, quarter glass and roof edge use
  // identical stations, including their painted pillars and rubber seals.
  const topFront=truck?-.379:nose;
  const cabin=(v)=>{
    const ease=v*v*.48+v*.52;
    const a=length*mix(front,topFront,ease),b=length*mix(tail,roofEnd,ease);
    const w=W-.095-rake*v**1.25-.041*v**7;
    return [a,b,w];
  };
  const edgeY=(z,v)=>mix(shoulder(z)-.008,height-.062,v)+.025*Math.sin(pi*v);
  const pane=(s,u,v,offset=0)=>{
    const [a,b,w]=cabin(v);
    const z=mix(a,b,u);
    const kick=fastback?.103:tall?.019:.066;
    const lift=(road?layout.belt(u):kick*u**4*(1-u)*7)*(1-v)**3;
    return [s*(w+offset+.023*Math.sin(u*pi)),edgeY(z,v)+lift,z];
  };
  const glassTint=(u,v)=>{
    const sky=(.10+.9*Math.exp(-(((v-.77+.10*u)/.269)**2)))*(.68+.32*Math.sin(pi*u));
    return new T.Color().setRGB(.007+.076*sky,.011+.109*sky,.019+.145*sky);
  };
  for(const s of [-1,1]){
    if(road){
      sideWindows({kind,layout,s,body,glass,trim,cabin,pane});
    }else{
      glass.patch(8,8,(u,v)=>pane(s,u,v),s>0,glassTint);
      for(const rear of [false,true]){
        body.patch(2,8,(u,v)=>{
          const [a,b]=cabin(v);
          const band=(rear?(fastback?.125+.24*(1-v):.102+.085*(1-v)**3):.064)/(b-a);
          return pane(s,rear?1-u*band:u*band,v,.005);
        },rear?s<0:s>0);
      }
      if(!truck){
        for(const split of ['wagon','van','suv'].includes(kind)?[.42,.735]:[.50]){
          trim.patch(1,8,(u,v)=>{
            const [a,b]=cabin(v);
            return pane(s,split+((u-.5)*.079+.067*v)/(b-a),v,.008);
          },s>0,seal);
        }
      }
      for(const v of [0,.957])trim.patch(10,1,(u,t)=>pane(s,u,v+.043*t,.008),s>0,dark);
      // Small triangular sail at the foot of the mirror.
      trim.patch(2,2,(u,v)=>pane(s,.107*u*(1-v)+.009,.223*v,.009),s>0,dark);
    }
    const mz=front*length+.28,my=shoulder(mz)+.088;
    trim.box(dark,s*(W-.013),my-.023,mz,.24,.044,.067);
    trim.solid(new T.SphereGeometry(1,10,6).scale(.133,.058,.084).translate(s*(W+.102),my+.024,mz),dark);
    trim.closeUp(()=>trim.solid(new T.SphereGeometry(1,10,4).scale(.094,.037,.012).translate(s*(W+.102),my+.022,mz+.074),metal));
  }
  const screen=(d,q,v,offset=0)=>{
    const [a,b,w]=cabin(v),z=d<0?a:b;
    const crown=1-q*q;
    return [q*w,edgeY(z,v)+mix(.044*crown,.062*(1-q**8),v),z+d*((.112-.046*v)*crown+offset)];
  };
  for(const d of [-1,1]){
    glass.patch(12,8,(u,v)=>screen(d,2*u-1,v),d<0,glassTint);
    for(const t of [0,.92])trim.patch(12,1,(u,v)=>screen(d,2*u-1,t+.08*v,.004),d<0,seal);
    if(d<0&&!road){
      trim.patch(16,2,(u,v)=>screen(-1,1.89*(u-.5),.823+.13*v,.006),true,dark);
      trim.patch(16,1,(u,v)=>screen(-1,1.885*(u-.5),.815+.012*v,.008),true,metal);
    }
    if(d>0&&!truck&&(!pickup||road)){
      trim.patch(8,1,(u,v)=>screen(d,(u-.5)*.66,.824+.093*v,.008),false,dark);
      brakes.patch(8,1,(u,v)=>screen(d,(u-.5)*.60,.845+.047*v,.012));
    }
    for(const s of [-1,1])body.patch(2,8,(u,v)=>screen(d,s*(.948+.052*u),v,.005),s!==d);
  }
  body.patch(16,9,(u,v)=>{
    const q=2*u-1;
    const [x,y,z]=screen(-1,q,1),end=screen(1,q,1);
    return [x,y+.017*Math.sin(pi*v)*(1-q*q),mix(z,end[2],v)];
  },true);
  // A curved painted shoulder closes the base of the glazing.
  for(const s of [-1,1]){
    body.patch(road?24:12,2,(u,v)=>{
      const [x,y,z]=pane(s,u,0);
      return [mix(x,s*edgeWidth(z,shoulder(z)),v),mix(y+(road?.004:.018),shoulder(z)-.003,v),z];
    },s<0,undefined,road?2:undefined);
  }

  // Recessed light housings and thin luminous blades curve around the
  // corners with the bumper. Keep the active LED strips in a separate draw.
  function strip(target,color,d,s,start,end,y1,y2,thickness,offset,kick=0){
    target.patch(12,2,(u,v)=>{
      const bevel=thickness>.09?.026*Math.abs(v-.5)*2:0;
      const q=s*mix(start+bevel,end-bevel,u);
      const h=mix(y1,y2,u)+kick*Math.sin(pi*u)+thickness*(v-.5)*(1-.26*u);
      const t=(h-.19)/(shoulder(d*limit)-.19);
      return cap(d,q,t,offset);
    },s!==d,color);
  }
  function raceBumper(s){
    const y=shoulder(limit)-.143;
    const upright=kind==='van'||kind==='kei'||pickup;
    const inset=fastback?.354:upright?.69:kind==='wagon'?.255:.505;
    const tip=upright?-.062:kind==='hatch'?-.026:.046;
    const lensHeight=upright?.264:.143;
    strip(trim,seal,1,s,inset,.974,y,y+tip,lensHeight,.013,.016);
    strip(trim,'#490b1b',1,s,inset+.013,.958,y,y+tip,lensHeight-.034,.018,.016);
    strip(brakes,null,1,s,inset+.032,.934,y+.028,y+tip+.027,.029,.024,.017);
    if(fastback||kind==='wagon'){
      strip(trim,dark,1,s,0,inset+.01,y+.026,y+.026,.054,.012);
      strip(brakes,null,1,s,0,inset+.035,y+.026,y+.026,.016,.023);
      strip(brakes,null,1,s,.585,.925,y-.023,y+tip-.017,.018,.024,.017);
    }else if(upright){
      for(const level of [-.014,-.058]){
        strip(brakes,null,1,s,.726,.925,y+level,y+tip+level,.026,.024,.015);
      }
    }else{
      for(const q of [.63,.719,.808])
        strip(brakes,null,1,s,q,q+.052,y+tip*.55-.028,y+tip*.55-.005,.031,.027);
    }
    // Boot seam and lower bumper cooling ducts.
    if(!truck&&!pickup){
      const seam=upright?.625:.68;
      strip(trim,graphite,1,s,0,seam,.374,.39,.009,.014,-.007);
      trim.patch(1,8,(u,v)=>cap(1,s*(seam+.012*u+.025*v),mix(.20/(shoulder(limit)-.19),upright?.95:.587,v),.014),s<0,graphite);
    }
    strip(trim,dark,1,s,.737,.926,.371,.43,.086,.012);
    strip(trim,graphite,1,s,.762,.915,.369,.419,.014,.015);
    strip(trim,'#af1f2c',1,s,.618,.816,.329,.358,.022,.018);
    // Bonnet creases taper towards the nose, following the deck profile.
    if(!truck){
      const bonnet=(q,z)=>[s*q*edgeWidth(z,shoulder(z)),shoulder(z)+.044*(1-q*q)+.006,z];
      trim.patch(1,12,(u,v)=>bonnet(.625+.115*v+.011*u,mix(-limit,front*length,v)),s>0,graphite);
      if(fastback||kind==='hatch'){
        for(let j=0;j<3;j++){
          trim.patch(4,1,(u,v)=>bonnet(.337+.199*u,-limit+.128+j*.064+.043*v+.053*u),s>0,dark);
        }
      }
    }
    const fy=shoulder(-limit)-.149;
    const brow=fastback?.073:kind==='hatch'?.055:.016;
    strip(trim,seal,-1,s,.337,.973,fy-.013,fy+brow,tall?.199:.131,.014,-.014);
    strip(trim,'#e1f5ff',-1,s,.385,.955,fy+.019,fy+brow+.028,.027,.022,-.015);
    strip(trim,'#96b4c7',-1,s,.62,.889,fy-.028,fy+brow-.041,.017,.021);
    if(tall||pickup)for(const q of [.446,.552,.658]){
      strip(trim,metal,-1,s,q,q+.061,fy-.028,fy-.022,.038,.022);
    }
    strip(trim,dark,-1,s,0,.34,fy-.022,fy-.013,.04,.013);
    strip(trim,graphite,-1,s,0,.34,fy-.018,fy-.009,.009,.016);
    strip(trim,dark,-1,s,.58,.904,.374,.412,.126,.015);
    for(let i=0;i<2;i++)strip(trim,graphite,-1,s,.626,.852,.345+i*.046,.387+i*.046,.016,.02);
    strip(trim,seal,-1,s,0,.547,.419,.387,.195,.009);
    for(let i=0;i<3;i++)strip(trim,graphite,-1,s,0,.514,.349+i*.046,.329+i*.046,.011,.016);
    // Dark exhaust bores inside spun metal collars.
    if(fastback||kind==='hatch'){
      for(const [r,z,finish] of [[.052,L-.067,metal],[.043,L-.061,seal]])
        trim.solid(new T.CylinderGeometry(r,r,.146,14).rotateX(pi/2).translate(s*.56,.269,z),finish);
    }
  }
  if(!road&&!truck&&!pickup){
    const y=shoulder(limit)-.049;
    trim.box(dark,0,y,L-.016,.147,.022,.042);
  }
  if(road){
    streetTrim({kind,trim,brakes,signals,screen,pane,cap,edgeWidth,
      W,L,limit,shoulder,fastback,tall,pickup,truck,height,length,axle,arch});
  }else{
    for(const side of [-1,1])raceBumper(side);
    trim.box(dark,0,.48,-L-.016,.35,.154,.05);
    trim.box('#dddedb',0,.48,-L-.045,.33,.134,.018);
    trim.box(dark,0,.545,L+.009,.4,.187,.027);
    trim.box('#e6e6df',0,.545,L+.026,.358,.155,.009);
    for(const d of [-1,1])for(let j=0;j<4;j++)
      trim.box(graphite,(j-1.5)*.055,d<0?.48:.545,d*(L+(d<0?.057:.032)),.026,.055,.003);
  }
  if(pickup){
    const start=length*tail+.08,span=(road?limit:L-.12)-start,mid=start+span/2;
    trim.box(dark,0,1.161,mid,width-(road?.32:.22),.05,span);
    for(let j=-4;j<=4;j++)trim.box(graphite,j*.143,1.19,mid,.057,.018,span);
    if(road){
      // Carry the painted corner radii up to the bed rail. Keep the liner
      // inside that perimeter so it never protrudes through the tailgate.
      const rail=W-.116;
      for(const s of [-1,1]){
        body.patch(12,3,(u,v)=>{
          const z=mix(start,limit,u);
          return [s*mix(edgeWidth(z,shoulder(z)),rail,v),mix(shoulder(z)-.003,1.285,v),z];
        },s>0);
        trim.box(dark,s*(rail-.056),1.205,mid,.08,.17,span);
        trim.box(graphite,s*(rail-.042),1.29,mid,.113,.026,span);
      }
      body.patch(24,4,(u,v)=>{
        const q=across(u),[x,y,z]=cap(1,q,1);
        return [mix(x,q*rail,v),mix(y,1.285,v),z];
      });
      trim.patch(24,1,(u,v)=>{
        const q=across(u);
        return [q*(rail+.009),1.288,mix(limit,endDepth(1,q)+.005,v)];
      },true,graphite);
      trim.patch(24,1,(u,v)=>{
        const q=across(u);
        return [q*(rail+.009),1.263+.029*v,endDepth(1,q)+.006];
      },false,dark);
      trim.box(dark,0,1.22,limit,rail*2-.12,.135,.025);
    }else{
      for(const s of [-1,1]){
        trim.box(dark,s*(W-.107),1.174,mid,.127,.246,span);
        trim.box(graphite,s*(W-.104),1.294,mid,.146,.024,span);
      }
      trim.box(dark,0,1.196,L-.124,width-.213,.204,.081);
      trim.box(graphite,0,1.266,L-.04,.257,.036,.026);
      // Painted tailgate and the outside of the bed wrap around the liner.
      for(const s of [-1,1]){
        body.patch(8,4,(u,v)=>{
          const z=mix(start,L-.108,u);
          return [s*(W-.016-.018*v-.039*u**8),mix(shoulder(z)-.09,1.278,v),z];
        },s>0);
      }
      body.patch(16,3,(u,v)=>{
        const q=2*u-1;
        return [q*(W-.073),1.136+.142*v,L-.037-.071*q**6];
      });
    }
  }
  if(truck){
    // Low, radiused cargo fairing, recessed rear doors and protective strips.
    const start=-.834,end=L-.034;
    const panel=(cols,rows,point,flip)=>road
      ?trim.patch(cols,rows,point,flip,'#d7dce0')
      :body.patch(cols,rows,point,flip);
    const hull=(q,t)=>[q*(W-.031-.092*t**12),1.08+1.265*t,end-.096*q**8];
    panel(16,8,(u,v)=>hull(u*2-1,v));
    panel(16,2,(u,v)=>{
      const [x,y,z]=hull(u*2-1,1);
      return [x,y,mix(start,z,v)];
    },true);
    panel(16,8,(u,v)=>{
      const [x,y]=hull(2*u-1,v);
      return [x,y,start];
    },true);
    trim.box(dark,0,1.121,.728,width-.14,.113,3.04);
    for(const s of [-1,1]){
      panel(4,10,(u,v)=>{
        const [x,y,z]=hull(s,v);
        return [x,y,mix(start,z,u)];
      },s>0);
      if(road){
        for(let j=0;j<6;j++)trim.box('#aab5bf',s*(W-.032),1.21+j*.165,.744,.016,.024,3.11);
      }else for(const [y,h,c] of [[1.755,.075,dark],[1.67,.022,metal]]){
        trim.box(c,s*(W-.026),y,.748,.019,h,3.125);
      }
      trim.box(graphite,s*.386,1.715,end+.01,.023,1.157,.025);
      trim.box(dark,s*.324,1.32,end+.029,.176,.035,.046);
    }
    trim.box(seal,0,1.696,end+.002,.015,1.236,.013);
    for(const s of [-1,1]){
      for(const y of [1.265,1.727,2.152])trim.box(metal,s*.758,y,end-.021,.098,.041,.036);
      trim.box(dark,s*.58,2.246,end-.002,.301,.066,.021);
      trim.box('#cc1829',s*.58,2.246,end+.009,.261,.026,.008);
    }
  }

  const group=new T.Group();
  const paint=new T.MeshStandardMaterial({color,metalness:road?.36:.49,roughness:road?.29:.21,envMapIntensity:1.32});
  const lens=new T.MeshBasicMaterial({color:'#a21021',toneMapped:false});
  const detail=new T.MeshStandardMaterial({vertexColors:true,metalness:.25,roughness:.38});
  const tint=new T.MeshStandardMaterial({vertexColors:true,metalness:.54,roughness:.125,envMapIntensity:.86});
  group.add(body.mesh(paint),trim.mesh(detail),glass.mesh(tint),brakes.mesh(lens));
  group.userData.glass=tint;
  group.userData.body=paint;
  group.userData.lamps=[lens];
  if(road){
    const indicator=new T.MeshBasicMaterial({color:'#ffab13',toneMapped:false});
    group.userData.indicator=indicator;
    group.add(signals.mesh(indicator));
  }
  const wheel=makeAxle(radius,W,fastback?6:5,detail,road?kind:null,layout);
  for(const s of [-1,1]){
    const wheels=s<0?wheel:new T.Mesh(wheel.geometry,wheel.material);
    wheels.name=s<0?'front-axle':'rear-axle';
    wheels.position.set(0,radius,s*axle);
    wheels.userData.rollingRadius=radius;
    group.add(wheels);
  }
  return group;
}

// Revolve a tyre cross-section around the axle. Both wheels spin with the
// same transform, including the machined rim, offset spokes and centre lock.
function makeAxle(radius,W,pairs,material,streetKind,layout){
  const batch=new Panels(!!streetKind),rim=radius*(layout?.rim??.716);
  for(const s of [-1,1]){
    function turn(profile,color){
      batch.patch(streetKind?32:24,profile.length-1,(u,v)=>{
        const [x,r]=profile[Math.round(v*(profile.length-1))];
        return [s*(W+x),Math.cos(u*2*pi)*r,Math.sin(u*2*pi)*r];
      },s<0,color,streetKind?2:undefined,streetKind&&profile.length<=5?profile.length-1:undefined);
    }
    turn([[-.216,0],[-.216,.92*radius],[-.19,radius],[-.037,radius],
      [-.013,.966*radius],[.001,.87*radius],[-.003,rim]],'#14161b');
    turn([[-.003,rim],[.003,rim], [.003,rim-.013],[-.028,rim-.021]],metal);
    if(streetKind){
      turn([[-.028,rim-.021],[-.034,rim*.81],[-.035,0]],'#30363d');
      streetWheel({kind:streetKind,batch,turn,rim,W,s});
      continue;
    }
    turn([[-.028,rim-.021],[-.034,rim*.81]],dark);
    turn([[-.034,rim*.81],[-.035,rim*.41],[-.035,0]],'#4f5660');
    for(let j=0;j<pairs;j++)for(const branch of [-1,1]){
      const angle=j*2*pi/pairs+.095*branch;
      const spoke=new T.BoxGeometry(.017,.018,rim-.014);
      spoke.translate(0,0,rim*.49).rotateX(angle).translate(s*(W-.009),0,0);
      batch.solid(spoke,branch<0?'#748599':'#c4cdd6');
    }
    turn([[-.025,.052],[.009,.052],[.014,.035],[.014,0]],dark);
    turn([[.015,.023],[.015,0]],'#f6b04b');
    batch.box('#f7d88c',s*W,rim+.023,0,.006,.018,.038);
  }
  return batch.mesh(material);
}

// A low horizon in the clear coat picks out the curvature in flat light.
// Use the reflected eye direction, so it tracks the camera in mirrors too.
export function vehicleReflections(material,glass){
  const compile=material.onBeforeCompile;
  const key=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>key+(glass?'-smoked':'-clearcoat');
  material.onBeforeCompile=shader=>{
    compile.call(material,shader);
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 eye=normalize(vViewPosition);
      vec3 ray=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
      float fresnel=pow(1.-clamp(dot(eye,normal),0.,1.),3.);
      float horizon=smoothstep(-.055,.045,ray.y)*(1.-smoothstep(.045,.57,ray.y));
      float gleam=(.17+fresnel)*horizon;
      outgoingLight+=vec3(.63,.83,1.)*gleam*${glass?'0.59':'0.31'};
      #include <opaque_fragment>
    `);
  };
}
