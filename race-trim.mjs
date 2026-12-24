import {fitStreetFront} from './street-front.mjs';
import {panels,black,charcoal,slate,silver,bright,ruby,garnet} from './street-panels.mjs';

// Air dam mouth, upper width, outer duct rise, exhaust centre and fin count.
const aero={
  coupe: [.49,.32,.107,.712,4],
  hatch: [.38,.54,.048,.414,2],
  wagon: [.55,.49,-.042,.745,3],
  pickup:[.51,.41,.03,.679,2],
  sedan: [.41,.26,.132,.568,3],
  van:   [.57,.55,.062,.725,4],
  kei:   [.29,.37,.016,.477,2],
  suv:   [.48,.55,-.034,.634,3],
  truck: [.43,.32,.021,.714,2]
};

export function fitRaceTrim(parts){
  const {kind,shoulder,limit,trim,brakes,front,length,edgeWidth,truck}=parts;
  const [base,neck,rise,outlet,fins]=aero[kind];
  const nose={...parts,top:shoulder(-limit),racing:true};
  fitStreetFront(nose);
  const tail={...parts,top:shoulder(limit)};
  for(const s of [-1,1]){
    const face=panels(nose,-1,s);
    const depth=kind==='kei'||truck||kind==='suv'?.42:.534;
    face.panel(black,.016,[0,.242,depth],[base-.063,.258,depth-.064],[base,.293,.319]);
    face.panel(black,.017,[0,.317,depth],[neck-.048,.34,depth],[neck,.363,depth-.039]);
    for(const y of [.296,.338])face.bar(slate,.026,0,base-.072,y,.012,.01);
    if(!truck){
      const lip=kind==='suv'||kind==='kei'?.362:.47;
      face.panel(black,.019,[.605,.295,lip],[.724,.28,lip+rise*.51],[.924,.309+rise,lip+rise]);
      for(let j=0;j<2;j++)face.bar(j?charcoal:silver,.028,.651,.91,.3+.043*j,.018,rise);
      const bonnet=(q,z)=>[s*q*edgeWidth(z,shoulder(z)),shoulder(z)+.044*(1-q*q)+.006,z];
      trim.patch(1,12,(u,v)=>bonnet(.625+.115*v+.011*u,-limit+(front*length+limit)*v),s>0,charcoal);
      if(front*length+limit>.46)for(let j=0;j<fins;j++){
        trim.patch(4,1,(u,v)=>bonnet(.302+.238*u,-limit+.109+j*.065+.043*v+.053*u),s>0,black);
      }
    }
    face.bar(black,.026,0,.958,.222,.052,.002);
    face.bar(silver,.033,.62,.949,.229,.01,.003);

    const {panel,bar,oval,surface,point}=panels(tail,1,s);
    // Each brake lens has an identical illuminated core. The number stays
    // between the lamps even on the narrowest MPV.
    function led(a,b,y,h,slope=0){
      bar(ruby,.021,a,b,y,h,slope);
      surface(brakes,null,.03,[a,y-h*.34,y+h*.34],[b,y+slope-h*.34,y+slope+h*.34]);
    }
    switch(kind){
      case 'coupe':
        panel(black,.011,[0,.701,.776],[.52,.683,.806],[.938,.733,.87]);
        led(.037,.52,.739,.031);
        led(.52,.92,.739,.038,.076);
        led(.648,.892,.734,.018,.043);
        break;
      case 'hatch':
        bar(black,.01,.49,.931,.681,.232,.077);
        for(let i=0;i<3;i++)led(.525+i*.139,.614+i*.139,.645+i*.026,.118,.053);
        break;
      case 'wagon':
        panel(garnet,.012,[.348,.719,.783],[.766,.736,.824],[.837,.738,.977],[.936,.742,.961]);
        led(.376,.896,.75,.034,.034);
        led(.85,.911,.852,.155,.012);
        break;
      case 'pickup':
        bar(black,.012,.706,.927,.825,.495,.006);
        for(const q of [.74,.848])led(q,q+.052,.83,.411);
        break;
      case 'sedan':
        bar(black,.011,.35,.946,.745,.18,.036);
        for(const q of [.513,.775]){
          oval(garnet,.019,q,.766,.126,.092);
          oval(ruby,.029,q,.766,.098,.069);
          oval(black,.043,q,.766,.054,.034);
          brakes.patch(24,1,(u,v)=>{
            const a=2*Math.PI*u,r=.68+.251*v;
            return point(q+.098*r*Math.cos(a),.766+.069*r*Math.sin(a),.041);
          },s>0);
        }
        break;
      case 'van':
        bar(black,.011,.58,.931,.794,.372);
        for(let i=0;i<4;i++)led(.627+.029*i,.902,.679+.079*i,.038,.029);
        break;
      case 'kei':
        bar(black,.013,.55,.934,.735,.317);
        for(const y of [.645,.831])led(.596,.875,y,.041);
        for(const q of [.596,.831])led(q,q+.044,.739,.168);
        break;
      case 'suv':
        panel(black,.013,[.4,.79,.948],[.657,.695,.863],[.936,.806,.986]);
        for(const y of [.839,.905]){
          led(.427,.657,y,.027,-.095);
          led(.657,.919,y-.095,.027,.112);
        }
        break;
      case 'truck':
        bar(black,.012,.428,.93,.536,.227);
        for(let i=0;i<3;i++)led(.467+i*.149,.581+i*.149,.536,.119);
        break;
    }
    panel(black,.012,[0,.193,.384],[outlet,.206,.406],[.938,.227,.294+rise]);
    for(let i=0;i<fins;i++){
      const q=.058+i*(outlet-.148)/fins;
      bar(slate,.024,q,q+.025,.261,.124,.012);
    }
    const count=kind==='coupe'||kind==='wagon'||kind==='pickup'?2:1;
    for(let i=0;i<count;i++){
      const q=outlet+.131*(i-.5*(count-1)),rx=count===2?.061:.092;
      oval(bright,.025,q,.316,rx,.053);
      oval(black,.037,q,.316,rx-.012,.039);
    }
    bar(garnet,.02,0,.1,.341,.044);
    bar(ruby,.028,0,.078,.346,.017);
  }
}
