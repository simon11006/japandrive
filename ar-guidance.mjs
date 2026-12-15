import * as T from "./vendor/three.module.js";

// Route points are road centres in local east/south metres. Advance by
// distance, never by vertex count (map geometry has uneven spacing).
export function windshieldPath(route,state){
  const {position:p,heading,navInfo:nav}=state;
  if(!route?.length || !nav || nav.parking || state.gear<0 || state.look ||
    state.navZoom || state.rear || state.intro || !p) return [];
  const points=[];
  let along=0,started=false;
  const spacing=[7,11,16,23,32].map(d=>d*(1+Math.min(1,(state.speed||0)/25)));
  for(let i=nav.routeIndex;i>=0&&i+1<route.length&&points.length<spacing.length;i++){
    const a=route[i],b=route[i+1],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
    if(len<.001)continue;
    const u=dx/len,v=dy/len;
    if(!started){
      const d=Math.max(0,Math.min(len,(p.x-a.x)*u+(p.y-a.y)*v));
      if(Math.hypot(p.x-a.x-u*d,p.y-a.y-v*d)>7 || u*Math.sin(heading)-v*Math.cos(heading)<-.25)return [];
      along=-d;
      started=true;
    }
    while(spacing[points.length]<=along+len){
      const d=spacing[points.length]-along;
      points.push({x:a.x+u*d+v*1.45,y:a.y+v*d-u*1.45,heading:Math.atan2(u,-v)});
    }
    along+=len;
  }
  return points;
}

export function turnHint(nav){
  const m=nav?.maneuver,dir=m?.modifier||"";
  if(nav?.parking||m?.type==="arrive"||!(nav?.toTurn>=0&&nav.toTurn<=100))return "";
  const icon=dir==="uturn"?"↶":dir.includes("left")?"↰":dir.includes("right")?"↱":"";
  return icon && nav.toTurn<=8 && m.type==="turn" ? icon : icon?icon+"  "+Math.round(nav.toTurn)+" m":"";
}

export class WindshieldGuide {
  constructor(scene,camera){
    this.group=new T.Group();
    scene.add(this.group);
    const shape=new T.Shape();
    shape.moveTo(-.62,-.52);
    for(const p of [[0,.48],[.62,-.52],[.62,-.04],[0,.99],[-.62,-.04]])shape.lineTo(...p);
    const geometry=new T.ShapeGeometry(shape);
    geometry.rotateX(-Math.PI/2);
    this.arrows=Array.from({length:5},(_,i)=>{
      const arrow=new T.Mesh(geometry,new T.MeshBasicMaterial({color:0x36efff,transparent:true,
        opacity:.83-i*.09,depthWrite:false,side:T.DoubleSide,toneMapped:false}));
      this.group.add(arrow);
      return arrow;
    });
    const canvas=document.createElement("canvas");
    canvas.width=384;canvas.height=128;
    this.ctx=canvas.getContext("2d");
    const map=new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace;
    this.label=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
      map,transparent:true,depthTest:false,depthWrite:false,toneMapped:false}));
    this.label.renderOrder=1000;
    camera.add(this.label);
    this.hide();
  }
  hide(){this.group.visible=this.label.visible=false;}
  show(route,state,local,camera){
    const path=windshieldPath(route,state);
    if(!path.length)return;
    this.group.visible=true;
    this.arrows.forEach((arrow,i)=>{
      const p=path[i];
      arrow.visible=!!p;
      if(!p)return;
      arrow.position.copy(local(p,.34));
      arrow.rotation.y=-p.heading;
      arrow.material.color.set(state.navInfo.toTurn<35?0xb4fff2:0x36efff);
    });
    const text=turnHint(state.navInfo);
    if(!text)return;
    if(text!==this.last){
      const c=this.ctx;
      c.clearRect(0,0,384,128);
      c.fillStyle="rgba(7,30,42,.80)";
      c.beginPath();c.roundRect(8,10,368,108,36);c.fill();
      c.strokeStyle="#70f7ff";c.lineWidth=4;c.stroke();
      c.fillStyle="#edffff";c.textAlign="center";
      c.font="bold 68px Segoe UI Symbol, sans-serif";
      c.fillText(text,192,87,334);
      this.label.material.map.needsUpdate=true;
      this.last=text;
    }
    const h=2*Math.tan(camera.fov*Math.PI/360),size=Math.min(.069,.101*camera.aspect)*h;
    this.label.position.set(-Math.min(.30,.20*camera.aspect)*h,.205*h,-1);
    this.label.scale.set(3*size,size,1);
    this.label.visible=true;
  }
}
