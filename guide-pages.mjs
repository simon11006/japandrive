import {languages} from './languages.mjs';
import {regionalCopy} from './regional-copy.mjs';
import {countries,cities,drills} from './guide-copy.mjs';
import {t} from './i18n.mjs';

const pages={
  guide:['플레이 가이드','How to play',[
    ['첫 주행','Your first drive','모토부와 한산한 교통량을 선택하세요. 브레이크를 누르고 V로 주차 브레이크를 해제한 뒤 ↑로 가속하고 ↓로 제동합니다. ← →로 방향을 바꾸고 Z와 X로 방향지시등을 켜세요. 터치 화면에서는 양쪽 아래 버튼을 사용합니다.','Choose Motobu and light traffic. Hold the brake and release the parking brake with V. Accelerate with ↑, brake with ↓ and steer with ← and →. Use Z and X to signal. On touchscreens, use the lower corners.'],
    ['주차와 점수','Parking and scoring','안전하게 차로를 유지하면 점수가 쌓이고 충돌이나 신호 위반은 감점됩니다. 목적지에서 정차하고 제동한 채 C를 누르면 전진과 후진이 바뀝니다. 표시된 칸 안에 차체 전체를 넣고 멈춰 보세요.','Earn points for safe lane keeping. Collisions and red lights cost points. At your destination stop and hold the brake while pressing C to switch between drive and reverse. Stop fully inside the marked bay.'],
    ['레이스','APEX SPRINT','19명의 AI와 경쟁합니다. 부스트가 100% 차면 스페이스바로 사용하세요. 결승선까지 달린 뒤 같은 코스와 난이도의 완주 시간을 비교할 수 있습니다. 주차는 없습니다.','Race 19 AI drivers. Press Space when boost reaches 100%. Cross the finish line and compare times for your course and difficulty. No parking is required.'],
    ['언어 변경','Changing languages','오른쪽 위에서 언어를 고르면 이 브라우저에 저장됩니다. Auto를 고르면 지역 추정으로 돌아갑니다. 도로 표지는 코스의 현지 언어로 유지됩니다.','Choose a language at the top right to save it in this browser. Select Auto to restore regional detection. Road signs stay in the language of the course.']
  ]],
  privacy:['개인정보 처리방침','Privacy policy',[
    ['기기 설정','Device settings','언어, 시야 설정과 개인 기록을 이 브라우저에 저장합니다. 자동 언어 선택에 기기의 시간대와 브라우저 언어를 사용하며 지원되는 호스트에서는 접속 국가 코드를 사용합니다. 정확한 위치 권한을 요청하지 않습니다. 사이트 데이터를 삭제하면 기기에 저장된 설정과 익명 계정 접근이 사라질 수 있습니다.','Language, camera preferences and personal bests are stored in this browser. Automatic language selection uses the device time zone, browser language and, where available, the host’s country code. We do not request precise location. Clearing site data may remove settings and access to the anonymous account.'],
    ['세계 랭킹','World rankings','기록을 등록할 때 Google Firebase 익명 인증을 사용합니다. 태그, 코스, 교통량 또는 난이도, 점수 또는 시간, 익명 ID와 등록 시각이 공개 조회될 수 있습니다. 실명이나 연락처를 입력하지 마세요. 기록은 갱신되거나 운영자가 삭제할 때까지 유지됩니다. 삭제 요청은 문의 페이지를 이용하세요.','Submitting a record uses Google Firebase anonymous authentication. Your tag, course, traffic or difficulty, score or time, anonymous ID and timestamp may be publicly readable. Avoid real names and contact details. Records remain until replaced or manually deleted. Use Contact for removal requests.'],
    ['외부 서비스','Third parties','호스팅 업체와 랭킹 제공자는 서비스 제공 및 보안을 위해 IP 주소와 요청 정보를 처리할 수 있습니다. 현재 광고를 게재하지 않습니다. 광고 도입 전 쿠키 및 동의 안내를 갱신합니다.','Hosting and ranking providers may process IP addresses and request data for delivery and security. No ads are currently displayed. We will update cookie and consent information before introducing advertising.']
  ]],
  terms:['이용약관','Terms of use',[
    ['이용 범위','Playing the game','KEEP LEFT는 무료 브라우저 게임입니다. 도로와 주행 규칙은 게임에 맞게 단순화되어 있습니다. 실제 운전이나 면허 교육에 사용하지 마세요.','KEEP LEFT is a free browser game. Roads and rules are simplified for play. Do not use it for real navigation or licensing instruction.'],
    ['공정한 경쟁','Fair play','기록 조작, 다른 사람 사칭, 모욕적인 태그 사용을 금지합니다. 부정 기록은 삭제될 수 있고 코스 변경 시 랭킹이 초기화될 수 있습니다.','Do not manipulate scores, impersonate others or use abusive tags. Invalid entries may be removed and rankings may reset when courses change.']
  ]],
  contact:['문의 및 기록 삭제','Contact and removal requests',[
    ['오류 제보','Report a problem','아래 GitHub 링크에서 코스, 기기, 브라우저와 재현 방법을 알려주세요. 공개 게시판이므로 연락처와 개인정보는 적지 마세요.','Use the GitHub link below to report the course, device, browser and steps to reproduce. This is a public forum. Omit personal and contact details.'],
    ['기록 삭제','Remove a record','삭제하려는 공개 태그와 코스, 난이도 또는 교통량, 기록을 알려주세요. 비밀번호와 인증 정보는 공유하지 마세요.','Include the public tag, course, difficulty or traffic level and record. Never share passwords or authentication details.']
  ]]
};
const group=id=>id.startsWith('au-')?'AU':id.startsWith('nz-')?'NZ':'JP';
const list=code=>cities.filter(c=>group(c[3][0])===code);
export const sections=['',...Object.keys(pages).map(k=>k+'/'),...Object.entries(countries).flatMap(([code,[slug]])=>[slug+'/',...list(code).map(c=>slug+'/'+c[0]+'/')])];

