import {panels,black,charcoal,slate,silver,bright,reflector,garnet,ruby} from './street-panels.mjs';

// Height of the plate and bumper ledge, ledge depth and corner setback, in metres.
export const rearProfile={
  coupe: {plate:.536,sill:.39,flare:.022,drop:.066},
  hatch: {plate:.397,sill:.474,flare:.032,drop:.052},
  wagon: {plate:.655,sill:.35,flare:.038,drop:.017},
  pickup:{plate:.375,sill:.382,flare:.048,drop:-.019},
  sedan: {plate:.614,sill:.448,flare:.029,drop:.046},
  van:   {plate:.69,sill:.312,flare:.031,drop:-.01},
  kei:   {plate:.57,sill:.326,flare:.04,drop:.012},
  suv:   {plate:.605,sill:.418,flare:.046,drop:.028},
  truck: {plate:.493,sill:.375,flare:.034,drop:-.025}
};

export function fitStreetRear(parts){
  const {kind,trim,brakes,W,screen}=parts;
  for(const side of [-1,1]){
    const {panel,bar,point,indicator,oval,surface}=panels(parts,1,side);
    function stop(a,b,y,h,slope=0){
      bar(ruby,.021,a,b,y,h,slope);
      surface(brakes,null,.029,[a,y-h*.36,y+h*.36],[b,y+slope-h*.36,y+slope+h*.36]);
    }
    // A circular light guide around a separate reversing lamp.
    function ring(q,y,r){
      const draw=(target,color,d,inside,outside)=>target.patch(24,1,(u,v)=>{
        const a=u*2*Math.PI,rad=r*(inside+(outside-inside)*v);
        return point(q+rad*Math.cos(a)/(W-.075),y+rad*Math.sin(a),d);
      },side>0,color);
      oval(black,.011,q,y,r*1.19/(W-.075),r*1.19);
      draw(trim,garnet,.02,.32,1.08);
      draw(trim,ruby,.025,.535,.963);
      draw(brakes,null,.03,.593,.897);
      oval(bright,.024,q,y,r*.37/(W-.075),r*.37);
    }
    // Trace the shut line across the sill and up each side of the opening.
    function seam(...path){
      for(let i=1;i<path.length;i++){
        const [q,y]=path[i-1],[x,h]=path[i];
        const dx=x-q,dy=h-y,len=Math.hypot(dx,dy);
        trim.patch(Math.ceil(len/.057),1,(u,v)=>{
          const n=(v-.5)*.008/len;
          return point(q+u*dx-dy*n,y+u*dy+dx*n,.011);
        },side<0,'#303941');
      }
    }
    function handle(y,w){
      bar(black,.015,0,w,y,.047);
      bar(silver,.022,0,w+.007,y+.02,.02);
    }
    switch(kind){
      case 'coupe':
        // Swept tips connected by a slim running light below the deck lip.
        panel(black,.012,[0,.749,.865],[.485,.721,.868],[.899,.758,.914],[.97,.82,.908]);
        panel(garnet,.018,[0,.798,.845],[.51,.774,.85],[.928,.804,.89]);
        bar(ruby,.026,0,.482,.827,.022,.001);
        stop(.477,.936,.825,.045,.047);
        indicator(.674,.894,.778,.027,.026);
        bar(bright,.024,.503,.635,.764,.02,.009);
        seam([0,.691],[.36,.693],[.51,.72]);
        bar(black,.013,0,.107,.682,.027);
        panel(charcoal,.012,[0,.191,.31],[.412,.196,.31],[.79,.21,.388],[.962,.25,.432]);
        bar(ruby,.022,.641,.911,.399,.024,.047);
        oval(silver,.02,.682,.281,.108,.041);
        oval(black,.03,.682,.281,.089,.032);
        break;
      case 'hatch':
        // Rounded liftgate, paired halo lamps and low bumper-mounted plate.
        ring(.707,.817,.148);
        indicator(.585,.826,.608,.04,.026);
        seam([0,.559],[.289,.562],[.465,.62],[.489,.782],[.485,.984]);
        handle(.718,.098);
        panel(black,.012,[0,.196,.259],[.307,.203,.26],[.536,.218,.301],[.83,.238,.372],[.958,.27,.371]);
        oval(garnet,.017,.776,.318,.107,.039);
        oval(ruby,.024,.776,.321,.084,.025);
        break;
      case 'wagon':
        // L-shaped corner lamps climb the pillars beside the rear glass.
        panel(black,.013,[.5,.714,.819],[.77,.699,.836],[.79,.698,1.006],[.948,.709,.997]);
        panel(garnet,.018,[.526,.727,.804],[.812,.721,.822],[.823,.72,.985],[.931,.723,.973]);
        stop(.537,.893,.772,.053,.01);
        stop(.844,.914,.881,.188);
        trim.patch(3,4,(u,v)=>{
          const q=.798+.14*u, rim=point(q,parts.top,.008),glass=screen(1,side*(.863+.108*u),0,.017);
          return rim.map((n,i)=>n+v*(glass[i]-n));
        },side<0,garnet);
        indicator(.684,.915,.738,.029);
        bar(bright,.023,.547,.666,.736,.023);
        trim.patch(3,10,(u,v)=>screen(1,side*(.863+.108*u+.034*v),.81*v,.017),side<0,garnet);
        trim.patch(1,10,(u,v)=>screen(1,side*(.893+.032*u+.041*v),.78*v,.021),side<0,ruby);
        bar(silver,.021,0,.499,.774,.031,.005);
        seam([0,.426],[.54,.429],[.66,.478],[.713,.7]);
        bar(slate,.016,0,.677,.375,.041);
        panel(charcoal,.013,[0,.198,.292],[.583,.202,.294],[.934,.219,.355]);
        bar(silver,.023,0,.574,.234,.026);
        bar(ruby,.021,.726,.912,.353,.037,.018);
        break;
      case 'pickup':
        // Recessed pressed tailgate, upright C lamps and side steps.
        seam([0,.542],[.665,.542],[.694,.579],[.697,1.126]);
        for(const y of [.694,.96]){
          bar('#5b6670',.01,0,.554,y,.012);
          bar(silver,.011,0,.553,y-.013,.009);
        }
        bar(black,.013,0,.136,1.051,.079);
        bar(slate,.019,0,.11,1.066,.026);
        panel(black,.012,[.719,.595,1.087],[.937,.603,1.06],[.963,.66,1.021]);
        bar(garnet,.017,.735,.939,.839,.432);
        for(const y of [.682,1.006])stop(.755,.918,y,.073);
        stop(.873,.925,.842,.257);
        indicator(.753,.846,.905,.07);
        bar(bright,.024,.753,.846,.78,.063);
        panel(charcoal,.014,[0,.201,.498],[.352,.204,.498],[.501,.275,.509],[.94,.269,.531]);
        bar(silver,.022,.391,.944,.419,.129,.014);
        bar(black,.028,.645,.925,.379,.075);
        bar(ruby,.031,.474,.597,.435,.046);
        break;
      case 'sedan':
        // Split wraparound lenses and a bright arch over the plate recess.
        panel(black,.013,[.289,.772,.822],[.604,.731,.906],[.928,.744,.934],[.968,.82,.92]);
        panel(garnet,.017,[.338,.779,.821],[.596,.746,.889],[.944,.773,.916]);
        stop(.372,.603,.806,.043,.045);
        stop(.633,.929,.854,.061,.024);
        bar(bright,.023,.426,.604,.774,.024,.004);
        indicator(.637,.909,.774,.037,.027);
        bar(silver,.016,0,.335,.758,.033,.017);
        seam([0,.484],[.401,.489],[.526,.526],[.621,.73]);
        bar(black,.019,.609,.621,.818,.16);
        bar(charcoal,.012,0,.934,.233,.077,.017);
        bar(silver,.02,0,.904,.281,.018,.019);
        bar(garnet,.015,.631,.897,.359,.046,.023);
        bar(ruby,.02,.669,.875,.36,.023,.021);
        break;
      case 'van':
        // A broad smoked garnish with vertically stacked light guides.
        panel(black,.013,[0,.816,.974],[.652,.809,.981],[.681,.545,1.001],[.944,.571,.987]);
        bar(silver,.022,0,.665,.835,.038);
        bar(slate,.02,0,.652,.942,.019);
        bar(garnet,.019,.699,.932,.844,.274);
        for(const y of [.749,.835,.921])stop(.711,.913,y,.053,.019);
        indicator(.703,.914,.665,.045,.014);
        bar(bright,.024,.707,.913,.607,.031,.012);
        seam([0,.383],[.518,.383],[.639,.43],[.654,.805]);
        bar(charcoal,.012,0,.95,.265,.121,.016);
        bar(silver,.021,0,.934,.295,.018,.017);
        bar(ruby,.017,.748,.905,.435,.044,.006);
        break;
      case 'kei':
        // Square cargo hatch with small, low-set lanterns at each corner.
        seam([0,.416],[.477,.416],[.577,.47],[.597,.983]);
        handle(.777,.16);
        panel(black,.012,[.641,.422,.743],[.7,.39,.779],[.883,.396,.769],[.951,.456,.723]);
        bar(garnet,.018,.679,.912,.58,.31);
        ring(.791,.654,.079);
        indicator(.692,.889,.525,.053);
        bar(bright,.024,.708,.882,.458,.04);
        bar(silver,.014,0,.96,.312,.064);
        bar(black,.021,.541,.81,.303,.092);
        bar(ruby,.029,.593,.753,.306,.034);
        break;
      case 'suv':
        // Forked upper lamps, deep corner pods and a satin lower guard.
        panel(black,.013,[.216,.855,.89],[.636,.832,.975],[.689,.69,.991],[.87,.749,1.002],[.954,.898,.988]);
        panel(garnet,.018,[.316,.851,.887],[.711,.85,.97],[.942,.909,.971]);
        stop(.337,.884,.878,.05,.066);
        stop(.704,.835,.74,.063,.177);
        bar(bright,.021,.498,.654,.842,.027,.018);
        seam([0,.497],[.445,.496],[.583,.563],[.654,.817]);
        handle(.792,.125);
        panel(charcoal,.012,[0,.192,.368],[.442,.202,.369],[.637,.257,.503],[.711,.254,.606],[.942,.294,.661]);
        panel(silver,.019,[0,.213,.319],[.365,.219,.321],[.528,.309,.369]);
        for(const q of [.123,.268])bar(slate,.025,q,q+.048,.26,.068);
        bar(black,.021,.732,.922,.501,.168,.04);
        indicator(.756,.895,.546,.041,.025);
        bar(ruby,.027,.757,.889,.463,.039,.023);
        break;
      case 'truck':
        // Twin-door box, dark lamp carrier and a low underride guard.
        bar(slate,.013,0,.906,.986,.066);
        bar(black,.009,0,.972,.517,.327);
        bar(silver,.017,.362,.938,.516,.225);
        bar(black,.022,.376,.928,.516,.178);
        bar(bright,.031,.397,.511,.518,.144);
        stop(.543,.743,.518,.144);
        indicator(.776,.903,.518,.144);
        bar(silver,.015,0,.933,.258,.096);
        for(const a of [0,.354,.708])bar(ruby,.022,a,a+.174,.259,.051);
        bar(charcoal,.013,.539,.641,.81,.285);
        bar(charcoal,.015,.412,.504,.334,.075);
        break;
    }
  }
}
