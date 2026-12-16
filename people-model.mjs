import * as THREE from './vendor/three.module.js';

// Horizontal anatomical sections [height, half width, half depth, fore/aft].
// A single indexed mesh per kind is shared by the whole crowd.
function sections(rows,n=12){
  const xyz=[],indices=[];
  for(const [j,[y,w,d,z=0]] of rows.entries())for(let i=0;i<n;i++){
    const t=2*Math.PI*i/n;
    xyz.push(w*Math.cos(t),y,z+d*Math.sin(t));
    if(!j)continue;
    const a=(j-1)*n+i,b=(j-1)*n+(i+1)%n;
    indices.push(a,a+n,b,b,a+n,b+n);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  g.setIndex(indices);g.computeVertexNormals();return g;
}
const torso=()=>sections([[0,.01,.01],[.012,.48,.44],[.10,.49,.48],[.28,.425,.435],[.50,.45,.49,-.015],
  [.70,.495,.5,-.045],[.82,.494,.45],[.902,.424,.39],[.985,.20,.315],[1,.05,.1]]);
const head=()=>sections([[0,.10,.18,-.18],[.055,.24,.33,-.14],[.19,.37,.415,-.065],[.40,.477,.49],
  [.57,.49,.50],[.77,.45,.48,.03],[.93,.33,.33,.04],[1,0,0]]);
const limbShape=()=>sections([[-.5,.28,.30],[-.46,.36,.38],[-.23,.42,.44],[.12,.49,.50],[.34,.5,.5],[.5,.425,.43]],9);

// One planted foot moves backwards in local space by the distance travelled.
// Solve the knee position from thigh and shin lengths, lifting the swing foot.
export function stridePose(metres,scale=1,blend=1){
  const phase=metres/(1.36*scale),cycle=phase-Math.floor(phase);
  const bob=.028*Math.sin(2*Math.PI*cycle)**2*blend;
  const hip=.894+bob;
  const feet=[0,.5].map(offset=>{
    const t=(cycle+offset)%1;
    const u=Math.max(0,t*2-1);
    const z=(t<.5?1.36*t-.34:.34-.68*u*u*(3-2*u))*blend;
    const y=.079+.125*Math.sin(u*Math.PI)*blend;
    const dy=hip-y,len=Math.hypot(dy,z);
    const half=Math.acos(Math.min(1,len/.898));
    const angle=Math.atan2(-z,dy);
    return {thigh:angle+half,shin:angle-half,y,z,roll:.28*Math.sin(2*Math.PI*u)*blend};
  });
  return {hip,bob,feet,swing:Math.cos(2*Math.PI*cycle)*blend};
}

// Shared geometry/instancing keeps animated people inexpensive in mirrors
// and on phones. Positions are in metres; feet use the same road surface.
export class PeopleModels {
  constructor(scene){
    this.group=new THREE.Group();scene.add(this.group);
    this.batches={};this.motion=new WeakMap();this.axis=new THREE.Vector3(1,0,0);
    for(const [kind,geometry]of Object.entries({torso:torso(),head:head(),limb:limbShape(),box:new THREE.BoxGeometry(1,1,1),round:new THREE.SphereGeometry(.5,10,7),tube:new THREE.CylinderGeometry(.5,.5,1,8)})){
      const mesh=new THREE.InstancedMesh(geometry,new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.82}),kind==="round"?1152:kind==="head"?64:512);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.count=0;
      this.group.add(mesh);this.batches[kind]=mesh;
    }
    this.root=new THREE.Matrix4();this.part=new THREE.Matrix4();this.quat=new THREE.Quaternion();this.vector=new THREE.Vector3();this.size=new THREE.Vector3();this.color=new THREE.Color();
  }
  update(people,renderer,time,focus){
    for(const mesh of Object.values(this.batches))mesh.count=0;
    const add=(kind,color,x,y,z,sx,sy,sz,rotation=0)=>{
      const mesh=this.batches[kind];if(mesh.count>=mesh.instanceMatrix.count)return;
      this.quat.setFromAxisAngle(this.axis,rotation);
      this.part.compose(this.vector.set(x,y,z),this.quat,this.size.set(sx,sy,sz)).premultiply(this.root);
      mesh.setMatrixAt(mesh.count,this.part);mesh.setColorAt(mesh.count++,this.color.set(color));
    };
    const limb=(color,x,y,z,length,angle,radius)=>add('limb',color,x,y-Math.cos(angle)*length/2,z-Math.sin(angle)*length/2,radius,length,radius,angle);
    // Preserve complete models for nearby crossings, even along busy blocks.
    const range=p=>Math.hypot(p.x-focus.x,p.y-focus.y);
    const visible=people.filter(p=>range(p)<110);
    const priority=p=>range(p)+(p.state==='strolling'?16:p.state==='walking'?-45:0);
    visible.sort((a,b)=>priority(a)-priority(b));
    for(const p of visible.slice(0,[26,40,54][renderer.quality]||40)){
      const police=p.kind==='police',seed=p.outfit||0,scale=p.scale||1;
      const near=range(p)<32;
      const last=this.motion.get(p);
      const dt=last?Math.min(.1,Math.max(0,time-last.time)):0;
      const turn=p.heading-(last?.yaw??p.heading);
      const yaw=(last?.yaw??p.heading)+Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-dt*10));
      const moving=!police&&p.walked>(last?.walked??0);
      const blend=last?last.blend+((moving?1:0)-last.blend)*(1-Math.exp(-dt*13)):0;
      this.motion.set(p,{time,yaw,blend,walked:p.walked||0});
      const {feet,hip,swing}=stridePose(p.walked||0,scale,blend);
      const sway=.026*Math.sin((p.walked||0)*4.62/scale)*blend;
      const breath=.004*Math.sin(time*2.8+seed);
      this.root.makeRotationY(-yaw);this.root.scale(this.size.setScalar(scale));
      const surface=p.state==='walking'?.12+.139*Math.max(0,1-Math.min(p.progress,1-p.progress)*12):.259;
      this.root.setPosition(renderer.local(p,surface));
      const shirt=police?'#65869d':p.color,pants=police?'#162e46':['#34414b','#453631','#222536','#696055','#30465a'][seed%5];
      const skin=['#ceaa8a','#9b7057','#d2a17b','#e2bc9e'][seed%4];
      const hair=police?'#20384c':['#3e322c','#251e1e','#39312a','#735338','#a09a8b'][seed%5];
      const width=police?.406:.353+(seed%6)*.012;
      const h=hip-.894+breath,z=-.018-.028*blend;
      const coat=!police&&seed%4===1;
      add('round',pants,sway,hip+.006,0,width*.85,.205,.248);
      add('torso',shirt,sway,(coat?.748:.908)+h,0,width,coat?.742:.582,.259,-.04*blend);
      add('tube',skin,sway,1.485+h,z,.112,.14,.111);
      add('head',skin,sway,1.514+h,z,.186,.226,.211);
      add('round',hair,sway,1.689+h,z+.011,.201,.139,.222);
      add('round',hair,sway,1.626+h,z+.072,.192,.189,.115);
      if(!police&&seed%3===1)add('round',hair,sway,1.544+h,z+.104,.15,.275,.107,-.14);
      if(!police&&seed%6===4)add('round',hair,sway,1.69+h,z+.112,.108,.096,.10);
      if(near){
        const glasses=seed%7===3;
        for(const side of [-1,1]){
          add('box',hair,sway+side*.037,1.635+h,z-.099,.041,.007,.011);
          add('round','#302729',sway+side*.037,1.615+h,z-.096,.018,.011,.013);
          if(glasses)add('box','#253039',sway+side*.039,1.618+h,z-.104,.073,.036,.009);
          add('round',skin,sway+side*.09,1.609+h,z,.023,.047,.033);
        }
        add('box','#895246',sway,1.566+h,z-.096,.042,.006,.007);
        add('round',skin,sway,1.598+h,z-.099,.026,.039,.031);
        add('tube',shirt,sway,1.457+h,-.014,.164,.037,.158);
        if(coat)add('box','#424349',sway,1.211+h,-.143,.012,.416,.007,-.04*blend);
      }
      for(const [i,side] of [-1,1].entries()){
        const foot=feet[i],x=side*.089+sway*.4;
        const kneeY=hip-.449*Math.cos(foot.thigh),kneeZ=-.449*Math.sin(foot.thigh);
        limb(pants,x,hip,0,.458,foot.thigh,.169);
        limb(pants,x,kneeY+.009,kneeZ,.457,foot.shin,.135);
        add('round',pants,x,kneeY,kneeZ,.131,.132,.13);
        add('round',seed%4===3?'#d4d1c9':'#23252a',x,foot.y-.018,foot.z-.057,.12,.118,.252,foot.roll);
        const arm=side*swing*.36-.10,forearm=arm+.35+.16*blend;
        const shoulder=side*width*.51+sway,armZ=z*.52+side*.031*swing;
        const elbowY=1.366+h-.297*Math.cos(arm),elbowZ=armZ-.297*Math.sin(arm);
        add('round',shirt,shoulder,1.356+h,armZ,.136,.168,.141);
        limb(shirt,shoulder,1.366+h,armZ,.32,arm,.133);
        limb(!police&&seed%3===0?skin:shirt,shoulder,elbowY,elbowZ,.272,forearm,.104);
        add('round',police?'#eff3ed':skin,shoulder,elbowY-.305*Math.cos(forearm),elbowZ-.305*Math.sin(forearm),.081,.137,.081,forearm);
      }
      if(police){
        add('tube','#edf1e9',0,1.748,0,.229,.075,.244);
        add('box','#182d43',0,1.718,-.111,.28,.045,.18);
        add('box','#dae9a0',-.15,1.20,-.13,.055,.40,.04);
        add('box','#dae9a0',.15,1.20,-.13,.055,.40,.04);
        add('box','#dae9a0',0,1.03,-.14,.36,.06,.035);
        add('box','#203441',0,.91,-.03,.37,.055,.29);
        add('box','#203441',-.12,1.30,-.18,.075,.12,.04);
        add('round','#e5ce79',.1,1.33,-.16,.065,.065,.015);
      }else if(seed%3===1){
        add('box','#b69c74',.269,.678+h,.14*swing-.05,.124,.267,.266);
      }else if(seed%3===0){
        add('round','#645d53',sway,1.203+h,.144,.30,.402,.169);
      }
    }
    for(const mesh of Object.values(this.batches)){mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;}
  }
}
