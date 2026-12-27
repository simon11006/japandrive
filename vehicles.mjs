// Fictional KL cars. IDs of the first three rigs are preserved for compatibility.
export const VEHICLES = [
  {
    id: "prius",
    name: "KL 에어리스 GT",
    english: "AERIS GT", brand:"KL",
    trim: "HEV · 2WD · 19인치",
    length: 4.6,
    width: 1.78,
    height: 1.43,
    wheelbase: 2.75,
    frontTrack: 1.56,
    turningRadius: 5.4,
    eyeHeight: 1.1,
    acceleration: 2.5,
    braking: 7.5,
    dashboard: "top-meter",
    bodyType: "승용차", choiceHint: "낮은 시점 · 가벼운 차체",
    description: "낮은 운전 자세, 운전대 위 계기판. 골목에서 차폭 감각을 익히세요.",
  },
  {
    id: "alphard",
    name: "KL 벨로라",
    english: "VELORA", brand:"KL",
    trim: "HEV 2WD · 18인치",
    length: 4.995,
    width: 1.85,
    height: 1.935,
    wheelbase: 3,
    frontTrack: 1.6,
    turningRadius: 5.9,
    eyeHeight: 1.46,
    acceleration: 2.05,
    braking: 7,
    dashboard: "wide",
    bodyType: "승합차", choiceHint: "높은 시점 · 넓은 차체",
    description: "높은 운전 자세, 넉넉한 실내. 큰 차체와 회전 반경을 익히세요.",
  },
  {
    id: "i30", name: "KL 엠버 R", english: "EMBER R", brand: "KL",
    trim: "터보 · 2WD · 18인치",
    length: 4.34, width: 1.795, height: 1.453, wheelbase: 2.65,
    frontTrack: 1.555, turningRadius: 5.3, eyeHeight: 1.12,
    acceleration: 2.4, braking: 7.5, dashboard: "driver-meter",
    bodyType: "해치백", choiceHint: "짧고 경쾌한 차체",
    description: "짧은 차체와 운전석 계기판. 호주의 도심 골목에서 좌측통행 감각을 익혀보세요.",
  },
  {
    id: "trail", name: "KL 포지 X", english: "FORGE X", brand: "KL",
    trim: "터보 · 2WD · 17인치",
    length: 4.54, width: 1.84, height: 1.875, wheelbase: 2.68,
    frontTrack: 1.58, turningRadius: 5.85, eyeHeight: 1.42,
    acceleration: 2.68, braking: 7.3, dashboard: "driver-meter",
    bodyType: "화물트럭", choiceHint: "소형 트럭 · 개방형 적재함",
    description: "높은 운전석과 긴 적재함을 고려해 회전과 후진을 연습하세요.",
  },
];

// Standard race liveries, in garage order. Practice uses the body profile.
export const gridPaint={
  prius:['APEX BLUE','#087aff'],
  alphard:['VECTOR GREEN','#12f650'],
  i30:['SOLAR ORANGE','#ff7905'],
  trail:['PULSE PURPLE','#a642ff']
};

