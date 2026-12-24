import { BoxGeometry, Color, MeshStandardMaterial, CanvasTexture, BufferGeometry, Float32BufferAttribute, Mesh, MeshBasicMaterial } from './vendor/three.module.js';

// Cut-corner racing numerals. No installed font dependency or per-car textures.
const glyphs=[
  'M13 0H58L69 11V89L58 100H11L0 89V13Z M22 19V81H47V19Z',
  'M6 17L31 0H52V81H66V100H7V81H29V25L6 39Z',
  'M0 13L13 0H58L69 11V43L59 54L22 70V81H69V100H0V64L10 53L47 37V19H22V31H0Z',
  'M0 0H58L69 11V40L59 49L69 57V89L58 100H0V81H47V59H16V40H47V19H0Z',
  'M34 0H62V60H71V78H62V100H41V78H0V57Z M20 60H41V24Z',
  'M1 0H69V19H22V38H58L69 49V89L58 100H0V81H47V57H1Z',
  'M13 0H66V19H22V38H58L69 49V89L58 100H11L0 89V13Z M22 56V81H47V56Z',
  'M0 0H69V20L32 100H7L46 20H0Z',
  'M11 0H58L69 11V40L60 49L69 58V89L58 100H11L0 89V58L9 49L0 40V11Z M22 18V40H47V18Z M22 58V82H47V58Z',
  'M11 0H58L69 11V87L56 100H3V81H47V62H11L0 51V11Z M22 19V44H47V19Z'
];
let atlas;
function numbers(){
  if(atlas)return atlas;
  const canvas=document.createElement('canvas');
  canvas.width=5*208;
  canvas.height=4*128;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='black';
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle='white';
  const paths=glyphs.map(path=>new Path2D(path));
  for(let i=0;i<20;i++){
    const pair=String(i+1).padStart(2,'0');
    for(let j=0;j<2;j++){
      ctx.setTransform(1,0,-.19,1,i%5*208+40+j*78,Math.floor(i/5)*128+14);
      ctx.fill(paths[pair[j]],'evenodd');
    }
  }
  atlas=new CanvasTexture(canvas);
  atlas.anisotropy=4;
  return atlas;
}

// Both ends share a draw call. Only the small centre section covers the
// road plate. The rest of the graphic continues on the curved body.
export function gridPlates(length){
  const geo=new BufferGeometry(),positions=[],uv=[];
  for(const side of [-1,1]){
    const z=side*(length/2+(side>0?.036:.066));
    const y=side>0?.545:.48;
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
      positions.push(side*(u-.5)*.78,y+(v-.5)*(side>0?.244:.213),z);
      uv.push(u,v);
    }
  }
  geo.setAttribute('position',new Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new Float32BufferAttribute(uv,2));
  const pair=new Mesh(geo,new MeshBasicMaterial({toneMapped:false}));
  pair.name='race-plates';
  return pair;
}

const design=`
  varying vec3 klBody;
  varying float klId;
  uniform sampler2D klDigits;
  const vec3 ink=vec3(.006,.011,.022);
  const vec3 paper=vec3(.97,.98,1.);
  vec3 klTrim(float id){
    float team=mod(id,5.);
    if(team<.5)return vec3(.78,1.,.035);
    if(team<1.5)return vec3(.028,.84,1.);
    if(team<2.5)return vec3(1.,.26,.035);
    if(team<3.5)return vec3(1.,.035,.24);
    return vec3(1.,.71,.01);
  }
  float klBand(float d,float width){
    float edge=max(fwidth(d)*.55,.001);
    return 1.-smoothstep(width-edge,width+edge,abs(d));
  }
  float klNumberMask(float id,vec2 uv){
    vec2 tile=vec2(mod(id-1.,5.),3.-floor((id-1.)/5.));
    float mask=texture2D(klDigits,(tile+clamp(uv,.015,.985))/vec2(5.,4.)).r;
    return smoothstep(.14,.81,mask);
  }
`;

// A tapered number panel and split flashes, mirrored around the digits.
const panel=`
  if(klId<.5)discard;
  vec2 q=klBody.xy-.5;
  float wing=abs(q.x)-q.y*.09;
  if(wing>.45 || abs(q.y)>.50-max(0.,wing-.29)*1.9)discard;
  vec3 accent=klTrim(klId);
  vec3 base=mix(ink,accent,klBand(wing-.329,.032));
  base=mix(base,paper,klBand(wing-.395,.013));
  float digit=klNumberMask(klId,q*vec2(1.81,1.)+.5);
  diffuseColor.rgb=mix(base,paper,digit);
`;

