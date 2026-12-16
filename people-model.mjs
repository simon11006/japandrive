import * as THREE from './vendor/three.module.js';

// Shared geometry/instancing keeps animated people inexpensive in mirrors
// and on phones. Positions are in metres; feet use the same road surface.
export class PeopleModels {
  constructor(scene){
    this.group=new THREE.Group();scene.add(this.group);
    this.batches={};
    for(const [kind,geometry]of Object.entries({box:new THREE.BoxGeometry(1,1,1),round:new THREE.SphereGeometry(.5,10,7),tube:new THREE.CylinderGeometry(.5,.5,1,8)})){
      const mesh=new THREE.InstancedMesh(geometry,new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.82}),768);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.count=0;
      this.group.add(mesh);this.batches[kind]=mesh;
    }
    this.root=new THREE.Matrix4();this.part=new THREE.Matrix4();this.quat=new THREE.Quaternion();this.vector=new THREE.Vector3();this.size=new THREE.Vector3();this.color=new THREE.Color();
  }
  update(people,renderer,time,focus){
    for(const mesh of Object.values(this.batches))mesh.count=0;
    const add=(kind,color,x,y,z,sx,sy,sz,rotation=0)=>{
      const mesh=this.batches[kind];if(mesh.count>=mesh.instanceMatrix.count)return;
      this.quat.setFromAxisAngle(new THREE.Vector3(1,0,0),rotation);
      this.part.compose(this.vector.set(x,y,z),this.quat,this.size.set(sx,sy,sz)).premultiply(this.root);
      mesh.setMatrixAt(mesh.count,this.part);mesh.setColorAt(mesh.count++,this.color.set(color));
    };
    const limb=(color,x,y,z,length,angle,radius)=>add('tube',color,x,y-Math.cos(angle)*length/2,z-Math.sin(angle)*length/2,radius,length,radius,angle);
    // Preserve complete models for nearby crossings, even along busy blocks.
    const range=p=>Math.hypot(p.x-focus.x,p.y-focus.y);
    const visible=people.filter(p=>range(p)<110);
    const priority=p=>range(p)+(p.state==='strolling'?16:p.state==='walking'?-45:0);
    visible.sort((a,b)=>priority(a)-priority(b));
    for(const p of visible.slice(0,[26,40,54][renderer.quality]||40)){
      const police=p.kind==='police',walking=['approach','leaving','strolling','walking'].includes(p.state),
        swing=walking?Math.sin(p.walked*5)*.48:0,seed=p.outfit||0;
      this.root.makeRotationY(-p.heading);this.root.scale(this.size.setScalar(p.scale||1));
      const surface=p.state==='walking'?.12+.139*Math.max(0,1-Math.min(p.progress,1-p.progress)*12):.259;
      this.root.setPosition(renderer.local(p,surface+(walking?.024*Math.abs(swing):0)));
      const shirt=police?'#65869d':p.color,pants=police?'#162e46':['#34414b','#453631','#222536','#696055','#30465a'][seed%5],skin=['#ceaa8a','#9b7057','#d2a17b','#e2bc9e'][seed%4];
      if(range(p)<32){
        for(const side of [-1,1]){
          add('box','#392e28',side*.046,1.643,-.117,.022,.014,.016);
          add('round',skin,side*.116,1.606,-.018,.038,.064,.047);
        }
        add('box','#895246',0,1.565,-.113,.051,.009,.009);
        add('round',skin,0,1.603,-.129,.041,.048,.046);
      }
      add('round',pants,0,.84,0,.34,.22,.26);
      add('round',shirt,0,1.14,0,.43,.62,.29);
      add('tube',skin,0,1.46,0,.12,.13,.12);
      add('round',skin,0,1.62,-.015,.24,.30,.23);
      add('round',police?'#20384c':['#3e322c','#251e1e','#39312a','#735338','#a09a8b'][seed%5],0,1.72,.015,.25,.16,.25);
      for(const side of [-1,1]){
        const leg=side*swing,arm=-leg*.85;
        const bend=walking?.49*Math.max(0,side*Math.cos(p.walked*5)):0;
        const thigh=leg+bend*.45,shin=leg-bend;
        const kneeY=.85-.365*Math.cos(thigh),kneeZ=-.365*Math.sin(thigh);
        limb(pants,side*.1,.85,0,.373,thigh,.145);
        limb(pants,side*.1,kneeY,kneeZ,.38,shin,.12);
        add('round','#18242b',side*.1,kneeY-.386*Math.cos(shin)-.02,kneeZ-.38*Math.sin(shin)-.05,.17,.13,.30);
        limb(shirt,side*.25,1.36,0,.43,arm,.13);
        add('round',police?'#eff3ed':skin,side*.25,1.36-Math.cos(arm)*.48,-Math.sin(arm)*.48,.11,.15,.10);
      }
      if(police){
        add('tube','#edf1e9',0,1.79,0,.29,.10,.29);
        add('box','#182d43',0,1.755,-.14,.28,.045,.18);
        add('box','#dae9a0',-.15,1.20,-.13,.055,.40,.04);
        add('box','#dae9a0',.15,1.20,-.13,.055,.40,.04);
        add('box','#dae9a0',0,1.03,-.14,.36,.06,.035);
        add('box','#203441',0,.91,-.03,.37,.055,.29);
        add('box','#203441',-.12,1.30,-.18,.075,.12,.04);
        add('round','#e5ce79',.1,1.33,-.16,.065,.065,.015);
      }else if(seed%3===1){
        add('box','#b69c74',.28,.66,-Math.sin(swing)*.38,.17,.27,.29);
      }else if(seed%3===0){
        add('round','#645d53',0,1.17,.18,.30,.37,.17);
      }
    }
    for(const mesh of Object.values(this.batches)){mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;}
  }
}
