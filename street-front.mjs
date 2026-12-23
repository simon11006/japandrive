import {Color} from './vendor/three.module.js';

// Street fittings use the painted nose as their surface. A station gives
// lateral position (0 = centre, 1 = fender), lower and upper heights in metres.
// Keep these in the trim batch so a new face doesn't cost extra draw calls.
const black='#0c1219',charcoal='#29333e',slate='#506071',silver='#a4b2be';
const bright='#e1ebf0',ice='#edfaff',reflector='#8298ab',amber='#e49a41';
const mix=(a,b,t)=>a+(b-a)*t;

// Bake the reflector gradient into the same vertices as the lens.
function gradient(...hex){
  const colors=hex.map(c=>new Color(c));
  return (_,v)=>{
    const t=v*(colors.length-1),i=Math.min(colors.length-2,Math.floor(t));
    return colors[i].clone().lerp(colors[i+1],t-i);
  };
}
const finish=new Map([
  [silver,gradient('#536370','#e8f3fb','#788996')],
  [reflector,gradient('#cadce9','#8194ab','#344657')],
  [slate,gradient('#1f2931','#728190','#384552')],
  [bright,gradient('#a5bbcb','#f4fcff','#94a8b8')],
  [charcoal,gradient('#1a222c','#374453','#141920')],
  [black,gradient('#212a33','#070a0e','#080c10')],
  [amber,gradient('#b36b22','#ffd486','#8c521e')]
]);

