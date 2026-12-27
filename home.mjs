import {intros} from './intro-copy.mjs';
import {helpCopy} from './help-copy.mjs';
import {countries,cities} from './guide-copy.mjs';
import {regionalCopy} from './regional-copy.mjs';
import {tracks} from './race.mjs';
import {VEHICLES,tuning} from './vehicles.mjs';

const headings={
  ko:['나라별 연습 코스','레이싱 트랙','차량 라인업','맨 위로'],
  en:['Practice by country','Race tracks','Meet the cars','Back to top'],
  ja:['国別の練習コース','レースコース','車種紹介','ページ上部へ'],
  zh:['各国练习路线','竞速赛道','车型一览','返回顶部'],
  es:['Prácticas por país','Circuitos de carreras','Elige tu coche','Volver arriba'],
  fr:['Parcours par pays','Circuits de course','Les voitures','Haut de page'],
  pt:['Treinos por país','Pistas de corrida','Conheça os carros','Voltar ao topo'],
  ru:['Учебные маршруты по странам','Гоночные трассы','Выбор автомобиля','Наверх'],
  hi:['अलग-अलग देशों में ड्राइविंग का अभ्यास','रेस ट्रैक','कारों से मिलें','ऊपर जाएँ'],
  bn:['দেশভিত্তিক ড্রাইভিং অনুশীলন','রেস ট্র্যাক','গাড়িগুলো দেখুন','উপরে ফিরুন'],
  id:['Rute latihan per negara','Lintasan balap','Pilihan mobil','Kembali ke atas'],
  ar:['مسارات التدريب حسب البلد','حلبات السباق','تعرّف على السيارات','العودة إلى الأعلى']
};
const descriptions={
  ko:['처음이라면 오키나와 모토부에서 시작해 보세요. 오른쪽 운전석에 앉아 왼쪽 차로를 지키고, 내비게이션을 따라 목적지에 도착하면 초록색 칸에 주차하세요.',
      '도심과 해안, 산길 또는 구름 위 스카이 루프에서 19대의 AI 차량과 경쟁하세요. 추월하고 코너를 깔끔하게 돌면 부스트가 충전됩니다. 같은 코스와 난이도에서 완주 기록을 겨뤄 보세요.'],
  en:['New to driving on the left? Start in Motobu, Okinawa. Get used to the view from the right-hand seat, follow the navigation and park in the green bay at your destination.',
      'Take on 19 AI rivals in the city, on the coast, in the mountains or above the clouds. Pass cars and take clean turns to charge your boost. Compare finish times on the same track and difficulty.']
};
const escape=text=>String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const image=(id,w,h)=>'<img loading="lazy" decoding="async" alt="" width="'+w+'" height="'+h+'" src="screenshots/'+id+'">';
export function renderHome(lang,tr){
  const [practice,race,garage,top]=headings[lang];
  const [driveIntro,raceIntro]=descriptions[lang]||intros[lang].slice(2,4);
  const help=helpCopy[lang], local=regionalCopy[lang];
  const path='./'+lang+'/';
  const arrow=lang==='ar'?'↖':'↗';
  const distance=new Intl.NumberFormat(lang,{style:'unit',unit:'kilometer',minimumFractionDigits:1,maximumFractionDigits:1});
  const speed=new Intl.NumberFormat(lang,{style:'unit',unit:'kilometer-per-hour'});
  const regionLinks=Object.entries(countries).map(([code,country])=>{
    const base=path+country[0]+'/';
    const places=cities.filter(city=>city[3].some(id=>code==='JP'?!/^(au|nz)-/.test(id):id.startsWith(code.toLowerCase()+'-')));
    return '<article><h3><a href="'+base+'">'+escape(tr(country[1],country[2]))+' '+arrow+'</a></h3>'+
      '<p>'+escape(local?.[code]||country[lang==='ko'?3:4])+'</p><div class="home-links">'+
      places.map(c=>'<a href="'+base+c[0]+'/">'+escape(tr(c[1],c[2]))+'</a>').join('')+'</div></article>';
  }).join('');
  const races=tracks.map((track,i)=>
    '<a class="home-track" data-track="'+track.id+'" href="?lang='+lang+'&amp;mode=race&amp;track='+track.id+'">'+
    '<div class="home-shot">'+image('intro-'+track.id+'.jpg',860,484)+'<b dir="ltr">0'+(i+1)+'</b></div>'+
    '<h3>'+escape(tr(...track.name))+' '+arrow+'</h3><span>'+escape(tr(...track.label))+'</span><strong>'+
    distance.format(track.metres/1000)+' · '+escape(tr('3–4분','3–4 min'))+'</strong></a>'
  ).join('');
  const cars=VEHICLES.map((v,i)=>{
    const spec=tuning[v.id];
    return '<article>'+image('garage-'+i+'.webp',800,472)+'<h3 dir="ltr">'+v.english+'</h3><span>'+
      escape(tr(...spec.role))+' · '+speed.format(spec.kmh)+'</span></article>';
  }).join('');
  const tips=help.guide.rows.map(([title,text],i)=>
    '<details'+(i===0?' open':'')+'><summary>'+escape(title)+'</summary><p>'+escape(text)+'</p></details>').join('');
  return '<div class="home-inner">'+
    '<section class="home-feature"><div><small dir="ltr">01 &nbsp; / &nbsp; KEEP LEFT</small>'+
    '<h2>'+escape(tr('운전 연습','Driving practice'))+'</h2><p>'+escape(driveIntro)+'</p>'+
    '<a href="?lang='+lang+'&amp;course=motobu-first">'+escape(help.actions[0])+' '+arrow+'</a></div>'+
    image('intro-drive.jpg',1120,620)+'</section>'+
    '<aside hidden data-ad-slot="home-after-intro"></aside>'+
    '<section><h2>'+practice+'</h2><div class="home-grid countries">'+regionLinks+'</div></section>'+
    '<section class="home-races"><small dir="ltr">02 &nbsp; / &nbsp; APEX SPRINT</small><h2>'+race+'</h2>'+
    '<p>'+escape(raceIntro)+'</p><div class="home-grid">'+races+'</div></section>'+
    '<section><h2>'+garage+'</h2><div class="home-grid home-cars">'+cars+'</div></section>'+
    '<aside hidden data-ad-slot="home-after-garage"></aside>'+
    '<section class="home-help"><h2>'+escape(help.guide.title)+'</h2><div>'+tips+'</div></section>'+
    '<nav class="home-links"><a href="#home-top">'+top+' ↑</a><a href="'+path+'">KEEP LEFT '+arrow+'</a>'+
    ['guide','privacy','terms','contact'].map(k=>'<a href="'+path+k+'/">'+escape(help[k].title)+'</a>').join('')+
    '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a></nav></div>';
}
