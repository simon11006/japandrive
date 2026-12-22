import test from 'node:test';
import assert from 'node:assert/strict';
import {chooseLanguage} from '../i18n.mjs';

test('first visit uses local time zone, with locale fallback', () => {
  assert.equal(chooseLanguage(null,null,'Asia/Seoul','en-US'),'ko');
  for(const zone of ['Pacific/Auckland','Australia/Sydney','UTC']){
    assert.equal(chooseLanguage(null,null,zone,'ko-KR'),'en');
  }
  assert.equal(chooseLanguage(null,null,undefined,'ko-KR'),'ko');
  assert.equal(chooseLanguage(null,null,undefined,'fr-FR'),'fr');
});
test('explicit links override saved choice and saved choice overrides zone', () => {
  assert.equal(chooseLanguage('en','ko','Asia/Seoul'),'en');
  assert.equal(chooseLanguage('ko','en','Asia/Tokyo'),'ko');
  assert.equal(chooseLanguage('xx','ko','Asia/Tokyo'),'ko');
  assert.equal(chooseLanguage(null,'en','Asia/Seoul'),'en');
});

test('regional hints, multilingual regions and manual overrides',()=>{
  for(const [zone,browser,country,expected] of [
    ['Asia/Tokyo','en-US','','ja'],['Asia/Seoul','ja-JP','BR','pt'],
    ['Asia/Kolkata','hi-IN','','hi'],['Asia/Kolkata','ta-IN','','en'],
    ['Europe/Paris','en-GB','','fr'],['Asia/Singapore','de-DE','','en'],
    ['UTC','fr-CA','CA','fr'],['UTC','en-US','KR','ko']
  ])assert.equal(chooseLanguage(null,null,zone,browser,country),expected)
  assert.equal(chooseLanguage(null,'ar','Asia/Seoul','en-US','JP'),'ar');
})

test('regional dictionaries cover the main controls',async()=>{
  const {languages}=await import('../languages.mjs');
  const {readFile}=await import('node:fs/promises');
  for(const code of Object.keys(languages)){
    if(code==='ko'||code==='en')continue;
    const pack=JSON.parse(await readFile(new URL('../languages/'+code+'.json',import.meta.url)));
    for(const key of ['Driving practice','Racing game','Drive','Course','Car','Start race','Difficulty','Controls'])assert.ok(pack[key]);
    for(const v of Object.values(pack))assert.doesNotMatch(v,/[<>&"]/);
  }
});

test('all fixed Korean UI strings, course names and racing controls have entries',async()=>{
  const {readFile}=await import('node:fs/promises');
  const {languages}=await import('../languages.mjs');
  const {t}=await import('../i18n.mjs');
  const read=path=>readFile(new URL('../'+path,import.meta.url),'utf8');
  const html=(await read('index.html')).split('<noscript>')[0];
  const labels=html.split(/<[^>]*>/).map(x=>x.trim().replace(/\s+/g,' ')).filter(k=>/[가-힣]/.test(k)&&!/^테스트 [\d.]+$/.test(k));
  const courses=JSON.parse(await read('data/driving-courses.json')).courses;
  const keys=new Set([...labels,...courses.flatMap(c=>[c.name,c.subtitle,c.category,...c.features])].map(k=>t(k,'en')).filter(k=>k!=='.'));
  for(const key of keys)assert.doesNotMatch(key,/[가-힣]/);
  for(const match of html.matchAll(/data-copy="[^"]+?\|([^"]+)"/g))keys.add(match[1]);
  for(const code of Object.keys(languages)){
    if(['en','ko'].includes(code))continue;
    const d=JSON.parse(await read('languages/'+code+'.json'));
    for(const key of [...keys,'START','RANK','PAD BOOST','Leaderboard','Rankings','World times','Advice','Earned','Deductions','Language','Now','Next']){
      assert.ok(d[key]?.trim(),code+' missing '+key);
    }
    for(const course of courses)assert.equal(d[t(course.name,'en')].split(' · ').length,2);
  }
});
