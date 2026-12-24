import {Color} from './vendor/three.module.js';

const black='#111820',rubber='#202831',satin='#a1acb6',bright='#dae3ea',steel='#626f7c';
const mix=(a,b,t)=>a+(b-a)*t;
const clamp=t=>Math.max(0,Math.min(1,t));
const smooth=t=>clamp(t)**2*(3-2*clamp(t));

// Dimensions in metres. Pillars are [base station, sweep to roof, width].
// Door seams use the same physical stations as the windows, even on a
// fastback where the upper glass is much shorter than its base.
const layouts={
  coupe:{posts:[[.26,-.095,.056]],rear:.335,rake:.17,lift:.129,rim:.707,crease:.66,sweep:.19},
  hatch:{posts:[[-.047,.084,.098]],rear:.207,rake:-.083,lift:.109,rim:.609,crease:.56,sweep:.155},
  wagon:{posts:[[-.176,.092,.083],[.935,-.087,.076]],rear:.141,rake:.045,lift:.038,rim:.66,crease:.69,sweep:.036},
  pickup:{posts:[[-.444,.056,.133]],rear:.175,rake:.045,lift:.065,rim:.55,crease:.72,sweep:.017},
  sedan:{posts:[[-.058,.062,.086],[.886,-.463,.042]],rear:.34,rake:.18,lift:.072,rim:.634,crease:.735,sweep:.084},
  van:{posts:[[-.525,.017,.129],[.805,-.018,.107]],rear:.113,rake:-.026,lift:.042,rim:.624,crease:.50,sweep:.002},
  kei:{posts:[[-.183,.015,.128],[.791,-.037,.103]],rear:.145,rake:-.04,lift:.014,rim:.54,crease:.62,sweep:-.015},
  suv:{posts:[[-.092,.092,.108],[.825,-.134,.176]],rear:.262,rake:-.111,lift:.166,rim:.662,crease:.614,sweep:.213},
  truck:{posts:[],rear:.123,rake:-.046,lift:.105,rim:.588,crease:.46,sweep:0}
};

export function streetSide(kind){
  const profile=layouts[kind];
  const {lift,crease,sweep}=profile;
  return {
    ...profile,
    // Each panel rises into the rear quarter at a different point. Taper
    // at both ends to preserve the windscreen and rear glass seams.
    belt(u){
      const start=kind==='pickup'?.28:kind==='suv'?.59:kind==='truck'?.39:.48;
      return lift*smooth((u-start)/(kind==='pickup'||kind==='truck'?.18:.39))*smooth((1-u)/.12);
    },
    fold(t,z){
      const line=crease+sweep*z;
      return Math.exp(-(((t-line)/.065)**2))-.65*Math.exp(-(((t-line+.116)/.115)**2));
    }
  };
}

export function sideWindows({kind,layout,s,body,glass,trim,cabin,pane}){
  const {posts,rear,rake}=layout;
  const boxy=kind==='kei'||kind==='van'||kind==='truck'||kind==='pickup';
  const silver=['wagon','sedan','van'].includes(kind);
  // Bound both sides of every pane by the same curved pillar edges.
  const limits=(v)=>{
    const [a,b]=cabin(v),span=b-a;
    const fillet=(boxy?.064:.10)*(v**8+.65*(1-v)**10);
    const cuts=[0,((boxy?.095:.065)+fillet)/span];
    for(const [z,lean,width] of posts){
      const u=(z+lean*v-a)/span;
      const half=(width+fillet*(boxy?.62:.13))/(2*span);
      cuts.push(u-half,u+half);
    }
    cuts.push(1-(rear-rake*v+fillet)/span,1);
    return cuts;
  };
  const n=posts.length*2+3;
  for(let i=0;i<n;i++){
    const inner=i>0&&i<n-1;
    const window=i%2===1;
    const painted=!window&&(!inner||kind==='kei'||kind==='pickup'||(kind==='suv'&&i===4));
    const part=window?glass:painted?body:trim;
    const cols=window?6:2;
    const project=(u,v,d=0)=>{
      const edges=limits(v);
      const p=mix(edges[i],edges[i+1],u);
      return pane(s,p,v,d);
    };
    const shade=window?(u,v)=>{
      const t=i===1?.86:boxy?.34:kind==='suv'?.38:.58;
      const gleam=.11+.82*Math.exp(-(((v-.72+.092*u)/.31)**2));
      return new Color().setRGB(.01+.10*t*gleam,.017+.15*t*gleam,.025+.192*t*gleam);
    }:painted?undefined:black;
    part.patch(cols,8,(u,v)=>project(u,v),s>0,shade,2);
    if(!window)continue;
    // A dark reveal around each pane and a fine bright lower moulding
    // where fitted. The edges stay attached as the pillars lean.
    trim.closeUp(()=>{
      for(const edge of [0,1]){
        trim.patch(1,8,(u,v)=>project(edge+(edge?-1:1)*u*.026,v,.005),(s>0)!==!!edge,black);
        trim.patch(cols,1,(u,v)=>project(u,edge+(edge?-1:1)*v*.048,.005),(s>0)!==!!edge,black);
      }
      if(silver)trim.patch(cols,1,(u,v)=>project(u,.012+.023*v,.009),s>0,satin);
    });
    if(i===1)trim.patch(2,2,(u,v)=>project(u*.165*(1-v),v*.207,.01),s>0,black);
  }
}