export const variants = section => Object.hasOwn(pages,section.split('/')[0])
  ? ['ko','en'] : Object.keys(languages);

export function languageLinks(lang,root='../',section=''){
  return '<nav class="guide-links">'+variants(section).map(code =>
    '<a href="'+root+code+'/'+section+'" lang="'+code+'" dir="auto"'+
    (code===lang?' aria-current="page"':'')+'>'+languages[code].split(' ').slice(1).join(' ')+'</a>'
  ).join('')+'</nav>';
}

export function guideLinks(lang,prefix='',pack){
  const i=lang==='ko'?0:1;
  const countryLinks=Object.values(countries).map(c=>
    '<a href="'+prefix+c[0]+'/">'+(pack?pack[c[2]]:c[i+1])+' ↗</a>'
  ).join('');
  const infoLinks=pack?'':Object.entries(pages).map(([slug,p])=>
    '<a href="'+prefix+slug+'/">'+p[i]+'</a>'
  ).join('');
  return '<nav class="guide-links">'+countryLinks+infoLinks+'</nav>';
}

function regionPage({lang,pack,courses},slug,area,root,routeSvg,e){
  const ko=lang==='ko', index=ko?0:1, copy=regionalCopy[lang];
  const [code,country]=Object.entries(countries).find(([,c])=>c[0]===slug);
  const places=list(code), city=places.find(c=>c[0]===area);
  const lookup=key=>{
    if(!pack?.[key])throw new Error('Missing '+lang+' translation for '+key);
    return pack[key];
  };
  const place=item=>e(copy?lookup(item[2]):item[index+1]);
  const courseText=s=>e(copy?lookup(t(s,'en')):t(s,lang));
  const tip=id=>copy?copy[id]:drills[id][index];
  const names=city?place(city)+', '+place(country):place(country);
  const heading=ko?place(country)+(city?' '+place(city):'')+' 좌측통행 운전 연습':
    ['ja','zh'].includes(lang)?place(country)+(city?'・'+place(city):'')+'｜'+copy.heading:
    names+' – '+(copy?.heading||'Practise driving on the left');
  const description=city?tip(city[3][0]):copy?copy[code]:country[index+3];
  const crumb=city?'<a href="../">'+place(country)+'</a> / ':'';
  const arrow=lang==='ar'?'←':'→';
  const label=copy?.play||(ko?'이 코스 운전하기':'Drive this course');
  const signal=copy?.signals||(ko?'신호등':'Traffic lights');
  const units={ru:'км',hi:'किमी',bn:'কিমি',ar:'كم'};
  const fmt=new Intl.NumberFormat(lang,{minimumFractionDigits:1,maximumFractionDigits:1});
  function card(id){
    const c=courses.find(c=>c.id===id);
    const duration=c.minutes.join('–')+(ko?'분':['zh','ja'].includes(lang)?pack.min:' '+(pack?.min||'min'));
    const km=fmt.format(c.distance/1000)+' '+(units[lang]||'km');
    const features=c.features.slice(0,4).map(courseText).join(' · ');
    return `<article>${routeSvg(c)}<div><h2>${courseText(c.name)}</h2>
      <strong>${'★'.repeat(c.stars)} · <bdi>${duration}</bdi> · <bdi>${km}</bdi> · ${signal} ${c.signals}</strong>
      <p>${e(tip(id))}</p><p>${features}</p>
      <a class="cta" href="${root}?lang=${lang}&amp;course=${id}">${label} ${arrow}</a></div></article>`;
  }
  let contents;
  if(city){
    contents=city[3].map(card).join('')+'<nav class="guide-links">'+places.filter(item=>item!==city)
      .map(item=>'<a href="../'+item[0]+'/">'+place(item)+'</a>').join('')+'</nav>';
  }else{
    contents='<p>'+e(description)+'</p>'+places.map(item=>
      '<h2><a href="'+item[0]+'/">'+place(item)+' '+arrow+'</a></h2><p>'+e(tip(item[3][0]))+'</p>'+
      (item[3].length>1?'<p>'+item[3].map(id=>courseText(courses.find(c=>c.id===id).name).split(' · ')[0]).filter((name,i,a)=>a.indexOf(name)===i).join(' / ')+'</p>':'')
    ).join('');
  }
  const note=copy?.note||(ko?'실제 도로를 참고해 연습용으로 짧게 구성했습니다. 교통량과 신호 대기 시간에 따라 주행 시간이 달라집니다.':'These practice routes are shortened versions of local roads. Traffic and time spent at lights affect your driving time.');
  contents+='<p>'+e(note)+'</p>';
  return {heading,description,contents,crumb};
}

