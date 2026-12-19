// Opt-in visual QA, enabled only by ?telemetry=1. No data leaves the browser.
let run,box,order,changes,passes,lanes,input,peak,last,previous;
export function showRaceCheck(race,driver,field,speed,steer){
  if(!race){box?.remove();run=null;return}
  if(run!==race){
    run=race;order=new Map();lanes=new Map();changes=passes=peak=last=input=0;previous=null;
    box?.remove();
    box=document.createElement('output');box.id='race-check';document.body.append(box);
  }
  box.hidden=race.finished;
  if(steer&&steer!==input)peak=0;
  input=steer;
  if(steer)peak=Math.max(peak,Math.abs(driver.steeringWheel.rotation.z)*180/Math.PI);
  for(const car of race.rivals){
    if(Number.isFinite(car.finish))continue;
    if(Math.abs(car.lane%4.4-2.2)<.1||car.lane< -2.1){
      const lane=Math.round(car.lane/2.2);
      if(lanes.has(car.id)&&lane!==lanes.get(car.id))changes++;
      lanes.set(car.id,lane);
    }
    for(const other of race.rivals){
      if(car.id>=other.id||Number.isFinite(other.finish))continue;
      const key=car.id*20+other.id,gap=car.progress-other.progress;
      if(Math.abs(gap)<=5)continue;
      if(order.get(key)*gap<0)passes++;
      order.set(key,gap);
    }
  }
  const car=field.find(c=>!c.oncoming);
  if(car){
    const axle=driver.trafficBatches.get(car.model).find(p=>p.radius);
    const idx=field.filter(c=>c.model===car.model).indexOf(car);
    // Project the actual hub's Y axis onto the fixed chassis axes.
    const body=driver.trafficBatches.get(car.model).find(p=>p.paint);
    const a=axle.mesh.instanceMatrix.array,b=body.mesh.instanceMatrix.array,j=idx*16;
    const dot=k=>a[j+4]*b[j+k]+a[j+5]*b[j+k+1]+a[j+6]*b[j+k+2];
    const angle=Math.atan2(dot(8),dot(4));
    if(previous?.id===car.id&&race.time>previous.t){
      const delta=angle-previous.angle;
      const expected=car.speed*(race.time-previous.t)/axle.radius;
      const measured=-delta+Math.round((expected+delta)/(2*Math.PI))*2*Math.PI;
      last=measured*axle.radius/(race.time-previous.t)*3.6;
    }
    previous={id:car.id,t:race.time,angle};
  }
  const wheel=driver.externalCar.userData.wheels[0];
  box.textContent='AI passes '+passes+' | lane changes '+changes+
    '\nSteering peak '+peak.toFixed(1)+'° | '+(speed*3.6).toFixed(1)+' km/h'+
    '\nPlayer wheel '+(-wheel.rotation.x/Math.PI/2).toFixed(2)+' rev'+
    (car?'\nAI '+car.id+' speed '+(car.speed*3.6).toFixed(1)+' | wheel '+last.toFixed(1)+' km/h':'');
}