export function fitStreetFront({kind,cap,trim,signals,top,W}){
  for(const side of [-1,1]){
    const point=(q,h,depth)=>cap(-1,side*q,(h-.19)/(top-.19),depth);
    function panel(color,depth,...stations){
      const batch=color===null?signals:trim;
      for(let i=1;i<stations.length;i++){
        const [a,b,c]=stations[i-1], [x,y,z]=stations[i];
        const cols=Math.ceil((x-a)/(x>.87?.062:.105));
        const shade=finish.get(color);
        const rows=Math.max(shade?2:1,Math.ceil(Math.max(c-b,z-y)/.105));
        batch.patch(cols,rows,(u,v)=>{
          const bevel=shade?.004*4*v*(1-v):0;
          return point(mix(a,x,u),mix(mix(b,y,u),mix(c,z,u),v),depth+bevel);
        },side>0,shade||color);
      }
    }
    const bar=(color,d,a,b,y,h,slope=0)=>panel(color,d,[a,y-h/2,y+h/2],[b,y+slope-h/2,y+slope+h/2]);
    // Overlay a live flasher on exactly the same lens. The renderer mirrors
    // the lit instance for a left turn, so build that geometry just once.
    function indicator(a,b,y,h,slope=0){
      bar(amber,.031,a,b,y,h,slope);
      if(side>0)bar(null,.04,a,b,y,h,slope);
    }
    function oval(color,d,q,h,rx,ry,tilt=0){
      trim.patch(16,4,(u,v)=>{
        const angle=Math.PI*u;
        const x=-Math.cos(angle),y=Math.sin(angle)*(2*v-1);
        return point(q+rx*x,h+ry*y+tilt*x,d+.008*(1-x*x-y*y));
      },side>0,finish.get(color)||color);
    }
    function optic(q,h,r){
      const x=r/(W-.07);
      oval(silver,.023,q,h,x,r);
      trim.closeUp(()=>{
        oval(black,.027,q,h,x*.81,r*.81);
        oval(reflector,.032,q,h+.003,x*.65,r*.65);
        oval(ice,.037,q-.009,h+r*.31,x*.39,r*.21);
      });
    }
    function fog(q,h){
      oval(black,.013,q,h,.096,.074);
      optic(q,h,.045);
    }
    switch(kind){
      case 'coupe':
        // Swept blades with a tucked-under intake and two corner ducts.
        panel(black,.012,[.245,.634,.656],[.48,.587,.678],[.795,.618,.735],[.961,.701,.74]);
        panel(reflector,.017,[.377,.635,.65],[.526,.612,.657],[.84,.657,.716],[.922,.701,.722]);
        panel(ice,.024,[.285,.64,.647],[.51,.644,.672],[.785,.692,.716],[.93,.719,.727]);
        for(const q of [.525,.619,.713])bar(bright,.025,q,q+.066,.611+(q-.52)*.14,.023,.011);
        indicator(.79,.886,.646,.022,.036);
        panel(black,.012,[0,.272,.536],[.402,.287,.514],[.569,.321,.411],[.59,.343,.366]);
        for(let i=0;i<3;i++)bar(charcoal,.02,0,.515-i*.055,.329+i*.053,.016,.026-i*.016);
        panel(black,.013,[.635,.313,.342],[.796,.335,.513],[.917,.385,.561],[.937,.43,.543]);
        bar(slate,.021,.766,.888,.364,.02,.048);
        break;
      case 'hatch':
        // High, slightly oval lamps and a curved, body-coloured bumper.
        oval(black,.012,.687,.695,.246,.114,.072);
        oval(reflector,.016,.687,.695,.221,.097,.062);
        optic(.639,.685,.071);
        bar(ice,.027,.708,.847,.77,.023,.035);
        indicator(.774,.86,.69,.041,.029);
        panel(black,.012,[0,.614,.68],[.254,.63,.685],[.399,.668,.689]);
        bar(silver,.02,0,.233,.658,.014,.007);
        panel(black,.012,[0,.277,.538],[.28,.293,.532],[.466,.334,.49],[.52,.392,.429]);
        bar(slate,.02,0,.412,.341,.018,.046);
        fog(.736,.392);
        break;
      case 'wagon':
        // Narrow fluted grille, stepped light guides and long bumper slots.
        panel(silver,.012,[0,.549,.806],[.321,.575,.802],[.435,.744,.794]);
        panel(black,.018,[0,.571,.785],[.305,.595,.782],[.401,.748,.777]);
        for(let i=0;i<6;i++){
          const q=.025+.052*i;
          panel(slate,.023,[q,.581+.078*q,.779],[q+.016,.583+.078*q,.779]);
        }
        panel(black,.013,[.365,.656,.683],[.442,.631,.792],[.851,.649,.798],[.96,.744,.787]);
        bar(ice,.024,.45,.919,.754,.031,.014);
        bar(ice,.024,.425,.48,.659,.03,.101);
        bar(reflector,.02,.513,.789,.69,.056,.006);
        bar(bright,.025,.541,.736,.688,.023,.003);
        indicator(.808,.895,.684,.036,.037);
        bar(black,.012,0,.913,.352,.128,.025);
        bar(silver,.019,0,.902,.287,.026,.025);
        bar(bright,.023,.634,.852,.371,.033,.004);
        break;
      case 'pickup':
        // Tall framed radiator with heavy crossbars, stacked headlamps
        // and a stepped protective bumper with a central skid plate.
        panel(silver,.011,[0,.559,.949],[.482,.559,.949],[.533,.61,.907]);
        panel(black,.017,[0,.592,.918],[.467,.592,.918],[.501,.626,.888]);
        for(const h of [.655,.761,.867])bar(slate,.022,0,.484,h,.045);
        bar(silver,.026,0,.484,.773,.018);
        panel(black,.012,[.55,.593,.942],[.903,.605,.936],[.956,.665,.885]);
        for(const h of [.693,.828]){
          bar(reflector,.018,.582,.84,h,.103);
          bar(bright,.022,.61,.79,h,.056);
        }
        bar(ice,.025,.576,.88,.91,.028);
        bar(ice,.025,.86,.894,.775,.269);
        indicator(.591,.84,.632,.032);
        panel(charcoal,.014,[0,.202,.54],[.501,.202,.54],[.61,.264,.565],[.974,.317,.565]);
        panel(silver,.02,[0,.213,.324],[.412,.213,.324],[.526,.285,.324]);
        bar(black,.02,.58,.92,.431,.146,.012);
        bar(bright,.025,.678,.86,.427,.051,.005);
        break;
      case 'sedan':
        // A shallow chrome V with twin projectors and a painted lower lip.
        panel(silver,.011,[0,.525,.71],[.335,.579,.721],[.46,.689,.734]);
        panel(black,.016,[0,.555,.689],[.323,.603,.701],[.419,.69,.707]);
        for(let i=0;i<3;i++)bar(i===2?bright:slate,.021,0,.32,.579+i*.044,.012,.04-i*.014);
        panel(black,.013,[.389,.621,.636],[.506,.59,.733],[.807,.633,.768],[.949,.715,.777]);
        panel(reflector,.018,[.433,.628,.644],[.541,.61,.702],[.835,.654,.748],[.909,.719,.753]);
        optic(.567,.659,.047);
        optic(.712,.686,.05);
        bar(bright,.026,.483,.904,.721,.02,.043);
        indicator(.801,.89,.664,.027,.049);
        panel(black,.012,[0,.284,.396],[.471,.296,.404],[.563,.397,.415]);
        bar(slate,.018,0,.487,.331,.013,.015);
        panel(charcoal,.013,[.604,.32,.368],[.865,.328,.456],[.913,.398,.46]);
        bar(silver,.022,.589,.893,.319,.023,.02);
        break;
      case 'van':
        // Slim upper running lights over separate vertical lamp pods.
        panel(black,.012,[0,.344,.869],[.355,.39,.869],[.537,.735,.87],[.949,.782,.875]);
        for(let i=0;i<5;i++){
          const y=.418+.086*i;
          bar(i%2?silver:slate,.019,0,.351+i*.043,y,.03,.024);
        }
        bar(bright,.022,0,.522,.819,.024,.008);
        bar(ice,.024,.543,.927,.828,.043,.009);
        panel(charcoal,.012,[.505,.455,.596],[.599,.397,.72],[.905,.392,.731],[.95,.478,.655]);
        for(const h of [.515,.622]){
          bar(black,.018,.626,.884,h,.096);
          bar(bright,.023,.66,.833,h,.048);
        }
        indicator(.616,.896,.692,.034,.005);
        bar(black,.012,0,.911,.283,.097,.037);
        bar(silver,.019,0,.87,.243,.022,.032);
        break;
      case 'kei':
        // Round retro lamps, small capsule grille and a bright bumper.
        oval(black,.012,.663,.728,.242,.166);
        oval(bright,.016,.663,.728,.219,.149);
        oval(charcoal,.019,.663,.728,.187,.124);
        optic(.663,.729,.095);
        panel(charcoal,.012,[0,.646,.793],[.248,.646,.793],[.321,.67,.769],[.352,.704,.735]);
        for(const y of [.692,.744])bar(silver,.02,0,.308,y,.014);
        bar(black,.014,.566,.814,.497,.066);
        indicator(.59,.79,.497,.042);
        bar(silver,.012,0,.952,.367,.073);
        bar(bright,.017,0,.951,.388,.016);
        bar(black,.012,0,.511,.268,.072);
        break;
      case 'suv':
        // Recessed hexagonal grille, floating eyebrows and broad cladding.
        panel(charcoal,.012,[0,.433,.816],[.36,.433,.816],[.555,.686,.755]);
        panel(black,.017,[0,.464,.785],[.345,.464,.785],[.511,.685,.735]);
        for(let i=0;i<4;i++){
          const q=.035+i*.096;
          bar(slate,.022,q,q+.037,.64,.236);
        }
        panel(black,.012,[.421,.802,.826],[.592,.748,.877],[.919,.805,.889],[.972,.861,.886]);
        bar(ice,.021,.525,.932,.826,.033,.036);
        indicator(.63,.836,.784,.022,.037);
        panel(charcoal,.013,[.544,.484,.539],[.641,.421,.682],[.93,.44,.717]);
        bar(black,.018,.661,.881,.565,.209,.008);
        optic(.77,.573,.077);
        panel(charcoal,.012,[0,.201,.383],[.46,.201,.383],[.612,.257,.413],[.956,.29,.413]);
        panel(silver,.019,[0,.234,.312],[.388,.234,.312],[.544,.337,.37]);
        bar(black,.02,.637,.876,.329,.066,.017);
        break;
      case 'truck':
        // Cab-over: ventilation slots in the cab, lamps down in the bumper.
        bar(black,.011,0,.627,.806,.075);
        bar(black,.011,0,.551,.702,.061);
        bar(slate,.017,0,.618,.82,.01);
        bar(charcoal,.014,0,.978,.428,.38);
        bar(black,.018,0,.419,.337,.103);
        bar(slate,.023,0,.408,.339,.014);
        bar(black,.019,.46,.947,.45,.251);
        bar(reflector,.023,.485,.801,.45,.199);
        bar(bright,.027,.508,.774,.463,.137);
        bar(slate,.03,.626,.638,.464,.143);
        indicator(.832,.917,.452,.18);
        bar(silver,.021,0,.914,.607,.02);
        break;
    }
  }
}
