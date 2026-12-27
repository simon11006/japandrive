// Rotate the start-to-finish axis horizontally. Keep the same scale
// throughout the race so each bend is a fixed landmark.
const cache=new WeakMap();
export function layoutTrack(track,w,h){
  const prev=cache.get(track);
  if(prev&&prev.w===w&&prev.h===h)return prev;
  const a=track.route[0],b=track.route.at(-1);
  const angle=track.def.lap?0:Math.atan2(b.y-a.y,b.x-a.x),u=Math.cos(angle),v=Math.sin(angle);
  const points=track.route.map(p=>({x:(p.x-a.x)*u+(p.y-a.y)*v,y:(p.y-a.y)*u-(p.x-a.x)*v}));
  const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
  const l=Math.min(...xs),r=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
  const scale=Math.min(w*.88/(r-l),h*.41/(bottom-top||1));
  for(const p of points){
    p.x=w*.5+(p.x-(l+r)/2)*scale;
    p.y=h*.51+(p.y-(top+bottom)/2)*scale;
  }
  const sample=d=>{
    const f=Math.max(0,Math.min(points.length-1,d/10));
    const i=Math.min(points.length-2,Math.floor(f)),p=points[i],q=points[i+1];
    return {x:p.x+(q.x-p.x)*(f-i),y:p.y+(q.y-p.y)*(f-i)};
  };
  const layout={points,sample,w,h};cache.set(track,layout);return layout;
}
export function drawSprintMap(c,w,h,{track,along,rivals,rank,time,boost,charge,recovered}){
  const {points,sample}=layoutTrack(track,w,h),here=sample(along);
  c.save();c.fillStyle='#061422';c.fillRect(0,0,w,h);
  c.lineJoin=c.lineCap='round';
  const line=(end,color,size)=>{
    c.beginPath();
    for(let i=0;i<=end/10;i++)c.lineTo(points[i].x,points[i].y);
    const p=sample(end);c.lineTo(p.x,p.y);c.lineWidth=size*h;c.strokeStyle=color;c.stroke();
  };
  line(track.def.metres,'#233951',.07);
  line(track.def.metres,'#d9ebff',.034);
  line(track.def.lap?along%track.def.lap:Math.max(0,Math.min(along,track.def.metres)),'#15dbed',.037);
  const dot=(p,r,color)=>{c.beginPath();c.arc(p.x,p.y,h*r,0,Math.PI*2);c.fillStyle=color;c.fill()};
  dot(points[0],.03,'#29d8dc');
  for(const car of rivals)if(!Number.isFinite(car.finish))dot(sample(car.progress),.019,'#ff925a');
  const finish=points.at(-1);
  for(let i=-2;i<2;i++)for(let j=-2;j<2;j++){
    c.fillStyle=(i+j)%2?'#fff':'#091424';c.fillRect(finish.x+i*h*.027,finish.y+j*h*.027,h*.028,h*.028);
  }
  dot(here,.072,'#021423');dot(here,.058,'#faffff');dot(here,.041,'#0089fa');
  c.font='900 '+h*.138+'px Arial';c.textAlign='left';c.fillStyle='#d8ff65';c.fillText('#'+rank+'/20',.035*w,.17*h);
  c.textAlign='right';c.fillStyle='#f6faff';c.fillText(time,.965*w,.17*h);
  c.font='bold '+h*.114+'px Arial';c.fillStyle='#70f7ff';c.textAlign='left';
  c.fillText(Math.min(100,Math.floor(along/track.def.metres*100))+'%',.035*w,.93*h);
  c.textAlign='right';c.fillText(recovered?'+3 s':boost>0?'BOOST '+boost.toFixed(1):((track.def.metres-along)/1000).toFixed(2)+' km',.965*w,.93*h);
  c.fillStyle='#233951';c.fillRect(w*.25,h*.865,w*.31,h*.046);
  c.fillStyle=charge>=100?'#d8ff65':'#18dbea';c.fillRect(w*.25,h*.865,w*.31*charge/100,h*.046);
  c.restore();
}
