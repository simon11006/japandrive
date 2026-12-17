// Procedural cabin effects. Speed in m/s, steering angle in radians.
// These profiles shape the sound only, independently of the vehicle physics.
const profiles = {
  prius:   {idle:980, peak:4750, body:0.92, wheelbase:2.75},
  alphard: {idle:900, peak:4150, body:1.16, wheelbase:3},
  i30: {idle:820, body:1, wheelbase:2.65, ratios:[455,277,189,143,115,94]},
  trail: {idle:770, body:1.08, wheelbase:2.68, ratios:[449,266,187,141,113,94,76]}
};
const unit = x => Math.min(1,Math.max(0,x));
export function cabinState(prev, dt, {vehicle='prius', speed=0, gas=0, brake=0, steer=0, gear=1, parkingBrake=false}) {
  const p=profiles[vehicle] || profiles.prius;
  if(prev?.vehicle!==vehicle || prev.gear!==gear) prev=null;
  const load=parkingBrake ? 0 : unit(gas)*(1-unit(brake));
  let index=prev?.index ?? 0, target, firing=1, motor=0;
  if(p.ratios){
    // Separate upshift and downshift thresholds avoid hunting at cruise.
    if(gear>0){
      while(index<5 && speed*p.ratios[index]>2420+2830*load) index++;
      while(index>0 && speed*p.ratios[index]<1120+1160*load) index--;
    }
    target=Math.min(6200,Math.max(p.idle+load*770,speed*p.ratios[index]));
  }else{
    // Hybrid e-CVT: road speed controls the motor, demand drives combustion.
    firing=unit((speed-11)/6+2.5*load)*unit(speed/10+2*load);
    target=p.idle+Math.min(speed*34,1100)+load*(p.peak-p.idle);
    motor=unit(speed/2)*(1-unit((speed-7)/14))*(.008+.015*load+.008*brake);
  }
  const before=prev?.rpm ?? p.idle;
  const rpm=target+(before-target)*Math.exp(-dt/(target>before ? .19 : .13));
  const corner=speed*speed*Math.abs(Math.tan(steer))/p.wheelbase;
  const scrub=unit(speed/6)*unit((corner-2.1)*.7+Math.max(0,brake-.6)*3);
  return {vehicle,gear,index,rpm,firing,motor,load,scrub,body:p.body};
}

