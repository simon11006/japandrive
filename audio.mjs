import {sprintBoost} from './vehicles.mjs';
// Procedural cabin effects. Speed in m/s, steering angle in radians.
// These profiles shape the sound only, independently of the vehicle physics.
const profiles = {
  prius:   {idle:980, peak:4750, body:0.92, wheelbase:2.75},
  alphard: {idle:900, peak:4150, body:1.16, wheelbase:3},
  i30: {idle:820, body:1, wheelbase:2.65, ratios:[455,277,189,143,115,94]},
  trail: {idle:770, body:1.08, wheelbase:2.68, ratios:[449,266,187,141,113,94,76]}
};
const unit = x => Math.min(1,Math.max(0,x));
export function cabinState(prev, dt, {vehicle='prius', boost=0, speed=0, gas=0, brake=0, steer=0, gear=1, parkingBrake=false}) {
  const p=profiles[vehicle] || profiles.prius;
  if(prev?.vehicle!==vehicle || prev.gear!==gear) prev=null;
  const load=parkingBrake ? 0 : unit(gas)*(1-unit(brake));
  let index=prev?.index ?? 0, target, firing=1, motor=0;
  // Virtual stepped drive under acceleration, retaining quiet hybrid coasting.
  const ratios=p.ratios||(vehicle==='alphard'?[406,254,178,137,110,89]:[438,263,185,141,113,93]);
  const lock=Math.max(0,(prev?.lock||0)-dt);
  if(gear>0&&!lock){
    while(index<ratios.length-1&&speed*ratios[index]>2320+2820*load)index++;
    while(index>0&&speed*ratios[index]<1050+1210*load)index--;
  }
  const changed=prev&&prev.index!==index;
  const shift=changed?.19:Math.max(0,(prev?.shift||0)-dt);
  target=Math.min(6200,Math.max(p.idle+load*860,speed*ratios[index]));
  if(!p.ratios){
    firing=unit((speed-11)/6+2.5*load)*unit(speed/10+2*load);
    motor=unit(speed/2)*(1-unit((speed-7)/14))*(.008+.015*load+.008*brake);
    target*=firing;
  }
  // Let road speed drive revs. A short pressure swell follows the boost pad.
  const rush=unit((sprintBoost.manualSeconds-boost)/.26)*unit(boost/.65);
  target=Math.min(6400,target+rush*540*load);
  const before=prev?.rpm ?? p.idle;
  const rpm=target+(before-target)*Math.exp(-dt/(target>before ? .19 : .13));
  const corner=speed*speed*Math.abs(Math.tan(steer))/p.wheelbase;
  const scrub=unit(speed/6)*unit((corner-2.1)*.7+Math.max(0,brake-.6)*3);
  return {vehicle,gear,index,stepped:true,lock:changed?.34:lock,shift,rush,rpm,firing,motor,load,scrub,body:p.body};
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
    const exhaust=c.createOscillator();
    exhaust.setPeriodicWave(c.createPeriodicWave(new Float32Array(7),new Float32Array([0,.72,.42,.27,.19,.09,.04])));
    this.exhaust=layer(exhaust,'lowpass',-.5);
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
    this.noiseBuffer=buffer;
    const noise=(start,end,q)=>{
      const source=c.createBufferSource();
      source.buffer=buffer;
      source.loop=true;
      source.loopStart=start;
      source.loopEnd=end;
      return layer(source,'bandpass',q);
    };
    this.road=noise(0,4.91,.75);
    this.pressure=noise(.29,4.35,.65);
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
    this.tone(high ? 2200 : 1650, 0.024, "triangle", 0.038);
  }
  startSignal(step) {
    if(step>0){
      this.tone(554,.30,'triangle',.32);
      this.tone(1108,.12,'sine',.09);
    }else{
      this.tone(1108,.68,'triangle',.32);
      this.tone(1661,.48,'sine',.14);
    }
  }
  chime() {
    this.tone(880, 0.35, "sine", 0.16);
    this.tone(660, 0.45, "sine", 0.14, 0.18);
  }
  // Practice contacts have a softer response than high-speed race impacts.
  practiceContact(speed){
    if(speed<.85)return;
    this.thud(unit((speed-1)/12),false,.28+.46*unit(speed/12));
  }
  thud(force=.55,barrier=false,level=1){
    if(!this.context||!this.enabled||!this.noiseBuffer)return;
    const c=this.context,now=c.currentTime;
    if(now<(this.nextImpact??0))return;
    this.nextImpact=now+.12;
    const power=(.32+.68*unit(force))*level;
    // Body flex, panel knock and a short scatter of surface grit.
    const burst=(delay,duration,from,to,gain,q)=>{
      const src=c.createBufferSource(),filter=c.createBiquadFilter(),amp=c.createGain();
      src.buffer=this.noiseBuffer;
      const t=now+delay;
      filter.type='bandpass';filter.Q.value=q;
      filter.frequency.setValueAtTime(from,t);
      filter.frequency.exponentialRampToValueAtTime(to,t+duration);
      amp.gain.setValueAtTime(0,t);
      amp.gain.linearRampToValueAtTime(gain*power,t+.004);
      amp.gain.exponentialRampToValueAtTime(.0001,t+duration);
      src.connect(filter).connect(amp).connect(this.master);
      src.start(t,.1+Math.random()*3,duration);
    };
    burst(0,.38,185,54,3.8,1.15);
    burst(.006,.16,1720,320,.88,.82);
    burst(.054,.24,610,145,1.24,1.4);
    if(barrier){
      burst(.03,.56,2900,740,.52,.68);
      burst(.116,.34,1280,420,.49,1.3);
    }else burst(.09,.25,290,95,.94,1.7);
  }
  update(dt, input) {
    if(input.running)this.state=cabinState(this.state,dt,input);
    if (!this.context) return;
    const {running=false,speed=0,gear=1,blinker=0}=input;
    const t=this.context.currentTime, on=running && this.enabled;
    if(!on && this.silent) return;
    this.silent=!on;
    if(!this.state)return;
    const {rpm,firing,load,body,motor,scrub}=this.state;
    const mix=(layer,level,cut,pitch)=>{
      layer.level.setTargetAtTime(on ? level : 0,t,on ? .085 : .025);
      if(!on)return;
      layer.cut.setTargetAtTime(cut,t,.11);
      if(layer.pitch) layer.pitch.setTargetAtTime(pitch,t,.035);
    };
    const rev=rpm/6000, roll=unit(speed/28);
    const flutter=1+(.0015+.004*(1-load))*Math.sin(t*33.7)+.002*Math.sin(t*57.4);
    const cut=1-(input.racing?.8:.34)*unit(this.state.shift/.13);
    mix(this.exhaust,cut*body*firing*(.02+.115*load+.035*rev)*(input.racing?1.3:.58),95+rpm*.053+load*170,Math.max(20,rpm*flutter/30));
    mix(this.engine,cut*body*firing*(.06+.16*load+.075*rev),(225+rpm*.08+load*680)/body,rpm*flutter/120);
    mix(this.motor,motor,1100,150+speed*38);
    mix(this.intake,cut*firing*(.022+.23*load)*body,240+rpm*.14);
    mix(this.road,.47*Math.sqrt(roll)*(1+.05*Math.sin(t*5.37)),110+speed*7);
    mix(this.wind,.24*unit(speed/40)**1.6,490+speed*11);
    const rush=this.state.rush;
    mix(this.pressure,rush*(.15+.23*unit((input.boost-(sprintBoost.manualSeconds-.75))/.55)),245+speed*6+rush*200);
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