// Every sill, shoulder moulding and handle follows the stamped metal.
export function sideDoors({kind,layout,trim,s,axle,arch,edgeWidth,shoulder,length,front,tail,limit,racing}){
  const {posts,crease,sweep}=layout;
  const sill=axle-arch-.061;
  const skin=(z,y,d)=>[s*(edgeWidth(z,y)+d),y,z];
  const strip=(a,b,center,h,d,color)=>trim.patch(b-a<.25?3:12,h>.09?5:2,(u,v)=>{
    const z=mix(a,b,u);
    return skin(z,center(z,u)+h*(v-.5),d+.004*Math.sin(Math.PI*v));
  },s>0,color,b-a<.25?3:undefined,2);
  const seam=(bottom,top,curve)=>trim.patch(1,11,(u,v)=>{
    const z=mix(bottom,top,smooth((v-.46)/.54))+curve*Math.sin(v*Math.PI)+.009*(u-.5);
    return skin(z,mix(.276,shoulder(z)-.005,v),.006);
  },s>0,'#34404c');
  const handle=(z,offset=.112)=>trim.closeUp(()=>{
    const y=shoulder(z)-offset;
    const dark=['pickup','truck','suv'].includes(kind);
    const w=kind==='coupe'?.103:.079;
    strip(z-w-.012,z+w+.012,()=>y-.007,.037,.008,rubber);
    strip(z-w,z+w,()=>y,.025,.015,dark?steel:bright);
  });
  const b=posts[0]?.[0];
  const truck=kind==='truck',pickup=kind==='pickup',van=kind==='van',kei=kind==='kei';
  const slider=van||kei;
  const rearDoor=kind!=='coupe'&&!truck;
  const start=front*length+.097;
  const end=truck?length*tail-.09:pickup?length*tail-.084:kind==='wagon'||slider||kind==='suv'?posts[1][0]:kind==='hatch'?1.024:.915;
  if(truck){
    seam(-sill,end,.018);
    handle(end-.159,.151);
    if(racing)return;
    strip(-sill,-.28,()=>.431,.202,.021,rubber);
    strip(-sill+.043,-.407,()=>.386,.036,.036,satin);
    strip(-.176,sill,()=>.498,.237,.021,steel);
    for(const y of [.429,.561])strip(-.124,sill-.043,()=>y,.021,.036,satin);
    for(const z of [.038,.876])strip(z,z+.054,()=>.498,.243,.042,rubber);
  }else{
    seam(-sill,Math.max(-axle+.075,start),-.027);
    seam(b,b,kind==='coupe'?.105:.031);
    handle(b-.149);
    if(rearDoor){
      seam(Math.min(sill,end),end,slider?0:-.043);
      handle(slider?b+.147:end-.179,kind==='hatch'?.085:.11);
    }
    if(slider){
      strip(end+.036,limit-.045,()=>van?.73:.79,.044,.008,black);
      strip(end+.036,limit-.045,()=>van?.741:.801,.012,.014,steel);
    }
    if(racing)return;
    // The shoulder and lower character lines use different slopes. Keep
    // the lower accent between the wheel openings.
    const line=z=>.19+(shoulder(z)-.19)*(crease+sweep*z/length);
    const raised=pickup||kind==='suv';
    strip(-sill,sill,line,raised?.032:.014,.012,raised?steel:satin);
    const rocker=raised?.115:slider?.081:.052;
    strip(-sill,sill,(_,u)=>.205+rocker*.5+(kind==='coupe'||kind==='hatch'?.076*u**3:0),rocker,.013,raised?black:rubber);
    if(kind==='sedan'||kind==='wagon'||slider||kind==='suv')
      strip(-sill+.042,sill-.042,()=>.207+rocker,.017,.023,satin);
    if(kind==='coupe'||kind==='hatch'||kind==='suv')
      strip(-sill*.86,sill*.91,(_,u)=>.312+.11*u**2,.018,.009,steel);
  }
}