const wrap=`
  vec3 p=klBody;
  float id=floor(klId+.5);
  if(id>.5 && p.y>.18){
    vec3 paint=diffuseColor.rgb;
    vec3 accent=klTrim(id);
    float x=abs(p.x);
    float tail=p.y-klTail;
    // Roof and hood graphics continue down the deck, splitting either
    // side of the number instead of running through its centre.
    float shift=mod(id,3.)-1.;
    float line=p.x-.23*shift;
    float panelEnd=smoothstep(.109,.13,tail-.29*max(0.,x-.29));
    float stripes=p.z>1.45?panelEnd:1.;
    paint=mix(paint,ink,stripes*klBand(line,.127));
    paint=mix(paint,paper,stripes*klBand(line+.099,.016));
    paint=mix(paint,accent,stripes*klBand(line-.168,.023));

    // Splitter and sill, with a narrow matching lip.
    paint=mix(paint,ink,1.-smoothstep(.275,.285,p.y));
    paint=mix(paint,accent,klBand(p.y-.263,.012));
    if(p.z>1.45 && x<.80){
      float sweep=tail-.29*max(0.,x-.29);
      float wing=1.-smoothstep(.696,.714,x-.32*tail);
      paint=mix(paint,ink,klBand(sweep,.124)*wing);
      paint=mix(paint,accent,klBand(sweep+.119,.015)*wing);
      paint=mix(paint,paper,klBand(sweep-.117,.009)*wing);
    }
    if(x>.54 && p.y<1.12){
      float slash=p.y-.338-(.34+.045*shift)*max(0.,p.z+.12);
      if(klStyle==1.)slash=p.y-.47-.51*abs(p.z-.29);
      if(klStyle==2.)slash=p.y-.64-.133*p.z;
      if(klStyle==3.)slash=p.y-.88+.45*max(0.,p.z+.025);
      if(klStyle==4.)slash=p.y-.29-.52*max(0.,p.z-.245);
      if(klStyle==5.)slash=p.y-.48-.34*smoothstep(.14,.9,p.z);
      if(klStyle==6.)slash=p.y-.61+.26*abs(p.z-.34);
      if(klStyle==7.)slash=p.y-.32-.58*max(0.,1.-abs(p.z-.79));
      if(klStyle==8.)slash=p.y-.78+.17*p.z;
      float mask=smoothstep(.631,.65,x)*(1.-smoothstep(1.055,1.067,p.y));
      paint=mix(paint,ink,klBand(slash,.141)*mask);
      paint=mix(paint,accent,klBand(slash-.105,.035)*mask);
      paint=mix(paint,paper,klBand(slash-.18,.014)*mask);
      float cut=p.z-1.24*(p.y-.45);
      paint=mix(paint,accent,klBand(cut-.62,.044)*klBand(slash,.083)*mask);
      paint=mix(paint,paper,klBand(cut-.765,.026)*klBand(slash,.083)*mask);
      if(klStyle==1. || klStyle==3. || klStyle==6. || klStyle==8.){
        float checkers=mod(floor(cut*9.)+floor(p.y*9.),2.);
        paint=mix(paint,paper,.9*checkers*mask*klBand(slash,.087));
      }
      vec2 door=vec2(-sign(p.x)*(p.z+.326),p.y-.596);
      float edge=door.x-.22*door.y;
      if(abs(edge)<.36 && abs(door.y)<.197){
        vec3 base=mix(ink,accent,klBand(edge+.318,.029));
        float digit=klNumberMask(id,door/vec2(.635,.39)+.5);
        paint=mix(base,paper,digit);
      }
    }
    diffuseColor.rgb=paint;
  }
`;

