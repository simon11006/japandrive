import {t, LANG, tr} from './i18n.mjs';
import {legendSpeed} from './race.mjs';
import {tuning} from './vehicles.mjs';
import {COUNTRIES} from './country-profiles.mjs';
const en=LANG!=='ko';
const icons={
 course:'M4 20V4m0 1c5-5 11 5 16 0v10c-5 5-11-5-16 0',
 car:'M3 16v-5l2-1 2-5h10l2 5 2 1v5H3zm0 0v3h3v-3m12 0v3h3v-3M5 10h14M6 13h2m8 0h2',
 traffic:'M4 18v-4m5 4V9m5 9V6m5 12V3',
 cup:'M7 4h10v5a5 5 0 0 1-10 0zM7 5H3c0 5 1 6 5 6m9-6h4c0 5-1 6-5 6m-4 3v6m-4 0h8',
 back:'M20 12H4m7-7-7 7 7 7',
 next:'m8 4 8 8-8 8',prev:'m16 4-8 8 8 8',go:'m4 4 8 8-8 8m8-16 8 8-8 8',
 rotate:'M7 7C0 8 0 17 12 17s12-9 5-10m-8 7 3 3-3 3M8 10V5h8v5z'
};
export const icon=name=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[name]+'"/></svg>';
const pad=n=>String(n).padStart(2,'0');
const city=c=>Array.isArray(c.name)?tr(...c.name):t(c.name).split(' · ')[0];
const names=[tr('코스','Course'),tr('차량','Car'),tr('교통량','Traffic')];
function lineMap(canvas,bundle){
 const ctx=canvas.getContext('2d');
 canvas.width=440;canvas.height=260;
 // Sprint routes are metre coordinates. Turn them across the landscape inset.
 const coords=bundle?.def?bundle.route.map(p=>[-p.y,p.x]):bundle?.route.geometry.coordinates;
 if(!coords?.length)return;
 const cos=bundle?.def?1:Math.cos(coords[0][1]*Math.PI/180);
 const xs=coords.map(p=>p[0]*cos),ys=coords.map(p=>-p[1]);
 const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
 const k=Math.min(390/(x1-x0||1e-8),212/(y1-y0||1e-8));
 const pts=xs.map((x,i)=>[220+k*(x-(x1+x0)/2),130+k*(ys[i]-(y1+y0)/2)]);
 ctx.lineJoin=ctx.lineCap='round';ctx.beginPath();
 for(const pt of pts)ctx.lineTo(...pt);
 for(const [w,color] of [[19,'#081326bb'],[9,bundle.def?.accent||'#ebff87']]){ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke()}
 for(const [pt,fill] of [[pts[0],'#fff'],[pts.at(-1),'#ff714d']]){
   ctx.beginPath();ctx.arc(...pt,13,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();ctx.lineWidth=5;ctx.strokeStyle='#0b1624';ctx.stroke();
 }
}

export function createRoom(root,state,actions){
 const $=q=>root.querySelector(q);
 root.setAttribute('aria-label',tr('드라이브 준비','Drive setup'));
 const button=(id,label,svg='')=>'<button type="button" id="room-'+id+'" aria-label="'+label+'">'+(svg?icon(svg):label)+'</button>';
 root.innerHTML='<div class="room-head">'+button('back',tr('타이틀 화면','Main menu'),'back')+'<b>KEEP <i>LEFT</i></b><span> / '+tr('운전 연습','Driving practice')+'</span><div></div>'+button('rank',tr('상위 10명','TOP 10'))+button('help',tr('조작법','Controls'))+'</div>'+
 '<div class="room-gesture"></div><div class="room-hero" aria-live="polite"><div class="room-index"></div><strong></strong><div class="room-name"></div><div class="room-stats"></div><div class="room-note"></div></div>'+
 '<canvas class="room-trace" aria-hidden="true"></canvas><div class="room-switch"></div>'+
 '<div class="room-console"><div class="room-strip">'+button('prev',tr('이전','Previous'),'prev')+'<div class="room-choices"></div>'+button('next',tr('다음','Next'),'next')+'</div>'+
 '<div class="room-dock">'+names.map((name,i)=>'<button data-room="'+(i+1)+'">'+icon(['course','car','traffic'][i])+'<span><small>'+name+'</small><b></b></span></button>').join('')+button('go',tr('출발','Drive now'))+'</div></div>';
 $('#room-rank').insertAdjacentHTML('afterbegin',icon('cup'));
 $('#room-back').onclick=actions.back;
 $('#room-help').onclick=actions.help;
 $('#room-rank').onclick=actions.rank;
 $('#room-go').onclick=actions.launch;
 const tabs=[...root.querySelectorAll('[data-room]')];
 tabs.forEach((b,i)=>b.onclick=()=>actions.step(i+1));
 const move=dir=>{
   const {items,current}=state();
   if(items.length)actions.pick(items[(items.indexOf(current)+dir+items.length)%items.length]);
 };
 $('#room-prev').onclick=()=>move(-1);
 $('#room-next').onclick=()=>move(1);
 let drag;
 const zone=$('.room-gesture');
 zone.onpointerdown=e=>{if(!e.isPrimary)return;zone.setPointerCapture(e.pointerId);drag={x:e.clientX,last:e.clientX}};
 zone.onpointermove=e=>{
   if(!drag||!e.isPrimary)return;
   if(state().step===2)actions.rotate((e.clientX-drag.last)*.012);
   drag.last=e.clientX;
 };
 zone.onpointerup=e=>{
   if(!e.isPrimary)return;
   if(drag&&state().step!==2&&Math.abs(e.clientX-drag.x)>40)move(e.clientX<drag.x?1:-1);
   drag=null;
 };
 zone.onpointercancel=()=>drag=null;
 let cache='',oldBundle,oldTitle;
 const choices=$('.room-choices'),switcher=$('.room-switch'),hero=$('.room-hero');
 const option=(label,pressed,fn)=>{
   const b=document.createElement('button');b.textContent=label;b.setAttribute('aria-pressed',String(pressed));b.onclick=fn;return b;
 };
 function render(){
   const {step,items,current,course,car,level,bundle,ready,view,filter,loadPhase,busy,error,sprint,best}=state();
   const mode=sprint?'sprint':'practice';
   if(root.dataset.mode!==mode){
     root.dataset.mode=mode;
     root.setAttribute('aria-label',sprint?tr('레이스 준비','Race setup'):tr('드라이브 준비','Drive setup'));
     $('.room-head span').textContent=' / '+(sprint?'APEX SPRINT':tr('운전 연습','Driving practice'));
     const rank=$('#room-rank'),label=sprint?tr('완주 세계 랭킹','World times'):tr('상위 10명','TOP 10');
     rank.innerHTML=icon('cup')+label;rank.setAttribute('aria-label',label);
     tabs[2].querySelector('small').textContent=sprint?tr('난이도','Difficulty'):names[2];
     $('#room-go').setAttribute('aria-label',sprint?tr('레이스 시작','Start race'):tr('출발','Drive now'));
   }
   if(!course){
     $('#room-go').disabled=true;
     $('#room-rank').disabled=true;
     $('.room-name').textContent=error||tr('코스를 불러오는 중…','Loading courses…');
     return;
   }
   root.dataset.view=step===2?view:step===1?'course':'traffic';
   const index=items.indexOf(current);
   $("#room-next").disabled=$("#room-prev").disabled=items.length<2;
   if(sprint)root.style.setProperty('--acid',course.accent);
   else root.style.removeProperty('--acid');
   const main=step===1?city(course):step===2?car.english:t(level.name);
   const key=step+':'+current.id;
   if(key!==oldTitle){
     oldTitle=key;
     if(!matchMedia('(prefers-reduced-motion:reduce)').matches)hero.animate([{opacity:.1,transform:'translateX(-28px)'},{opacity:1,transform:'translateX(0)'}],{duration:280,easing:'ease-out'});
   }
   let category,description,stats,note;
   if(step===1&&sprint){
     category='APEX SPRINT';
     description=tr(...course.label);
     const eta=tr('약 3–4분','3–4 min');
     stats=[(course.metres/1000).toFixed(1)+' km',eta,tr('20대 출전','20 racers')];
     note=tr('청록 패드 최대 +18 km/h · 100%에서 SPACE / BOOST','Cyan pads up to +18 km/h · SPACE / BOOST at 100%');
   }else if(step===1){
     const country=COUNTRIES[course.country];
     category=(tr(country.name,country.english))+'  ·  '+t(course.region.split(' · ')[0]);
     description=t(course.name).split(' · ').slice(1).join(' ');
     stats=['★'.repeat(course.stars)+'☆'.repeat(5-course.stars),(course.distance/1000).toFixed(1)+' km',course.minutes.join('–')+tr('분',' min')];
     note=course.features.slice(0,3).map(f=>t(f)).join('   ·   ');
   }else if(step===2){
     category='KL   /   '+t(car.bodyType);
     description=t(car.choiceHint);
     stats=[tr('차폭 ','Width ')+car.width+' m',tr('회전 반경 ','Turn radius ')+car.turningRadius+' m'];
     note=view==='exterior'?tr('↔  드래그해서 차량 회전','↔  Drag to rotate'):t(car.description);
     if(sprint){
       const spec=tuning[car.id];
       description=tr(...spec.role);
       stats=[spec.kmh+' km/h',tr('코너링 ','Grip ')+spec.grip,tr('충돌 손실 ','Hit loss ')+Math.round(spec.damage*100)+'%'];
     }
   }else{
     category=sprint?tr('난이도','Difficulty'):names[2];
     description=t(level.description);
     stats=[sprint?'★'.repeat(level.stars)+'☆'.repeat(5-level.stars):level.cars+tr('대',' cars'),t(car.name),city(course)];
     note=sprint?tr('전설급 최고속도 ','Legend top speed ')+legendSpeed(level.stars)+' km/h · '+tr('맞은편 교통량 ','Oncoming traffic ')+(75+5*level.stars)+'%':t(course.subtitle);
   }
   $('.room-index').textContent=pad(index+1)+'   /   '+pad(items.length)+'     '+category;
   $('.room-hero strong').textContent=main;
   $('.room-name').textContent=description;
   $('.room-stats').replaceChildren(...stats.map(value=>{const el=document.createElement('b');el.textContent=value;return el}));
   $('.room-note').textContent=error||(!bundle?tr('코스 불러오는 중…','Loading course…'):note);
   if(oldBundle!==bundle){lineMap($('.room-trace'),bundle);oldBundle=bundle}
   tabs.forEach((b,i)=>{
     b.setAttribute('aria-pressed',String(i+1===step));
     b.querySelector('b').textContent=[city(course),t(car.name).replace(/^KL /,''),sprint?'★'.repeat(level.stars)+'☆'.repeat(5-level.stars):t(level.name)][i];
   });
   const go=$('#room-go');
   go.disabled=!ready||busy;
   const loading=go.disabled&&!error;
   go.setAttribute('aria-busy',String(loading));
   const label=loading?tr('준비 중','Loading'):(sprint?tr('레이스 시작','Start race'):tr('출발','Drive now'));
   const stage=loading&&!sprint&&!busy?' '+(loadPhase||1)+' / 3':'';
   go.setAttribute('aria-label',label+stage);
   go.innerHTML=loading?'<i class="load-wheel"></i>'+label+stage+'<i class="load-strip"></i>':label+icon('go');
   $('#room-rank').disabled=!ready;
   const id=step+':'+filter;
   if(cache!==id){
     cache=id;
     choices.replaceChildren(...items.map((item,i)=>{
       const b=option('',item===current,()=>actions.pick(item));
       const n=document.createElement('small'),name=document.createElement('b');
       n.textContent=step===1?(sprint?tr('경주','SPRINT'):item.country)+'  /  '+pad(i+1):step===2?'KL  /  '+pad(i+1):sprint?'★'.repeat(i+1)+'☆'.repeat(4-i):'▰ '.repeat(i+1);
       name.textContent=step===1?city(item):step===2?item.english:t(item.name);
       if(step===1&&!sprint){
         b.title=t(item.name);
         if(items.filter(x=>city(x)===city(item)).length>1)name.textContent=city(item)+' · '+t(item.name).split(' · ').at(-1);
       }
       b.append(n,name);return b;
     }));
   }
   [...choices.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
   const target=choices.children[index];
   if(target)requestAnimationFrame(()=>choices.scrollTo({left:target.offsetLeft-(choices.clientWidth-target.offsetWidth)/2,behavior:'smooth'}));
   if(step===1&&sprint){
     const record=document.createElement('strong');
     record.className='room-best';
     record.textContent='★'+level.stars+'  '+tr('개인 최고 기록','Personal best')+'   '+(best||'—');
     switcher.replaceChildren(record);
   }else if(step===1){
     switcher.replaceChildren(...[...document.querySelectorAll('#course-filters button')].map(b=>option(t(b.textContent),b.dataset.filter===filter,()=>actions.filter(b))));
   }else if(step===2){
     switcher.replaceChildren(...['exterior','interior'].map((v,i)=>option(i?tr('운전석','Cockpit'):tr('외관','Exterior'),view===v,()=>actions.view(v))));
     if(view==='exterior'){
       const spin=option('360°',false,()=>actions.rotate(Math.PI/4));
       spin.removeAttribute('aria-pressed');
       spin.setAttribute('aria-label',tr('차량 45도 회전','Rotate car 45 degrees'));
       spin.innerHTML=icon('rotate')+' 360°';
       switcher.append(spin);
       if(sprint){
         const {tier,paintName}=state();
         const color=option(tier?paintName+' ↻':tr('완주 시 도색·휠 해금','Finish for paint & rims'),false,actions.paint);
         color.disabled=!tier;
         color.removeAttribute('aria-pressed');
         switcher.append(color);
       }
     }
   }else if(course.theme==='expressway'){
     switcher.replaceChildren(...[...document.querySelectorAll('[name=toll-mode]')].map(b=>option(b.value==='etc'?'ETC':tr('일반 요금소','Manual toll'),b.checked,()=>{b.checked=true;render()})));
   }else switcher.replaceChildren();
 }
 return {render,move};
}
