import {helpCopy} from './help-copy.mjs';
import {languages} from './languages.mjs';
import {regionalCopy} from './regional-copy.mjs';
import {countries,cities,drills} from './guide-copy.mjs';
import {t} from './i18n.mjs';

const infoSections = ['guide','privacy','terms','contact'];
const group=id=>id.startsWith('au-')?'AU':id.startsWith('nz-')?'NZ':'JP';
const list=code=>cities.filter(c=>group(c[3][0])===code);
export const sections=['',...infoSections.map(k=>k+'/'),...Object.entries(countries).flatMap(([code,[slug]])=>[slug+'/',...list(code).map(c=>slug+'/'+c[0]+'/')])];

export const variants = () => Object.keys(languages);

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
  const infoLinks=infoSections.map(slug=>
    '<a href="'+prefix+slug+'/">'+helpCopy[lang][slug].title+'</a>'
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
  contents+='<aside hidden data-ad-slot="region-after-courses"></aside><p>'+e(note)+'</p>';
  return {heading,description,contents,crumb};
}

export function renderGuide(options,section,seoHead,routeSvg,e){
 const {lang,contactEmail}=options;
 const path=lang+'/'+section,root='../'.repeat(path.split('/').length-1),home=root+lang+'/';
 const [slug,area]=section.split('/');
 let heading,description,contents,crumb='';
 if(infoSections.includes(slug)){
   const copy=helpCopy[lang], page=copy[slug];
   heading=page.title;
   description=page.rows[0][1];
   contents=page.rows.map(([label,body],index)=>
     '<h2>'+e(label)+'</h2><p>'+e(body)+'</p>'+
     (slug==='guide'&&index===1?'<aside hidden data-ad-slot="guide-after-parking"></aside>':'')
   ).join('');
   const action=(url,label)=>'<a class="cta" href="'+e(url)+'">'+e(label)+' ↗</a>';
   if(slug==='guide'){
     const game=root+'?lang='+lang;
     contents+='<div class="help-actions">'+action(game+'&course=motobu-first',copy.actions[0])+action(game+'&mode=race',copy.actions[1])+'</div>';
   }
   if(slug==='contact'){
     contents+='<div class="help-actions">'+action('https://github.com/simon11006/japandrive/issues/new',copy.actions[2])+'</div>';
   }
   if(slug==='privacy'){
     contents+='<p><a href="https://firebase.google.com/support/privacy">Google Firebase ↗</a> · <a href="https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement">GitHub ↗</a></p>';
     contents+=action('../contact/',copy.contact.title);
   }
   if(contactEmail && (slug==='privacy'||slug==='contact')){
     if(!/^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(contactEmail))throw Error('Invalid public contact email');
     contents+='<p><a dir="ltr" href="mailto:'+e(contactEmail)+'">'+e(contactEmail)+'</a></p>';
   }
 }else{
   ({heading,description,contents,crumb}=regionPage(options,slug,area,root,routeSvg,e));
 }
 const title=heading+' | KEEP LEFT';
 return '<!doctype html><html lang="'+lang+'" dir="'+(lang==='ar'?'rtl':'ltr')+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+e(title)+'</title>'+seoHead({...options,path,title,description})+'<link rel="stylesheet" href="'+root+'landing.css"></head><body><main class="guide"><a href="'+home+'">KEEP LEFT</a> / '+crumb+'<h1>'+heading+'</h1>'+contents+guideLinks(lang,home,options.pack)+languageLinks(lang,root,section)+'</main></body></html>';
}