// Zero is reserved for street traffic, even in a batch shared with racers.
export function racePaint(material,grid=false,plate=false,tailHeight=.545,kind,night=false){
  material.customProgramCacheKey=()=>(grid?'kl-grid':'kl-player')+(plate?'-plate':'');
  material.onBeforeCompile=shader=>{
    const style={coupe:0,hatch:1,wagon:2,pickup:3,sedan:4,van:5,kei:6,suv:7,truck:8,prius:4,alphard:2,i30:1,trail:3};
    shader.uniforms.klFill={value:grid?(night?.39:.135):.32};
    shader.uniforms.klStyle={value:style[kind]??0};
    shader.uniforms.klDigits={value:numbers()};
    shader.uniforms.klTail={value:tailHeight};
    const vary='varying vec3 klBody; varying float klId;\n';
    shader.vertexShader=vary+(grid?'attribute float klNumber;\n':'')+
      shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        klBody=${plate?'vec3(uv,0.0)':'position'};
        klId=${grid?'klNumber':'20.0'};
      `);
    shader.fragmentShader=design+'uniform float klStyle; uniform float klTail; uniform float klFill;\n'+
      shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+(plate?panel:wrap));
    // Soft track lighting for numbered race paint, including garage previews.
    // Preserve the black graphics, reflections and the oncoming traffic.
    if(!plate)shader.fragmentShader=shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\nif(klId>.5) totalEmissiveRadiance+=diffuseColor.rgb*klFill;'
    );
  };
}

// The whole kit is one geometry. The mounting points differ between
// a boot lid, a roof spoiler and the rails of an open pickup bed.
export function raceAero(kind,width,length,height,belt,roofEnd){
  const rear=length/2,span=width-.23;
  const points=[],normals=[],colors=[];
  const carbon=new Color('#171e29'), edge=new Color('#485264'), light=new Color('#fa3324');
  const block=(w,h,d,x,y,z,finish=carbon,tilt=0,sweep=0)=>{
    const geometry=new BoxGeometry(w,h,d,sweep?12:1);
    if(sweep){
      const pos=geometry.attributes.position;
      for(let i=0;i<pos.count;i++)pos.setZ(i,pos.getZ(i)+sweep*(2*pos.getX(i)/w)**4);
      geometry.computeVertexNormals();
    }
    geometry.rotateX(tilt);
    geometry.translate(x,y,z);
    const {position,normal}=geometry.attributes;
    for(const j of geometry.index.array){
      points.push(position.getX(j),position.getY(j),position.getZ(j));
      normals.push(normal.getX(j),normal.getY(j),normal.getZ(j));
      colors.push(finish.r,finish.g,finish.b);
    }
    geometry.dispose();
  };
  // Lower valance with vertical fins, a rain light and a narrow front lip.
  const finCount=({coupe:4,hatch:2,wagon:3,sedan:3,van:4,kei:2,suv:3,pickup:2,truck:2})[kind]??3;
  const diffuser=span*(finCount===2?.67:finCount===3?.79:.89);
  block(diffuser,.091,.21,0,.217,rear-.073);
  block(.175,.035,.016,0,.23,rear+.036,light);
  block(span,.035,.254,0,.198,-rear+.079,carbon,0,.122);
  for(const s of [-1,1]){
    for(let i=1;i<=finCount;i++){
      const distance=i*(diffuser/2-.03)/finCount;
      block(.019,.084+.03*i/finCount,.218,s*distance,.196,rear-.067,edge,-.09);
    }
    block(.15,.057,length*.39,s*(width/2-.072),.209,0);
  }
  if(kind!=='truck'){
    const [level,depth,riser]=({
      prius:[1.237,rear-.185,.205],i30:[1.435,1.441,.10],
      alphard:[1.875,2.215,0],trail:[1.466,rear-.181,.182],
      coupe:[belt+.289,rear-.18,.194],sedan:[belt+.272,rear-.183,.201],
      pickup:[belt+.363,rear-.187,.196]
    })[kind]||[height-.038,roofEnd+.046,0];
    const pickup=kind==='pickup'||kind==='trail';
    const wingWidth=pickup?width-.052:span;
    block(wingWidth,.046,.238,0,level,depth,carbon,-.12);
    block(wingWidth,.018,.026,0,level+.028,depth+.108,edge);
    for(const s of [-1,1]){
      if(riser)block(.047,riser+.02,.126,s*(pickup?width/2-.084:.49),level-riser/2,depth,carbon,-.16);
      block(.023,.101,.269,s*wingWidth/2,level,depth,carbon,-.105);
    }
  }
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute(points,3));
  geometry.setAttribute('normal',new Float32BufferAttribute(normals,3));
  geometry.setAttribute('color',new Float32BufferAttribute(colors,3));
  const kit=new Mesh(geometry,new MeshStandardMaterial({vertexColors:true,roughness:.47,metalness:.28}));
  kit.name='race-aero';
  return kit;
}