// Everything here is baked into the shared rotating axle mesh. The tyre
// radius and the stationary brake calipers stay with the original chassis.
export function streetWheel({kind,batch,turn,rim,W,s,racing}){
  const tau=2*Math.PI;
  const radial=(angle,r,x)=>[s*(W+x),r*Math.cos(angle),r*Math.sin(angle)];
  function blade(a,b,from,to,base,tip,finish,depth=0){
    batch.patch(3,2,(u,v)=>{
      const angle=mix(a,b,v)+(u-.5)*mix(base,tip,v);
      return radial(angle,rim*mix(from,to,v),depth+.006*Math.sin(Math.PI*u)-.008*v);
    },s>0,finish,3,2);
  }
  function disc(a,radius,w,h,x,finish){
    // u runs from the lower to upper radial edge, v is tangential.
    batch.patch(8,1,(u,v)=>{
      const t=Math.PI*u;
      const r=radius-h*Math.cos(t);
      return radial(a+w*Math.sin(t)*(2*v-1)/radius,r,x);
    },s<0,finish,4);
  }
  const pattern=(n,draw)=>{
    for(let i=0;i<n;i++)draw(i*tau/n);
  };
  const lip=rim-.01;
  const heavy=kind==='truck'||kind==='pickup';
  batch.closeUp(()=>{
    // Rounded bead and turned rim edge catch highlights as the car passes.
    turn([[0,rim+.026],[.002,rim+.022],[0,rim+.018]],'#202227');
    turn([[.002,rim],[.006,rim-.004],[.003,rim-.007]],bright);
    if(kind==='truck'||kind==='kei')return;
    turn([[-.029,rim*.781],[-.029,rim*.439]],'#616978');
    turn([[-.028,rim*.763],[-.028,rim*.735]],'#8a9097');
    turn([[-.028,rim*.511],[-.028,rim*.476]],'#474c54');
    if(kind==='coupe'||kind==='wagon')pattern(16,a=>disc(a,rim*.651,.005,.005,-.026,rubber));
  });
  if(racing)return raceWheel({kind,batch,turn,rim,pattern,blade,disc});
  switch(kind){
    case 'coupe':
      pattern(5,a=>{
        blade(a,a+.045,.19,.56,.54,.288,steel);
        for(const d of [-1,1])blade(a+.045+d*.06,a+.045+d*.244,.48,.966,.173,.101,bright,.003);
      });
      break;
    case 'hatch':
      pattern(4,a=>{
        blade(a,a+.37,.22,.968,.86,.467,steel);
        blade(a+.131,a+.478,.236,.94,.593,.211,bright,.005);
      });
      break;
    case 'wagon':
      pattern(10,a=>blade(a,a+.066,.19,.962,.208,.101,bright));
      turn([[-.004,lip],[.003,lip-.006]],steel);
      break;
    case 'pickup':
      turn([[.002,lip],[.003,lip-.024]],steel);
      pattern(6,a=>{
        blade(a,a,.2,.944,.756,.462,rubber);
        blade(a,a,.371,.893,.43,.27,satin,.004);
      });
      break;
    case 'sedan':
      pattern(7,a=>{
        blade(a,a+.133,.218,.966,.495,.264,satin);
        blade(a+.145,a+.224,.31,.935,.122,.072,bright,.006);
      });
      break;
    case 'van':
      pattern(8,a=>{
        blade(a,a-.235,.213,.96,.651,.588,steel);
        blade(a,a-.074,.235,.959,.36,.24,bright,.005);
      });
      break;
    case 'kei':
      turn([[-.011,lip],[.001,rim*.82],[.005,rim*.58],[.013,rim*.4],[.014,0]],'#e3dfcd');
      pattern(8,a=>disc(a,rim*.708,.022,.012,.008,rubber));
      break;
    case 'suv':
      pattern(5,a=>{
        blade(a,a,.205,.979,.975,.72,rubber);
        for(const d of [-1,1])blade(a+d*.127,a+d*.285,.307,.951,.227,.152,bright,.004);
      });
      break;
    case 'truck':
      turn([[-.008,lip],[-.003,rim*.91],[-.009,rim*.71],[.002,rim*.48],[.005,0]],steel);
      pattern(10,a=>disc(a,rim*.729,.02,.026,.001,black));
      break;
  }
  const hub=heavy?.077:kind==='kei'?.072:.054;
  turn([[-.015,hub+.009],[.009,hub],[.017,hub*.73],[.017,0]],heavy?steel:satin);
  turn([[.018,hub*.52],[.02,0]],kind==='kei'?bright:rubber);
  batch.closeUp(()=>pattern(heavy?6:5,a=>disc(a,hub*.716,.005,.005,.019,heavy?bright:rubber)));
  batch.closeUp(()=>disc(.35,rim-.014,.004,.006,.006,black));
}