export function renderGuide(options,section,seoHead,routeSvg,e){
 const {lang,courses}=options, i=lang==='ko'?0:1;
 const path=lang+'/'+section,root='../'.repeat(path.split('/').length-1),home=root+lang+'/';
 const [slug,area]=section.split('/');
 let heading,description,contents,crumb='';
 if(Object.hasOwn(pages,slug)){
   const p=pages[slug];
   heading=p[i];description=p[2][0][i+2];
   contents=p[2].map(row=>'<h2>'+row[i]+'</h2><p>'+row[i+2]+'</p>').join('');
   if(slug==='contact')contents+='<a class="cta" href="https://github.com/simon11006/japandrive/issues/new">GitHub ↗</a>';
   if(slug==='privacy')contents+='<p><a href="https://firebase.google.com/support/privacy">Firebase ↗</a> · <a href="https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement">GitHub ↗</a></p>';
 }else{
   ({heading,description,contents,crumb}=regionPage(options,slug,area,root,routeSvg,e));
 }
 const title=heading+' | KEEP LEFT';
 return '<!doctype html><html lang="'+lang+'" dir="'+(lang==='ar'?'rtl':'ltr')+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+e(title)+'</title>'+seoHead({...options,path,title,description})+'<link rel="stylesheet" href="'+root+'landing.css"></head><body><main class="guide"><a href="'+home+'">KEEP LEFT</a> / '+crumb+'<h1>'+heading+'</h1>'+contents+guideLinks(lang,home,options.pack)+languageLinks(lang,root,section)+'</main></body></html>';
}
