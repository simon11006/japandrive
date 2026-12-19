// Signed metres along each vehicle's forward axis (-Z in model space).
// Use rendered motion, not the requested throttle, so collisions, replays,
// approaching cars and stopped queues all roll at their actual speed.
export class WheelTravel {
  constructor(){
    this.current=new Map();
    this.last=new Map();
  }
  clear(){
    this.current.clear();
    this.last.clear();
  }
  beginFrame(){
    [this.last,this.current]=[this.current,this.last];
    this.current.clear();
  }
  sample(id,pose,time){
    const prev=this.last.get(id);
    const {x,y,heading}=pose;
    let metres=prev?.metres??0;
    if(prev&&time>prev.time){
      const dx=x-prev.x,dy=y-prev.y;
      // Ignore teleporting on course resets or when preview footage loops.
      if(Math.hypot(dx,dy)<=55*(time-prev.time)+.05){
        metres+=dx*Math.sin(heading)-dy*Math.cos(heading);
      }
    }
    this.current.set(id,{x,y,time,metres});
    return metres;
  }
}