// All spokes, lock nuts and rim details rotate with the wheel. Keep the
// main spoke silhouette in the distance mesh, drop only fasteners.
function raceWheel({kind,batch,turn,rim,pattern,blade,disc}){
  const gold='#edb65a', white='#f4f6fc',red='#ff442b';
  switch(kind){
    case 'coupe':
      pattern(6,a=>{
        blade(a,a,.14,.52,.401,.155,steel);
        for(const d of [-1,1])blade(a,a+d*.194,.45,.968,.148,.079,bright);
      });
      break;
    case 'hatch':
      pattern(5,a=>blade(a,a+.12,.17,.96,.72,.269,white));
      break;
    case 'wagon':
      pattern(8,a=>{for(const d of [-1,1])blade(a,a+d*.143,.161,.967,.167,.068,gold)});
      break;
    case 'pickup':
      pattern(6,a=>blade(a,a,.174,.925,.326,.436,steel));
      turn([[.004,rim*.976],[.004,rim*.817]],gold);
      batch.closeUp(()=>pattern(18,a=>disc(a,rim*.898,.008,.008,.006,black)));
      break;
    case 'sedan':
      pattern(10,a=>blade(a,a+.312,.159,.967,.218,.082,bright));
      break;
    case 'van':
      pattern(12,a=>blade(a,a-.311,.197,.968,.315,.212,satin));
      turn([[.009,rim*.59],[.009,rim*.317]],black);
      break;
    case 'kei':
      pattern(4,a=>blade(a,a-.08,.168,.916,.504,.65,white));
      turn([[.004,rim*.94],[.006,rim*.824]],white);
      break;
    case 'suv':
      pattern(5,a=>{
        blade(a,a+.236,.168,.961,.425,.145,steel);
        blade(a,a-.223,.413,.961,.198,.118,bright,.004);
      });
      break;
    case 'truck':
      turn([[.003,rim*.953],[.002,rim*.28]],satin);
      pattern(8,a=>disc(a,rim*.716,.028,.042,.006,black));
      break;
  }
  turn([[.001,rim*.248],[.012,rim*.207],[.014,0]],black);
  turn([[.015,rim*.154],[.019,rim*.122],[.02,0]],kind==='wagon'||kind==='pickup'?white:red);
  batch.closeUp(()=>pattern(6,a=>disc(a,rim*.189,.004,.004,.015,bright)));
}