// Race-only tuning. Damage scales collision speed loss, not practice handling.
export const sprintBoost = {manualSeconds:3.5, manualFactor:1.12, padSeconds:1.2, padKmh:18, padFactor:1.10};
export const tuning={
  prius:  {kmh:166,grip:9.4,damage:1.12,role:['직선 특화','Straight-line speed']},
  i30:    {kmh:158,grip:11,damage:1.24,role:['코너 특화','Corner specialist']},
  alphard:{kmh:153,grip:8.9,damage:.83,role:['안정형','Stable tourer']},
  trail:  {kmh:148,grip:8.3,damage:.65,role:['충돌 저항','Impact resistance']}
};
// Convert the published outer-front-wheel radius to the rear-axle-centre
// radius used by the low-speed bicycle model. It is not a body-clearance radius.
export function minimumRearRadius(car) {
  return Math.sqrt(car.turningRadius ** 2 - car.wheelbase ** 2) - car.frontTrack / 2;
}
export function steeringLimit(car) {
  return Math.atan(car.wheelbase / minimumRearRadius(car));
}
// Simplified longitudinal model for automatic cars:
// - gas and brake are pedal positions 0..1 (booleans still work);
// - drive force fades with speed like a real power limit;
// - coasting drag grows with air resistance;
// - in D or R with the brake released the car creeps at walking pace, so
//   the driver must hold the brake at a stop, exactly as in a real car;
// - reverse is slow and gentle. Responses are estimates, not measured data.
export const CREEP_SPEED = 1.7; // m/s, about 6 km/h
export const REVERSE_LIMIT = 4.2; // m/s, about 15 km/h
export const TOP_SPEED = 44; // m/s, about 160 km/h
export function selectGear(state, next, brakeHeld) {
  if (Math.abs(state.speed) >= 0.2) return { ok: false, reason: 'moving' };
  if (!brakeHeld && !state.parkingBrake) return { ok: false, reason: 'brake' };
  return { ok: true, state: { ...state, speed: 0, gear: next < 0 ? -1 : 1 } };
}
export function longitudinal(speed, gear, input, car) {
  const gas = Math.max(0, Math.min(1, Number(input.gas) || 0)),
    brake = Math.max(0, Math.min(1, Number(input.brake) || 0)),
    reverse = gear < 0;
  let a = 0;
  if (gas > 0) {
    const fade = Math.min(1, 14 / (speed + 4));
    a += (reverse ? 1.3 : car.acceleration * (0.25 + 0.75 * fade)) * gas;
  } else a -= 0.65;
  a -= 0.00045 * speed * speed;
  if (input.creep && gas === 0 && speed < CREEP_SPEED) {
    // Idle creep overcomes rolling drag but yields to even light braking.
    a = Math.max(a, Math.min(0.9, (CREEP_SPEED - speed) * 1.4) * (1 - Math.min(1, brake / 0.25)));
  }
  a -= car.braking * brake;
  return a;
}
export function integrateVehicle(state, input, car, dt) {
  // Keyboard input is a steering request, not an instant wheel angle. The
  // low-speed limit follows each car's dimensions; the high-speed envelope is
  // a beginner driving aid, not a claim about measured steering feel.
  const profile=input.racing?tuning[car.id]:null;
  const grip=input.racing?(profile?.grip??9.4):3.3;
  const limit = Math.min(steeringLimit(car), Math.atan((grip * car.wheelbase) / (state.speed ** 2 + 1)));
  // Keep the first tap gentle. Sustained full lock adds grip in fast bends.
  const highSpeed=input.racing?Math.max(0,Math.min(1,(state.speed-14)/14)):0;
  const extra=highSpeed*.48*Math.abs(input.steer||0)**3;
  const target = input.steer ? input.steer * Math.min(steeringLimit(car),limit*(1+extra)) : state.speed < 0.2 ? state.steer : 0;
  // Limit the fraction of lock applied per second as well as the physical
  // steering rate. At speed a tap is a correction, a hold builds into a turn.
  const outward=input.steer&&state.steer*input.steer>=0&&Math.abs(target)>Math.abs(state.steer);
  const rate=outward
    ? Math.min(input.racing ? .62 : .30, limit/(input.racing ? .39 : .72))
    : Math.min(input.racing ? .84 : .43, Math.max(limit,Math.abs(state.steer))/(input.racing ? .14 : .21));
  const steer = state.steer + Math.max(-dt * rate, Math.min(dt * rate, target - state.steer));
  const boosted=input.racing&&input.boost>0&&state.gear>0&&!input.brake;
  const pad=input.racing&&state.gear>0&&!input.brake?Math.max(0,Math.min(dt,input.pad||0)):0;
  const top=profile?profile.kmh/3.6:TOP_SPEED;
  const limitFactor=boosted?sprintBoost.manualFactor:pad?sprintBoost.padFactor:1;
  const cap=state.gear<0?REVERSE_LIMIT:Math.max(top*limitFactor,state.speed-4*dt);
  const thrust=longitudinal(state.speed,state.gear,input,car)+(input.racing?(input.draftPower||0):0);
  // At high speed drag can absorb almost all the extra engine power. Give
  // a full-throttle burst enough thrust to reach the cap over its duration.
  const push=top*(sprintBoost.manualFactor-1)/sprintBoost.manualSeconds;
  const acceleration=boosted&&input.gas>0
    ? Math.max(thrust*sprintBoost.manualFactor,push*Math.min(1,input.gas||0))
    : thrust;
  const padGain=pad*sprintBoost.padKmh/3.6/sprintBoost.padSeconds;
  const damage=input.racing&&acceleration>0?input.loss||0:0;
  const speed=Math.max(0,Math.min(cap,state.speed+padGain+acceleration*(1-damage)*dt));
  const velocity = speed * state.gear;
  const yaw = (velocity / car.wheelbase) * Math.tan(steer);
  // Controlled tyre slip: braking into a loaded corner rotates the chassis
  // a little ahead of its path. Grip returns smoothly on exit.
  const load=Math.min(1,Math.abs(yaw*velocity)/grip);
  const slide=input.racing&&velocity>11?Math.sign(yaw)*load**2*(.026+.105*(input.brake||0)):0;
  const slip=input.racing?(state.slip||0)+(slide-(state.slip||0))*(1-Math.exp(-dt*7)):0;
  const rotation=yaw*(1+Math.abs(slip)*.84);
  const angle = state.heading + rotation*dt/2-slip;
  return {
    ...state,
    speed,
    steer,
    ...(input.racing?{slip}:{}),
    heading: state.heading + rotation * dt,
    x: state.x + Math.sin(angle) * velocity * dt,
    y: state.y - Math.cos(angle) * velocity * dt,
  };
}
