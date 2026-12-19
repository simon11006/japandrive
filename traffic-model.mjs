import * as T from './vendor/three.module.js';

import {fleet} from './traffic-fleet.mjs';
export {fleet};
export function makeTrafficCar(kind='sedan',color='#ffffff',japan=true){
 const [l,w,h,belt,nose,roofEnd,tail]=fleet[kind],group=new T.Group();
 const tall=kind==='van'||kind==='kei',truck=kind==='truck',z=l/2;
 const pickup=kind==='pickup',coupe=kind==='coupe',hatch=kind==='hatch';
 const rails=kind==='wagon'||kind==='suv';
 const paint=new T.MeshStandardMaterial({color,metalness:.38,roughness:.28});
 const trim=new T.MeshStandardMaterial({vertexColors:true,roughness:.53});
 const glass=new T.MeshStandardMaterial({color:'#355164',metalness:.45,roughness:.18,side:T.DoubleSide});
 const lamp=new T.MeshBasicMaterial({color:'#57101b',toneMapped:false});
 const black='#151a22',alloy='#b6c1c5',red='#9f1926';
 const indicator=new T.MeshBasicMaterial({color:'#ffad15',toneMapped:false});
 const batches=new Map();
 // Both axles share one hub-centred geometry, separate from fixed arches.
 const rolling=trim.clone();
 function part(geo,finish,x=0,y=0,d=0,angle=0,batch=trim){
  const mat=typeof finish==='string'?batch:finish;
  if(!batches.has(mat))batches.set(mat,{p:[],n:[],c:[]});
  const a=batches.get(mat),rgb=new T.Color(mat.vertexColors?finish:'#ffffff');
  geo.rotateZ(angle);geo.translate(x,y,d);
  const {position:p,normal:n}=geo.attributes;
  for(let i=0;i<(geo.index?.count??p.count);i++){
   const j=geo.index?geo.index.getX(i):i;
   a.p.push(p.getX(j),p.getY(j),p.getZ(j));a.n.push(n.getX(j),n.getY(j),n.getZ(j));
   if(mat.vertexColors)a.c.push(rgb.r,rgb.g,rgb.b);
  }
  geo.dispose();
 }
 const box=(m,x,y,d,a,b,c)=>part(new T.BoxGeometry(a,b,c),m,x,y,d);
 // Rounded rectangular cross-sections follow the sill, belt, glass and roof.
 function loft(rows,m){
  const v=[],idx=[],N=24;
  for(const [y,half,front,back,r] of rows){
   for(let k=0;k<N;k++){
    const q=Math.floor(k/6),a=(q+k%6/5)*Math.PI/2;
    v.push((q===0||q===3?1:-1)*(half-r)+r*Math.cos(a),y,(q<2?back-r:front+r)+r*Math.sin(a));
   }
  }
  for(let j=0;j<rows.length-1;j++)for(let k=0;k<N;k++){
   const i=j*N+k,b=j*N+(k+1)%N;idx.push(i,i+N,b,b,i+N,b+N);
  }
  const last=v.length/3-N;
  for(let k=1;k<N-1;k++)idx.push(last,last+k+1,last+k);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();part(g,m);
 }
 const W=w/2,F=truck?-.48:-.315,R=truck?-.17:tail,H=h-.08;
 loft([[.18,W-.105,-z+.12,z-.12,.18],[.25,W-.03,-z+.025,z-.025,.16],[.45,W,-z,z,.15],[belt-.13,W,-z+.02,z-.01,.16],[belt-.04,W-.03,-z+.1,z-.045,.14],[belt,W-.065,-z+.17,z-.09,.13]],paint);
 loft([[belt-.01,W-.063,F*l,R*l,.09],[H,W-.155,nose*l,roofEnd*l,.115]],glass);
 loft([[H-.01,W-.145,nose*l-.015,roofEnd*l+.015,.115],[h-.025,W-.17,nose*l+.04,roofEnd*l-.04,.12],[h,W-.25,nose*l+.14,roofEnd*l-.14,.1]],paint);
 if(pickup){
  // Recessed bed liner, raised side rails, cab guard and stamped tailgate.
  const start=R*l+.015,end=z-.07,mid=(start+end)/2;
  box('#222830',0,belt+.006,mid,w-.18,.027,end-start);
  for(let i=-5;i<=5;i++)box('#394049',i*.137,belt+.027,mid,.045,.018,end-start);
  for(const side of [-1,1]){
   box(paint,side*(W-.085),belt+.078,mid,.125,.21,end-start);
   box(black,side*(W-.085),belt+.189,mid,.135,.027,end-start);
   box(black,side*(W-.2),belt+.357,start+.075,.068,.62,.09);
   box(black,side*(W+.025),.27,0,.13,.065,l*.45);
  }
  box(black,0,belt+.66,start+.075,w-.33,.065,.09);
  box(paint,0,belt+.067,end,w-.07,.216,.132);
  box(black,0,belt-.05,z,.33,.066,.028);
  box(alloy,0,.302,z+.012,w-.1,.115,.14);
 }
 if(rails)for(const side of [-1,1]){
  const x=side*(W-.26);
  for(const d of [nose*l+.24,roofEnd*l-.24])box(black,x,h+.026,d,.068,.08,.16);
  box(alloy,x,h+.071,(nose+roofEnd)*l/2,.058,.045,l*(roofEnd-nose)-.29);
  box(black,side*(W-.087),(H+belt)/2,l*.225,.078,H-belt,.075);
 }
 if(coupe||hatch){
   const level=coupe?belt+.14:h,depth=coupe?z-.18:roofEnd*l+.065;
   if(coupe)for(const side of [-1,1])box(black,side*.55,level-.075,depth,.048,.163,.12);
   box(paint,0,level,depth,w-.21,.062,.245);
   box(black,0,level-.027,depth+.11,w-.19,.027,.042);
   for(const side of [-1,1])part(new T.CylinderGeometry(.057,.057,.12,12).rotateX(Math.PI/2),alloy,side*.58,.245,z);
 }
 if(truck){
  for(const side of [-1,1]){
   for(const y of [.83,1.49,2.15])box('#66717a',side*.797,y,z+.01,.115,.065,.035);
   box('#48545d',side*.42,1.04,z+.026,.23,.04,.048);
   box('#a42c23',side*.68,2.27,z+.012,.19,.05,.036);
  }
  box('#e0e4e5',0,1.48,.79,w-.05,1.74,3.29);
  for(let i=0;i<9;i++)box('#b6bfc4',0,.75+i*.18,.79,w-.035,.025,3.25);
  box(black,0,1.47,z-.01,.025,1.73,.025);
  for(const s of [-1,1])box(alloy,s*.42,1.47,z,.035,1.63,.025);
 }
 const radius=.31;
 // Build one axle in local space. Use the same vertex-colour material format
 // as the trim, but do not merge moving parts into the body.
 for(const s of [-1,1]){
   const wheel=(r,depth,x,m)=>part(new T.CylinderGeometry(r,r,depth,24),m,s*x,0,0,Math.PI/2,rolling);
   wheel(radius,.185,W-.071,black);wheel(.204,.016,W+.025,alloy);wheel(.163,.018,W+.028,'#364047');
   for(let j=0;j<5;j++){
     const spoke=new T.BoxGeometry(.02,.372,.027);spoke.rotateX(j*Math.PI/5);
     part(spoke,alloy,s*(W+.042),0,0,0,rolling);
   }
   wheel(.058,.025,W+.046,black);
   // Asymmetric valve stem gives a visible reference for slow rolling.
   part(new T.BoxGeometry(.016,.032,.023),black,s*(W+.044),.183,0,0,rolling);
 }
 for(const s of [-1,1]){
  for(const d of [-l*.31,l*.31]){
   part(new T.TorusGeometry(.329,.023,5,18,Math.PI).rotateY(Math.PI/2),black,s*W,.31,d);
  }
  box(black,s*(W-.009),.229,0,.045,.095,l*.43);
  for(const t of [0,.5,1]){
   const start=new T.Vector3(s*(W-.063),belt,l*(F+(R-F)*t)+(t===0?.055:t===1?-.055:0));
   const end=new T.Vector3(s*(W-.15),H,l*(nose+(roofEnd-nose)*t)+(t===0?.055:t===1?-.055:0));
   const mid=start.clone().lerp(end,.5),axis=end.clone().sub(start);
   const pillar=new T.BoxGeometry(.053,axis.length()+.05,.098);
   pillar.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize()));
   part(pillar,t===.5?black:paint,...mid.toArray());
  }
  box(alloy,s*(W-.044),belt-.04,(F+R)*l/2,.025,.028,(R-F)*l);
  box(black,s*W,belt+.055,F*l+.19,.22,.06,.07);
  box(paint,s*(W+.11),belt+.12,F*l+.19,.17,.115,.16);
  for(const d of truck?[-1.1]:coupe?[.26]:pickup?[-.53,.39]:[0,l*.25])box(alloy,s*W,belt-.15,d,.025,.041,.16);
  const lensWidth=tall?.31:.427,tilt=tall?0:s*.115;
  part(new T.BoxGeometry(lensWidth,.143,.056),black,s*w*.308,belt-.195,-z+.005,tilt);
  part(new T.BoxGeometry(lensWidth*.94,.027,.016),'#e3f2fa',s*w*.308,belt-.16,-z-.031,tilt);
  for(const j of [-1,1])part(new T.CylinderGeometry(.039,.039,.023,12).rotateX(Math.PI/2),'#b3ccd6',s*w*.308+j*.058,belt-.215,-z-.027);
  box(black,s*(W-.171),.38,-z+.004,.143,.13,.043);
  box(alloy,s*(W-.171),.354,-z-.021,.124,.019,.018);
  box('#ffd199',s*(W-.138),belt-.21,-z-.021,.047,.067,.02);
  const vertical=tall||pickup;
  const x=s*(W-(vertical?.143:.298)),y=vertical?belt-.092:truck?.43:belt-.184;
  box(red,x,y,z-.018,vertical?.148:.48,vertical?.46:coupe?.09:.165,.07);
  box(lamp,x,y+.029,z+.022,vertical?.095:.42,vertical?.32:.061,.018);
  box('#dfddcc',x,y-(vertical?.125:.042),z+.022,vertical?.076:.19,.028,.02);
  box(red,s*w*.34,.32,z-.006,.14,.034,.032);
 }
 const grilleWidth=tall?.56:kind==='suv'?.82:.69;
 for(let j=0;j<5;j++){
  const y=belt-.157-j*.036;
  box(black,0,y,-z-.009,grilleWidth-j*.048,.037,.055);
  box(j===0?alloy:'#454f59',0,y,-z-.039,grilleWidth-j*.048,.012,.012);
 }
 box(black,0,.405,-z,.96,.19,.04);
 box('#edece6',0,.48,-z-.045,.346,.156,.028);
 for(let j=0;j<4;j++)box('#374642',(j-1.5)*.055,.475,-z-.063,.026,.062,.003);
 for(let i=0;i<3;i++)box('#59626a',0,.35+i*.055,-z-.025,.91,.014,.015);
 box(black,0,.226,z-.018,w-.24,.087,.04);
 box(black,0,.545,z,.42,.205,.036);
 box(kind==='kei'&&japan?'#f3cb47':'#ecebdc',0,.55,z+.021,.355,.163,.018);
 for(let j=0;j<4;j++)box('#374642',(j-1.5)*.055,.546,z+.032,.026,.062,.003);
 if(!truck){
  if(coupe||kind==='wagon')box(red,0,belt-.182,z+.019,w-.66,.046,.032);
  box(alloy,0,belt-.118,z,.59,.034,.025);
  box(alloy,0,belt-.138,z+.024,.092,.063,.022);
  box(lamp,0,H-.027,l*(roofEnd+(R-roofEnd)*.027/(H-belt))+.012,.38,.038,.035);
  if(tall||rails||hatch)box(black,-.1,belt+.055,l*(R+(roofEnd-R)*.055/(H-belt))+.014,.49,.023,.032);
 }
 // One movable instanced lens pair per signalling vehicle.
 box(indicator,0,truck?.43:belt-.18,z+.044,.155,.074,.028);
 box(indicator,0,belt-.16,-z-.044,.155,.074,.028);
 group.userData.indicator=indicator;
 for(const [mat,a] of batches){
  const g=new T.BufferGeometry();
  for(const [key,v] of [['position',a.p],['normal',a.n],['color',a.c]])if(v.length)g.setAttribute(key,new T.Float32BufferAttribute(v,3));
  if(mat===rolling){
    for(const side of [-1,1]){
      const axle=new T.Mesh(g,mat);
      axle.name=side<0?'front-axle':'rear-axle';
      axle.userData.rollingRadius=radius;
      axle.position.set(0,radius,side*l*.31);
      group.add(axle);
    }
  }else group.add(new T.Mesh(g,mat));
 }
 group.userData.body=paint;group.userData.lamps=[lamp];return group;
}