export class DriveAudio {
  constructor() {
    this.context = null;
    this.enabled = true;
    this.blinkClock = 0;
    this.blinkLit = false;
    this.reverseClock = 0;
  }
  // Must be called from a user gesture (browsers block audio otherwise).
  start() {
    if (this.context) {
      this.context.resume?.();
      return;
    }
    const AudioContext = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AudioContext) return;
    const c = (this.context = new AudioContext());
    this.master = c.createGain();
    this.master.connect(c.destination);
    this.master.gain.value = this.enabled ? .55 : 0;
    // One cycle spans two crank revolutions. Slightly unequal firing pulses
    // and their harmonics give the engine a textured low end.
    const real=new Float32Array(49), imag=new Float32Array(49);
    for(let i=1;i<real.length;i++){
      const energy=(i%4===0 ? 1 : i%2===0 ? .17 : .055)*Math.exp(-i/16);
      real[i]=energy*Math.cos(i*.21);
      imag[i]=energy*Math.sin(i*.21);
    }
    const engine=c.createOscillator();
    engine.setPeriodicWave(c.createPeriodicWave(real,imag));
    const layer=(source,type,q)=>{
      const filter=c.createBiquadFilter(), volume=c.createGain();
      filter.type=type;
      filter.Q.value=q;
      volume.gain.value=0;
      source.connect(filter).connect(volume).connect(this.master);
      if(source.loop) source.start(0,source.loopStart);
      else source.start();
      return {pitch:source.frequency,cut:filter.frequency,level:volume.gain};
    };
    this.engine=layer(engine,'lowpass',-2);
    this.motor=layer(c.createOscillator(),'lowpass',-3);
    // Independent offsets and loop lengths keep wind and road uncorrelated.
    const buffer=c.createBuffer(2,c.sampleRate*5,c.sampleRate);
    let seed=7941;
    for(let side=0;side<2;side++){
      const data=buffer.getChannelData(side);
      for(let i=0;i<data.length;i++){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        data[i]=seed/2147483648-1;
      }
    }
    const noise=(start,end,q)=>{
      const source=c.createBufferSource();
      source.buffer=buffer;
      source.loop=true;
      source.loopStart=start;
      source.loopEnd=end;
      return layer(source,'bandpass',q);
    };
    this.road=noise(0,4.91,.75);
    this.wind=noise(.47,4.16,.58);
    this.intake=noise(1.23,4.51,1.4);
    this.scrub=noise(.76,3.51,2.3);
  }
  setEnabled(on) {
    this.enabled = on;
    if (this.master) this.master.gain.value = on ? 0.55 : 0;
  }
  tone(frequency, duration, type = "sine", volume = 0.2, delay = 0) {
    if (!this.context || !this.enabled) return;
    const c = this.context,
      t = c.currentTime + delay,
      o = c.createOscillator(),
      g = c.createGain();
    o.type = type;
    o.frequency.value = frequency;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(volume, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + duration + 0.02);
  }
  click(high) {
    this.tone(high ? 2600 : 1900, 0.025, "square", 0.05);
  }
  chime() {
    this.tone(880, 0.35, "sine", 0.16);
    this.tone(660, 0.45, "sine", 0.14, 0.18);
  }
  thud() {
    this.tone(70, 0.35, "sine", 0.5);
    this.tone(140, 0.15, "triangle", 0.2);
  }
  update(dt, input) {
    if (!this.context) return;
    const {running=false,speed=0,gear=1,blinker=0}=input;
    const t=this.context.currentTime, on=running && this.enabled;
    if(!on && this.silent) return;
    this.silent=!on;
    this.state=cabinState(this.state,dt,input);
    const {rpm,firing,load,body,motor,scrub}=this.state;
    const mix=(layer,level,cut,pitch)=>{
      layer.level.setTargetAtTime(on ? level : 0,t,on ? .085 : .025);
      if(!on)return;
      layer.cut.setTargetAtTime(cut,t,.11);
      if(layer.pitch) layer.pitch.setTargetAtTime(pitch,t,.035);
    };
    const rev=rpm/6000, roll=unit(speed/28);
    const flutter=1+(.0015+.004*(1-load))*Math.sin(t*33.7)+.002*Math.sin(t*57.4);
    mix(this.engine,body*firing*(.06+.16*load+.075*rev),(225+rpm*.08+load*680)/body,rpm*flutter/120);
    mix(this.motor,motor,1100,150+speed*38);
    mix(this.intake,firing*(.022+.23*load)*body,240+rpm*.14);
    mix(this.road,.47*Math.sqrt(roll)*(1+.05*Math.sin(t*5.37)),110+speed*7);
    mix(this.wind,.24*unit(speed/40)**1.6,490+speed*11);
    mix(this.scrub,.32*scrub,1250+speed*23);
    // Blinker relay: on/off every 0.35 s, a click on each edge.
    if (on && blinker) {
      this.blinkClock += dt;
      if (this.blinkClock >= 0.35) {
        this.blinkClock -= 0.35;
        this.blinkLit = !this.blinkLit;
        this.click(this.blinkLit);
      }
    } else {
      this.blinkClock = 0.35;
      this.blinkLit = false;
    }
    // In-cabin reverse warning beep.
    if (on && gear < 0) {
      this.reverseClock += dt;
      if (this.reverseClock >= 1) {
        this.reverseClock -= 1;
        this.tone(1450, 0.18, "sine", 0.09);
      }
    } else this.reverseClock = 1;
  }
  // True during the lit half of the blink cycle (for the dashboard arrow).
  get lit() {
    return this.blinkLit;
  }
}
